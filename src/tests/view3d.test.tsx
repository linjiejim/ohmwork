/**
 * The optional 3D views: the model behind them never yields NaN, the switch stays out of the way where
 * WebGL 2 is missing, and where drawing fails the flat picture comes back with a note, in the page's language.
 * (jsdom has no WebGL, so the lesson smoke test never sees the switch; this file covers it.)
 */
import { afterEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { TooltipProvider } from "@/components/ui/tooltip"
import { LocaleContext } from "@/i18n/react"
import { SITE_TEXT as SITE } from "@/i18n/site"
import { DipolePatternLab } from "@/widgets/rf/DipolePatternLab"
import { capPositions, patternRadii, sliceOutline, surfacePositions } from "@/widgets/rf/dipole"

const LENGTHS = [0.1, 0.25, 0.5, 0.75, 1, 1.25, 1.5]

describe("dipole pattern solid", () => {
  it.each(LENGTHS)("has finite geometry at L = %s λ", (length) => {
    const radii = patternRadii(length)
    expect(Math.max(...radii)).toBeCloseTo(1, 2)
    const all = [...surfacePositions(radii, Math.PI / 2, 2 * Math.PI), ...capPositions(radii, 0), ...sliceOutline(radii, Math.PI / 2).flat()]
    expect(all.every(Number.isFinite)).toBe(true)
    expect(sliceOutline(radii, 0).length).toBeGreaterThan(10)
  })
})

describe("3D view switch", () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  const show = (locale: "zh" | "en" = "zh") =>
    render(
      <LocaleContext.Provider value={locale}>
        <TooltipProvider>
          <DipolePatternLab />
        </TooltipProvider>
      </LocaleContext.Provider>,
    )

  it("is not offered where WebGL 2 is missing", () => {
    show()
    expect(screen.queryByRole("radio", { name: SITE.zh.kit.solid })).toBeNull()
  })

  it.each(["zh", "en"] as const)("falls back to the flat picture with a note when drawing fails (%s)", async (locale) => {
    // the switch shows, but this "browser" can't hand out a context: three.js throws, <Solid> catches it
    vi.stubGlobal("WebGL2RenderingContext", function WebGL2RenderingContext() {})
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null)
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.spyOn(console, "warn").mockImplementation(() => {})
    const { container } = show(locale)
    const kit = SITE[locale].kit
    await act(async () => {
      fireEvent.click(screen.getByRole("radio", { name: kit.solid }))
    })
    expect(await screen.findByText(kit.solidFailed, {}, { timeout: 10_000 })).toBeTruthy()
    // the flat polar plot is back, and the rest of the lab still works
    expect(container.querySelectorAll("svg").length).toBeGreaterThanOrEqual(2)
    fireEvent.change(container.querySelector("input[type=range]")!, { target: { value: "1.5" } })
    expect(container.textContent).not.toMatch(/NaN|undefined/)
    if (locale === "en") expect(container.textContent).not.toMatch(/\p{Script=Han}/u)
  })
})
