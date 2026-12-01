/**
 * The share button at the end of a lesson: the system sheet on a phone, a copied link elsewhere,
 * always the canonical address.
 */
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { CourseProvider, ShareButton } from "jim-learn/kit"
import { Toaster } from "jim-learn/kit/ui"
import { course } from "@/course"
import { SITE } from "@/site/seo"

const URL_ = `${SITE.origin}/learn/basics/ohms-law`

function pointer(coarse: boolean) {
  window.matchMedia = ((q: string) => ({ matches: coarse && q.includes("coarse"), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
}

afterEach(() => {
  cleanup()
  // @ts-expect-error test cleanup
  delete navigator.share
})

// the kit's button, with the real toasts it raises
const renderButton = () =>
  render(
    <CourseProvider course={course}>
      <ShareButton path="/learn/basics/ohms-law" title="欧姆定律 · Ohmwork" text="知道其中两个量，就能算出第三个。" />
      <Toaster />
    </CourseProvider>,
  )

describe("share button", () => {
  it("copies the canonical link on a desktop and says so", async () => {
    pointer(false)
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
    Object.defineProperty(navigator, "share", { value: vi.fn(), configurable: true })
    renderButton()
    fireEvent.click(screen.getByRole("button", { name: "分享" }))
    expect(await screen.findByText("链接已复制")).toBeTruthy()
    expect(writeText).toHaveBeenCalledWith(URL_)
    expect(navigator.share).not.toHaveBeenCalled()
  })

  it("opens the system share sheet on a phone, and stays quiet when it is closed", async () => {
    pointer(true)
    const share = vi.fn().mockRejectedValue(new DOMException("closed", "AbortError"))
    Object.defineProperty(navigator, "share", { value: share, configurable: true })
    renderButton()
    // toasts outlive a test (sonner keeps them a few seconds): count what is there before the click
    await new Promise((r) => setTimeout(r, 50))
    const before = screen.queryAllByText(/链接已复制|没能复制/).length
    fireEvent.click(screen.getByRole("button", { name: "分享" }))
    await waitFor(() => expect(share).toHaveBeenCalledWith({ title: "欧姆定律 · Ohmwork", text: "知道其中两个量，就能算出第三个。", url: URL_ }))
    await new Promise((r) => setTimeout(r, 50))
    expect(screen.queryAllByText(/链接已复制|没能复制/)).toHaveLength(before)
  })

  it("shows the link when it can't be copied", async () => {
    pointer(false)
    Object.defineProperty(navigator, "clipboard", { value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) }, configurable: true })
    renderButton()
    fireEvent.click(screen.getByRole("button", { name: "分享" }))
    expect(await screen.findByText(`没能复制，链接是 ${URL_}`)).toBeTruthy()
  })
})
