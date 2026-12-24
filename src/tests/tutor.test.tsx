/**
 * 助教 as Ohmwork wires it (src/course.ts, vite.config.ts): it is listed in the sidebar in both languages, and
 * the build writes the source of every written lesson for it (the MDX as written, without its imports). How the
 * tutor behaves is tested in jim-learn (kit/tests/tutor-*).
 */
import path from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import { cleanup, render, screen, within } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router"
import { CourseProvider } from "jim-learn/kit"
import { TooltipProvider } from "jim-learn/kit/ui"
import { lessonSources } from "jim-learn/kit/vite"
import { course } from "@/course"
import { Shell } from "@/site/Shell"

function renderShell(url: string) {
  return render(
    <TooltipProvider>
      <CourseProvider course={course}>
        <MemoryRouter initialEntries={[url]}>
          <Routes>
            <Route element={<Shell />}>
              <Route path="*" element={<div>page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </CourseProvider>
    </TooltipProvider>,
  )
}

afterEach(() => cleanup())

describe("the tutor", () => {
  it("is in the sidebar, in the page's language", () => {
    renderShell("/learn/basics/ohms-law")
    expect(within(document.querySelector("aside nav") as HTMLElement).getByRole("button", { name: /助教/ })).toBeTruthy()
    cleanup()
    renderShell("/en/learn/basics/ohms-law")
    expect(within(document.querySelector("aside nav") as HTMLElement).getByRole("button", { name: /Tutor/ })).toBeTruthy()
    expect(screen.queryByRole("button", { name: /助教/ })).toBeNull()
  })

  it("names the course's subject, and offers the trial where the build turns it on (development always does)", () => {
    const options = course.tutor?.options
    expect(options?.subject).toEqual({ zh: "电子电路", en: "electronics" })
    expect(options?.trial).toBe(true)
    expect(typeof options?.mermaid).toBe("function")
  })

  it("is told where the lessons' sources are served", () => {
    expect(course.tutor?.options.sources).toBe("/lesson-source")
  })
})

describe("the lesson sources the build writes", () => {
  const emitted: Record<string, string> = {}
  const plugin = lessonSources({ root: path.resolve(import.meta.dirname, "../..") })
  ;(plugin.generateBundle as unknown as (this: { emitFile(f: { fileName: string; source: string }): void }) => void).call({ emitFile: (f) => void (emitted[f.fileName] = f.source) })

  it("cover every written lesson, in both languages", () => {
    for (const key of course.written) {
      expect(emitted[`lesson-source/${key}.txt`], key).toBeTruthy()
      expect(emitted[`lesson-source/${key}.en.txt`], `${key} (en)`).toBeTruthy()
    }
  })

  it("are the lessons as written: formulas as TeX, widgets as tags, no imports", () => {
    const text = emitted["lesson-source/basics/ohms-law.txt"]
    expect(text).toContain("## 动手验证")
    expect(text).toContain("<OhmsLawLab />")
    expect(text).toContain("I = \\frac{V}{R}")
    expect(text).not.toMatch(/^import /m)
    expect(emitted["lesson-source/basics/ohms-law.en.txt"]).toContain("<OhmsLawLab />")
    expect(emitted["lesson-source/basics/ohms-law.en.txt"]).not.toBe(text)
  })
})
