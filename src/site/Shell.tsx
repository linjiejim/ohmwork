import { Cable, Calculator, Shapes } from "lucide-react"
import { Shell as CourseShell, type NavPage, type SearchGroup } from "jim-learn/kit"
import type { Locale } from "@/i18n/locale"
import { SITE_TEXT } from "@/i18n/site"
import { TOOLS, toolPath, toolText } from "@/site/tools"

/*
 * jim-learn/kit's shell with Ohmwork's own pages (circuit bench, toolbox, symbols) in the sidebar and ⌘K, and every tool as a ⌘K
 * group. 首页 and 术语表 are the kit's.
 */
const pages = (locale: Locale): NavPage[] => {
  const { nav } = SITE_TEXT[locale]
  return [
    { path: "/circuits", label: nav.circuits, icon: Cable, keywords: nav.circuitsKeywords },
    { path: "/tools", label: nav.tools, icon: Calculator, keywords: nav.toolsKeywords },
    { path: "/symbols", label: nav.symbols, icon: Shapes, keywords: nav.symbolsKeywords },
  ]
}

const search = (locale: Locale): SearchGroup[] => [
  {
    heading: SITE_TEXT[locale].search.tools,
    items: TOOLS.map((tool) => {
      const words = toolText(tool, locale)
      return { value: `tool ${words.title}`, label: words.title, to: toolPath(tool.id), icon: <tool.icon />, keywords: words.keywords }
    }),
  },
]

/** The home page takes the whole width, with the sidebar folded away and a top bar of its own (jim-learn/kit's HomePage). */
const wide = (path: string) => (path === "/" ? { topBar: false } : false)

export function Shell() {
  return <CourseShell pages={pages} search={search} wide={wide} />
}
