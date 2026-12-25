/*
 * What each URL is called, for the browser tab, search results and share cards, in every language:
 * jim-learn/kit's createSeo over the curriculum, plus this course's own pages (toolbox, every tool, symbols,
 * glossary). The build (vite.config.ts) writes one HTML file per page from it; `npx jim-learn-og cards` draws
 * each page's card.
 *
 * vite.config.ts and the kit's scripts load this file in plain Node, so it and what it imports
 * use relative paths, not the "@/" alias.
 */
import { BookA, Cable, Calculator, Shapes } from "lucide-react"
import { createSeo, type Locale } from "jim-learn/kit/config"
import { LESSONS, curriculum, lessonText } from "../curriculum/curriculum.ts"
import { SITE } from "./site.config.ts"
import { TEXT } from "./text.ts"
import { TOOLS, toolPath, toolText } from "./tools.ts"

export { SITE }

/** The words of this course's own pages (toolbox, symbols, glossary) in each language. */
const WORDS = {
  zh: {
    toolbox: "工具箱",
    toolboxTitle: "电子电路常用计算器",
    toolboxDescription: (titles: string[]) => `电子电路常用计算器：${titles.join("、")}。`,
    toolboxSummary: (titles: string[]) => `${titles.join("、")}等，改参数马上出结果。`,
    toolCount: (n: number) => `${n} 个工具`,
    toolDescription: (title: string, lesson?: string) => `${title}：Ohmwork 工具箱里的在线计算器，改参数马上出结果。${lesson ? `原理见「${lesson}」一课。` : ""}`,
    toolSummary: (lesson?: string) => `在线计算器，改参数马上出结果。${lesson ? `原理见「${lesson}」一课。` : ""}`,
    circuits: "电路台",
    circuitsCard: "和助教一起画电路",
    circuitsDescription: "说一句想要什么电路，助教画出原理图；点元件、看连线，按步骤看电流怎么走。自带 15 个常用电路。",
    reference: "速查",
    symbols: "符号速查",
    symbolsCard: "原理图符号",
    symbolsDescription: "原理图上的常见符号：长什么样、位号用什么字母、怎么读。",
    glossary: "术语表",
    glossaryDescription: "电子电路课程里出现的名词和缩写，每个一两句话，附讲它的那一课。",
  },
  en: {
    toolbox: "Toolbox",
    toolboxTitle: "Everyday electronics calculators",
    toolboxDescription: (titles: string[]) => `Everyday electronics calculators: ${titles.join(", ")}.`,
    toolboxSummary: (titles: string[]) => `${titles.join(", ")} and more. Change a value, see the result.`,
    toolCount: (n: number) => `${n} tools`,
    toolDescription: (title: string, lesson?: string) => `${title}: an online calculator in the Ohmwork toolbox. Change a value, see the result.${lesson ? ` The lesson “${lesson}” explains it.` : ""}`,
    toolSummary: (lesson?: string) => `An online calculator. Change a value, see the result.${lesson ? ` The lesson “${lesson}” explains it.` : ""}`,
    circuits: "Circuits",
    circuitsCard: "Draw circuits with the tutor",
    circuitsDescription: "Say what circuit you want and the tutor draws the schematic. Press a part, follow a wire, and watch the current step by step. Comes with 15 common circuits.",
    reference: "Reference",
    symbols: "Symbols",
    symbolsCard: "Schematic symbols",
    symbolsDescription: "The common schematic symbols: what they look like, their reference letters, how to read them.",
    glossary: "Glossary",
    glossaryDescription: "Every term and abbreviation in the course, in a sentence or two, with the lesson that explains it.",
  },
} satisfies Record<Locale, unknown>


export const seo = createSeo({
  site: SITE,
  curriculum,
  text: TEXT,
  pages: ({ locale, at, site }) => {
    const w = WORDS[locale]
    const lessonTitle = (key: string) => {
      const ref = LESSONS.find((l) => l.key === key)
      return ref && lessonText(key, ref.lesson, locale).title
    }
    const toolTitles = TOOLS.map((t) => toolText(t, locale).title)
    return [
      { path: at("/circuits"), title: `${w.circuits} · ${site.name}`, description: w.circuitsDescription, card: { kicker: w.circuits, title: w.circuitsCard, summary: w.circuitsDescription } },
      {
        path: at("/tools"),
        title: `${w.toolbox} · ${site.name}`,
        description: w.toolboxDescription(toolTitles),
        card: { kicker: w.toolbox, title: w.toolboxTitle, summary: w.toolboxSummary(toolTitles.slice(0, 4)), meta: [w.toolCount(TOOLS.length)] },
      },
      ...TOOLS.map((t) => {
        const lesson = t.lesson && lessonTitle(t.lesson)
        const title = toolText(t, locale).title
        return {
          path: at(toolPath(t.id)),
          title: `${title} · ${w.toolbox} · ${site.name}`,
          description: w.toolDescription(title, lesson),
          card: { kicker: w.toolbox, title, summary: w.toolSummary(lesson) },
        }
      }),
      { path: at("/symbols"), title: `${w.symbols} · ${site.name}`, description: w.symbolsDescription, card: { kicker: w.reference, title: w.symbolsCard, summary: w.symbolsDescription } },
      { path: at("/glossary"), title: `${w.glossary} · ${site.name}`, description: w.glossaryDescription, card: { kicker: w.reference, title: w.glossary, summary: w.glossaryDescription } },
    ]
  },
})

/** The faint picture on a share card for pages outside the curriculum (chapters and lessons use their chapter's icon). */
export const OG_ICONS = {
  "/circuits": Cable,
  "/tools": Calculator,
  "/symbols": Shapes,
  "/glossary": BookA,
  ...Object.fromEntries(TOOLS.map((t) => [toolPath(t.id), t.icon])),
}

export const { SITE_PAGES, pageMeta, pageHtml, sitemapXml, notFoundTitle, ogImagePath } = seo
export const NOT_FOUND_TITLE = notFoundTitle()
export { OG_TEMPLATE } from "jim-learn/kit/config"
export type { OgCard, PageMeta } from "jim-learn/kit/config"
