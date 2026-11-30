/**
 * The 3D scenes themselves, run without a GPU: three.js's WebGLRenderer is swapped for a stand-in that only
 * remembers what it was asked to draw. Every scene must build, survive each slider pushed to both ends and
 * every switch and button pressed, and never hand the renderer a NaN (in vertices, instance matrices or
 * label positions), in both languages.
 */
import type * as React from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react"
import type { Object3D, Scene } from "three"
import { TooltipProvider } from "@/components/ui/tooltip"
import { LocaleContext } from "@/i18n/react"
import { SITE_TEXT as SITE } from "@/i18n/site"
import { SOLID_LABS } from "./solid-labs"

const drawn = vi.hoisted(() => ({ scenes: [] as Scene[], renders: 0 }))

vi.mock("three", async (importOriginal) => {
  const actual = await importOriginal<typeof import("three")>()
  class FakeRenderer {
    setPixelRatio() {}
    setClearColor() {}
    setSize() {}
    render(scene: Scene) {
      drawn.renders++
      if (!drawn.scenes.includes(scene)) drawn.scenes.push(scene)
    }
    dispose() {}
    forceContextLoss() {}
  }
  return { ...actual, WebGLRenderer: FakeRenderer }
})

/** Every number the renderer would upload: vertex positions and instance matrices. */
function badNumbers(scene: Object3D) {
  const bad: string[] = []
  scene.traverse((o) => {
    const geometry = (o as { geometry?: { attributes?: Record<string, { array: ArrayLike<number> }> } }).geometry
    const position = geometry?.attributes?.position
    if (position && Array.from(position.array).some((v) => !Number.isFinite(v))) bad.push(`${o.type} ${o.name} position`)
    const instances = (o as { instanceMatrix?: { array: ArrayLike<number> } }).instanceMatrix
    if (instances && Array.from(instances.array).some((v) => !Number.isFinite(v))) bad.push(`${o.type} instance matrix`)
  })
  return bad
}

const frame = () => act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())))

describe("3D scenes", () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    drawn.scenes.length = 0
    drawn.renders = 0
  })

  for (const locale of ["zh", "en"] as const) {
    it.each(SOLID_LABS)(`%s builds, updates and never draws a NaN (${locale})`, async (_, Lab: React.ComponentType) => {
      vi.stubGlobal("WebGL2RenderingContext", function WebGL2RenderingContext() {})
      // jsdom has no 2D canvas either: theme colours fall back to grey, which is fine here
      vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null)
      const errors: unknown[] = []
      // React's "not wrapped in act" notices come from the animation clock ticking on its own; anything else counts
      vi.spyOn(console, "error").mockImplementation((...args) => {
        if (!String(args[0]).includes("not wrapped in act")) errors.push(args)
      })
      const kit = SITE[locale].kit
      const { container } = render(
        <LocaleContext.Provider value={locale}>
          <TooltipProvider>
            <Lab />
          </TooltipProvider>
        </LocaleContext.Provider>,
      )
      await act(async () => {
        fireEvent.click([...container.querySelectorAll<HTMLElement>("[role=radio]")].find((el) => el.textContent === kit.solid)!)
      })
      const lab = container.querySelector<HTMLElement>("[data-lab]")!
      await waitFor(() => expect(lab.querySelector("canvas")).not.toBeNull(), { timeout: 10_000 })
      await waitFor(() => expect(drawn.renders).toBeGreaterThan(0))
      const check = (what: string) => {
        expect(lab.textContent, what).not.toMatch(/NaN|undefined/)
        expect(lab.querySelector("p[role=status]"), `${what}: fell back to the flat picture`).toBeNull()
        for (const scene of drawn.scenes) expect(badNumbers(scene), what).toEqual([])
        for (const label of lab.querySelectorAll<HTMLElement>("div[role=img] span")) expect(label.style.transform, what).not.toMatch(/NaN/)
        if (locale === "en") expect(lab.textContent, what).not.toMatch(/\p{Script=Han}/u)
      }
      await frame()
      check("first frame")

      for (const input of lab.querySelectorAll<HTMLInputElement>("input[type=range]")) {
        for (const value of [input.min, input.max]) {
          act(() => {
            fireEvent.change(input, { target: { value } })
          })
          await frame()
          check(`slider at ${value}`)
        }
      }
      // every switch, option and button, except the 平面 / 立体 switch itself
      const controls = [...lab.querySelectorAll<HTMLElement>("[role=switch], [role=radio], button:not([role=combobox])")].filter((el) => el.textContent !== kit.flat && el.textContent !== kit.solid)
      for (const el of controls) {
        act(() => {
          fireEvent.click(el)
        })
        await frame()
        check(`after clicking ${el.getAttribute("aria-label") ?? el.textContent}`)
      }
      expect(errors, "console errors").toEqual([])
    })
  }
})
