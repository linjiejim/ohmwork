/**
 * The optional 3D views: the models behind them never yield NaN, the switch stays out of the way where
 * WebGL 2 is missing, and where drawing fails the flat picture comes back with a note, in the page's language.
 * (jsdom has no WebGL, so the lesson smoke test never sees the switch; this file and solid-scenes.test.tsx
 * cover it.)
 */
import type * as React from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react"
import { TooltipProvider } from "@/components/ui/tooltip"
import { LocaleContext } from "@/i18n/react"
import { SITE_TEXT as SITE } from "@/i18n/site"
import { ARCS, underShare } from "@/widgets/design/return-path"
import { capPositions, patternRadii, sliceOutline, surfacePositions } from "@/widgets/rf/dipole"
import { C, wave } from "@/widgets/rf/em-wave"
import { SOLID_LABS } from "./solid-labs"

describe("models behind the 3D views", () => {
  it.each([0.1, 0.25, 0.5, 0.75, 1, 1.25, 1.5])("dipole pattern has finite geometry at L = %s λ", (length) => {
    const radii = patternRadii(length)
    expect(Math.max(...radii)).toBeCloseTo(1, 2)
    const all = [...surfacePositions(radii, Math.PI / 2, 2 * Math.PI), ...capPositions(radii, 0), ...sliceOutline(radii, Math.PI / 2).flat()]
    expect(all.every(Number.isFinite)).toBe(true)
    expect(sliceOutline(radii, 0).length).toBeGreaterThan(10)
  })

  it("plane wave: one wavelength apart reads the same, and the crests move forward with time", () => {
    for (const f of [300e6, 900e6, 3e9]) {
      const lambda = C / f
      expect(wave(0.1 + lambda, f, 0.7)).toBeCloseTo(wave(0.1, f, 0.7), 6)
      expect(wave(0, f, 0)).toBeCloseTo(1, 9)
    }
    // the crest at z = 0, t = 0 is further on a moment later
    expect(wave(0.05, 900e6, 0.2)).toBeCloseTo(1, 9)
  })

  it("return path: the share under the trace climbs from 0 to 1 with frequency", () => {
    const shares = [100, 1e3, 3e4, 1e6, 1e8].map(underShare)
    expect(shares[0]).toBeLessThan(0.01)
    expect(shares[2]).toBeCloseTo(Math.SQRT1_2, 6)
    expect(shares[4]).toBeGreaterThan(0.999)
    shares.slice(1).forEach((s, i) => expect(s).toBeGreaterThan(shares[i]))
    expect(ARCS.every((a) => a.weight > 0 && a.points.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y)))).toBe(true)
  })
})

describe("3D view switch", () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  const show = (Lab: React.ComponentType, locale: "zh" | "en" = "zh") =>
    render(
      <LocaleContext.Provider value={locale}>
        <TooltipProvider>
          <Lab />
        </TooltipProvider>
      </LocaleContext.Provider>,
    )

  it.each(SOLID_LABS)("%s offers no switch where WebGL 2 is missing", (_, Lab) => {
    show(Lab)
    expect(screen.queryByRole("radio", { name: SITE.zh.kit.solid })).toBeNull()
  })

  for (const locale of ["zh", "en"] as const) {
    it.each(SOLID_LABS)(`%s falls back to the flat picture with a note when drawing fails (${locale})`, async (_, Lab) => {
      // the switch shows, but this "browser" can't hand out a context: three.js throws, <Solid> catches it
      vi.stubGlobal("WebGL2RenderingContext", function WebGL2RenderingContext() {})
      vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null)
      vi.spyOn(console, "error").mockImplementation(() => {})
      vi.spyOn(console, "warn").mockImplementation(() => {})
      const { container } = show(Lab, locale)
      const kit = SITE[locale].kit
      const svgs = container.querySelectorAll("svg").length
      await act(async () => {
        fireEvent.click(screen.getByRole("radio", { name: kit.solid }))
      })
      expect(await screen.findByText(kit.solidFailed, {}, { timeout: 10_000 })).toBeTruthy()
      // the flat picture is back, and the rest of the lab still works
      expect(container.querySelectorAll("svg").length).toBe(svgs)
      for (const input of container.querySelectorAll<HTMLInputElement>("input[type=range]")) {
        fireEvent.change(input, { target: { value: input.max } })
      }
      expect(container.textContent).not.toMatch(/NaN|undefined/)
      if (locale === "en") expect(container.textContent).not.toMatch(/\p{Script=Han}/u)
    })
  }
})
