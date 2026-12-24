/** The home page's opening: 300 Ω holds the LED at 10 mA; without it the LED flares and burns out; then it starts over. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, screen } from "@testing-library/react"
import { renderInCourse } from "jim-learn/kit/testing"
import { course } from "@/course"
import { HomePage } from "@/site/HomePage"

const open = async (url: string) => {
  renderInCourse(<HomePage />, { course, url })
  await vi.waitFor(() => expect(screen.getByText("10 mA")).toBeTruthy(), { timeout: 10_000 })
}
/** The button under the picture; the resistor in it answers to the same name. */
const press = (name: string) => fireEvent.click(screen.getAllByRole("button", { name }).at(-1)!)

describe("home page", () => {
  beforeEach(() => void vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it("burns the LED out once the resistor is gone, and puts both back", async () => {
    await open("/")
    press("拿掉电阻")
    expect(screen.getByText("几百 mA")).toBeTruthy()
    await act(() => vi.advanceTimersByTimeAsync(1500))
    expect(screen.getByText("0 mA")).toBeTruthy()
    expect(screen.getByText(/灯烧了/)).toBeTruthy()
    press("换颗灯，装回电阻")
    expect(screen.getByText("10 mA")).toBeTruthy()
  })

  it("lets the resistor itself be pulled", async () => {
    await open("/")
    fireEvent.click(screen.getAllByRole("button", { name: "拿掉电阻" })[0]!)
    expect(screen.getByText("几百 mA")).toBeTruthy()
  })

  it("leads to the first lesson, the toolbox, the symbols and every chapter", async () => {
    await open("/")
    const to = screen.getAllByRole("link").map((a) => a.getAttribute("href"))
    for (const path of ["/tools", "/symbols", "/glossary", ...course.curriculum.CHAPTERS.map((c) => `/learn/${c.id}`)]) expect(to).toContain(path)
    expect(screen.getByRole("link", { name: /开始第一课/ }).getAttribute("href")).toBe("/learn/basics/voltage-current-resistance")
  })
})
