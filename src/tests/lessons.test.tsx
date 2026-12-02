/**
 * Every lesson must render, contain at least one live widget, and survive
 * having each of its controls pushed to both ends. Run one chapter with
 *   npx vitest run src/tests/lessons.test.tsx -t "basics/"
 * Every translation (<slug>.en.mdx) gets the same checks in its language, and
 * may show no Chinese at all, before or after its controls are used.
 */
import type * as React from "react"
import { describe, expect, it } from "vitest"
import { act, cleanup, fireEvent, render } from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { MDXProvider } from "@mdx-js/react"
import { LESSONS } from "@/curriculum/curriculum"
import { TooltipProvider } from "jim-learn/kit/ui"
import { mdxComponents } from "jim-learn/kit"
import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/i18n/locale"
import { LocaleContext } from "@/i18n/react"

const modules = import.meta.glob<{ default: React.ComponentType }>("/src/content/*/*.mdx")
/** Where a lesson's text is in a language: Chinese as <slug>.mdx, a translation beside it as <slug>.<locale>.mdx. */
const lessonFile = (key: string, locale: Locale) => `/src/content/${key}${locale === DEFAULT_LOCALE ? "" : `.${locale}`}.mdx`

const BROKEN = /NaN|undefined|\[object Object\]/
/** Chinese characters, which a translated lesson must not show (a widget without its English copy). */
const han = (root: HTMLElement) => root.textContent?.match(/\p{Script=Han}+/gu) ?? []
/** KaTeX renders a formula it cannot parse as red source text in a .katex-error span. */
const texErrors = (root: HTMLElement) => [...root.querySelectorAll(".katex-error")].map((e) => e.getAttribute("title") ?? e.textContent)

describe("lessons", () => {
  for (const locale of LOCALES)
  for (const { key } of LESSONS) {
    const load = modules[lessonFile(key, locale)]
    const translated = locale !== DEFAULT_LOCALE
    it.skipIf(!load)(`${key}${translated ? ` (${locale})` : ""} renders and its controls work`, async () => {
      const { default: Content } = await load()
      const { container } = render(
        <LocaleContext.Provider value={locale}>
          <TooltipProvider>
            <MemoryRouter>
              <MDXProvider components={mdxComponents}>
                <article className="lesson">
                  <Content />
                </article>
              </MDXProvider>
            </MemoryRouter>
          </TooltipProvider>
        </LocaleContext.Provider>,
      )
      const untranslated = new Set<string>()
      const checkLanguage = () => {
        if (translated) han(container).forEach((h) => untranslated.add(h))
      }
      checkLanguage()
      expect(container.querySelectorAll("h2").length, "a lesson has sections (## headings)").toBeGreaterThan(1)
      expect(container.querySelectorAll("[data-lab]").length, "a lesson has at least one <Lab> widget").toBeGreaterThan(0)
      expect(container.querySelectorAll("[role=radiogroup]").length, "a lesson has at least one <Quiz>").toBeGreaterThan(0)
      expect(container.textContent).not.toMatch(BROKEN)
      expect(texErrors(container), "formulas KaTeX could not parse").toEqual([])

      // push every slider to both ends
      for (const input of container.querySelectorAll<HTMLInputElement>("[data-lab] input[type=range]")) {
        for (const value of [input.min, input.max]) {
          act(() => {
            fireEvent.change(input, { target: { value } })
          })
          expect(container.textContent, `slider at ${value}`).not.toMatch(BROKEN)
          checkLanguage()
          expect(texErrors(container), `formulas KaTeX could not parse, slider at ${value}`).toEqual([])
        }
      }
      // flip every switch, press every option and button inside the widgets
      for (const el of container.querySelectorAll<HTMLElement>("[data-lab] [role=switch], [data-lab] [role=radio], [data-lab] button:not([role=combobox]), [data-lab] [role=button]")) {
        act(() => {
          fireEvent.click(el)
        })
        expect(container.textContent, `after clicking ${el.getAttribute("aria-label") ?? el.textContent}`).not.toMatch(BROKEN)
        checkLanguage()
        expect(texErrors(container), `formulas KaTeX could not parse, after clicking ${el.getAttribute("aria-label") ?? el.textContent}`).toEqual([])
      }
      // answer every quiz with each option in turn: the hint for a wrong pick and the explanation for the right one
      for (const el of container.querySelectorAll<HTMLElement>("[role=radiogroup] [role=radio]")) {
        if (el.closest("[data-lab]")) continue
        act(() => {
          fireEvent.click(el)
        })
        expect(container.textContent, `after answering ${el.textContent}`).not.toMatch(BROKEN)
        checkLanguage()
      }
      // nothing in the pictures may be drawn at NaN coordinates
      const bad = [...container.querySelectorAll("svg *")].filter((n) => [...n.attributes].some((a) => /NaN|undefined/.test(a.value)))
      expect(bad.map((n) => n.outerHTML.slice(0, 120)), "SVG attributes with NaN").toEqual([])
      expect([...untranslated], "Chinese left in the translation (a widget without its English copy?)").toEqual([])
      cleanup()
    })
  }

  it("has no content file outside the curriculum", () => {
    const known = new Set(LESSONS.flatMap((l) => LOCALES.map((locale) => lessonFile(l.key, locale))))
    expect(Object.keys(modules).filter((p) => !known.has(p))).toEqual([])
  })
})
