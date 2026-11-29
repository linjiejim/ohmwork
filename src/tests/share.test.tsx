/**
 * The share button at the end of a lesson: the system sheet on a phone, a copied link elsewhere,
 * always the canonical address.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { ShareButton } from "@/site/ShareButton"
import { SITE } from "@/site/seo"

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock("@/components/ui/toast", () => ({ notify: toast }))

const URL_ = `${SITE.origin}/learn/basics/ohms-law`

function pointer(coarse: boolean) {
  window.matchMedia = ((q: string) => ({ matches: coarse && q.includes("coarse"), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia
}

beforeEach(() => {
  toast.success.mockReset()
  toast.error.mockReset()
})
afterEach(() => {
  cleanup()
  // @ts-expect-error test cleanup
  delete navigator.share
})

const renderButton = () => render(<ShareButton path="/learn/basics/ohms-law" title="欧姆定律 · Ohmwork" text="知道其中两个量，就能算出第三个。" />)

describe("share button", () => {
  it("copies the canonical link on a desktop and says so", async () => {
    pointer(false)
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
    Object.defineProperty(navigator, "share", { value: vi.fn(), configurable: true })
    renderButton()
    fireEvent.click(screen.getByRole("button", { name: "分享这一课" }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("链接已复制"))
    expect(writeText).toHaveBeenCalledWith(URL_)
    expect(navigator.share).not.toHaveBeenCalled()
  })

  it("opens the system share sheet on a phone, and stays quiet when it is closed", async () => {
    pointer(true)
    const share = vi.fn().mockRejectedValue(new DOMException("closed", "AbortError"))
    Object.defineProperty(navigator, "share", { value: share, configurable: true })
    renderButton()
    fireEvent.click(screen.getByRole("button", { name: "分享这一课" }))
    await waitFor(() => expect(share).toHaveBeenCalledWith({ title: "欧姆定律 · Ohmwork", text: "知道其中两个量，就能算出第三个。", url: URL_ }))
    expect(toast.success).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it("shows the link when it can't be copied", async () => {
    pointer(false)
    Object.defineProperty(navigator, "clipboard", { value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) }, configurable: true })
    renderButton()
    fireEvent.click(screen.getByRole("button", { name: "分享这一课" }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(`没能复制，链接是 ${URL_}`))
  })
})
