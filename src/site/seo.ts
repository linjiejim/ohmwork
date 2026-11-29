/*
 * What each URL is called, for the browser tab, search results and share cards, in every language.
 * The app sets document.title from it on every navigation; the build (vite.config.ts) writes one
 * HTML file per page with the same title, description, language and Open Graph tags, plus sitemap.xml.
 *
 * vite.config.ts loads this file in plain Node, so it and what it imports
 * use relative paths, not the "@/" alias.
 */
import { LESSONS, STAGES, chapterPath, chapterText, lessonPath, lessonText, levelText, stageText } from "../curriculum/curriculum.ts"
import { DEFAULT_LOCALE, LANG_TAG, LOCALES, OG_LOCALE, PUBLISHED, stripLocale, withLocale, type Locale } from "../i18n/locale.ts"
import { TOOLS, toolPath, toolText } from "./tools.ts"

export const SITE = {
  name: "Ohmwork",
  origin: "https://ohmwork.linjiejim.com",
  title: "Ohmwork · 交互式电子电路学堂",
  description: "Ohmwork：用可以动手拨弄的仿真和动画学电子电路。从电压电流到传感器、射频与 PCB 设计，循序渐进。",
  /** 1200 × 630, made by scripts/og-image.mjs (English: /og-en.png) */
  image: "/og.png",
}

/** The home page's words in each language. */
const HOME: Record<Locale, { title: string; description: string }> = {
  zh: { title: SITE.title, description: SITE.description },
  en: {
    title: "Ohmwork · Learn electronics by nudging circuits",
    description: "Ohmwork teaches electronics with simulations and animations you can drag and tune: from voltage and current to sensors, radio and PCB design, one step at a time.",
  },
}

/**
 * What a page's share card says. Every card is drawn from one template (scripts/og-cards.mjs):
 * the background, brand and layout are shared, only these lines change.
 */
export interface OgCard {
  /** Small line above the title: where the page sits ("电的基础 · 第 2 课"). */
  kicker: string
  title: string
  summary?: string
  /** Quiet facts along the bottom ("入门", "约 8 分钟"). */
  meta?: string[]
}

export interface PageMeta {
  /** "/learn/basics/ohms-law", "/en/learn/basics/ohms-law": no trailing slash. */
  path: string
  locale: Locale
  title: string
  description: string
  /** The page's own share card. Without one the page shares the site's (the home page's first screen). */
  card?: OgCard
}

/** The words that differ between languages in the page list below. */
const WORDS = {
  zh: {
    minutes: (n: number) => `约 ${n} 分钟`,
    chapterDescription: (summary: string, n: number) => `${summary}共 ${n} 节课，每节配一个能动手调的交互仿真。`,
    lessonCount: (n: number) => `${n} 节课`,
    lessonKicker: (chapter: string, n: number) => `${chapter} · 第 ${n} 课`,
    lessonDescription: (summary: string, chapter: string, level: string, minutes: number) => `${summary}「${chapter}」一章，${level}，约 ${minutes} 分钟，边拖边看的交互仿真。`,
    toolbox: "工具箱",
    toolboxTitle: "电子电路常用计算器",
    toolboxDescription: (titles: string[]) => `电子电路常用计算器：${titles.join("、")}。`,
    toolboxSummary: (titles: string[]) => `${titles.join("、")}等，改参数马上出结果。`,
    toolCount: (n: number) => `${n} 个工具`,
    toolDescription: (title: string, lesson?: string) => `${title}：Ohmwork 工具箱里的在线计算器，改参数马上出结果。${lesson ? `原理见「${lesson}」一课。` : ""}`,
    toolSummary: (lesson?: string) => `在线计算器，改参数马上出结果。${lesson ? `原理见「${lesson}」一课。` : ""}`,
    reference: "速查",
    symbols: "符号速查",
    symbolsCard: "原理图符号",
    symbolsDescription: "原理图上的常见符号：长什么样、位号用什么字母、怎么读。",
    glossary: "术语表",
    glossaryDescription: "电子电路课程里出现的名词和缩写，每个一两句话，附讲它的那一课。",
    notFound: "没有这个页面",
  },
  en: {
    minutes: (n: number) => `About ${n} min`,
    chapterDescription: (summary: string, n: number) => `${summary} ${n} lessons, each with an interactive simulation you can tune.`,
    lessonCount: (n: number) => `${n} lessons`,
    lessonKicker: (chapter: string, n: number) => `${chapter} · Lesson ${n}`,
    lessonDescription: (summary: string, chapter: string, level: string, minutes: number) => `${summary} From “${chapter}”, ${level.toLowerCase()}, about ${minutes} minutes, with simulations you can drag.`,
    toolbox: "Toolbox",
    toolboxTitle: "Everyday electronics calculators",
    toolboxDescription: (titles: string[]) => `Everyday electronics calculators: ${titles.join(", ")}.`,
    toolboxSummary: (titles: string[]) => `${titles.join(", ")} and more. Change a value, see the result.`,
    toolCount: (n: number) => `${n} tools`,
    toolDescription: (title: string, lesson?: string) => `${title}: an online calculator in the Ohmwork toolbox. Change a value, see the result.${lesson ? ` The lesson “${lesson}” explains it.` : ""}`,
    toolSummary: (lesson?: string) => `An online calculator. Change a value, see the result.${lesson ? ` The lesson “${lesson}” explains it.` : ""}`,
    reference: "Reference",
    symbols: "Symbols",
    symbolsCard: "Schematic symbols",
    symbolsDescription: "The common schematic symbols: what they look like, their reference letters, how to read them.",
    glossary: "Glossary",
    glossaryDescription: "Every term and abbreviation in the course, in a sentence or two, with the lesson that explains it.",
    notFound: "No such page",
  },
} satisfies Record<Locale, unknown>

/** Every page worth a URL of its own in one language, in the order the course reads. */
function pagesIn(locale: Locale): PageMeta[] {
  const w = WORDS[locale]
  const at = (path: string) => withLocale(path, locale)
  const lessonTitle = (key: string) => {
    const ref = LESSONS.find((l) => l.key === key)
    return ref && lessonText(key, ref.lesson, locale).title
  }
  const toolTitles = TOOLS.map((t) => toolText(t, locale).title)
  return [
    { path: at("/"), locale, title: HOME[locale].title, description: HOME[locale].description },
    ...STAGES.flatMap((stage) =>
      stage.chapters.flatMap((chapter) => {
        const chapterWords = chapterText(chapter, locale)
        return [
          {
            path: at(chapterPath(chapter.id)),
            locale,
            title: `${chapterWords.title} · ${SITE.name}`,
            description: w.chapterDescription(chapterWords.summary, chapter.lessons.length),
            card: {
              kicker: stageText(stage, locale).title,
              title: chapterWords.title,
              summary: chapterWords.summary,
              meta: [w.lessonCount(chapter.lessons.length), w.minutes(chapter.lessons.reduce((sum, l) => sum + l.minutes, 0))],
            },
          },
          ...LESSONS.filter((l) => l.chapter === chapter).map(({ key, lesson }) => {
            const words = lessonText(key, lesson, locale)
            const level = levelText(lesson.level, locale)
            return {
              path: at(lessonPath(key)),
              locale,
              title: `${words.title} · ${SITE.name}`,
              description: w.lessonDescription(words.summary, chapterWords.title, level, lesson.minutes),
              card: {
                kicker: w.lessonKicker(chapterWords.title, chapter.lessons.indexOf(lesson) + 1),
                title: words.title,
                summary: words.summary,
                meta: [level, w.minutes(lesson.minutes)],
              },
            }
          }),
        ]
      }),
    ),
    {
      path: at("/tools"),
      locale,
      title: `${w.toolbox} · ${SITE.name}`,
      description: w.toolboxDescription(toolTitles),
      card: { kicker: w.toolbox, title: w.toolboxTitle, summary: w.toolboxSummary(toolTitles.slice(0, 4)), meta: [w.toolCount(TOOLS.length)] },
    },
    ...TOOLS.map((t) => {
      const lesson = t.lesson && lessonTitle(t.lesson)
      const title = toolText(t, locale).title
      return {
        path: at(toolPath(t.id)),
        locale,
        title: `${title} · ${w.toolbox} · ${SITE.name}`,
        description: w.toolDescription(title, lesson),
        card: { kicker: w.toolbox, title, summary: w.toolSummary(lesson) },
      }
    }),
    {
      path: at("/symbols"),
      locale,
      title: `${w.symbols} · ${SITE.name}`,
      description: w.symbolsDescription,
      card: { kicker: w.reference, title: w.symbolsCard, summary: w.symbolsDescription },
    },
    {
      path: at("/glossary"),
      locale,
      title: `${w.glossary} · ${SITE.name}`,
      description: w.glossaryDescription,
      card: { kicker: w.reference, title: w.glossary, summary: w.glossaryDescription },
    },
  ]
}

/** Every page in every language, published or not: what the app names a page by (also /en/… in development). */
const ALL_PAGES: PageMeta[] = LOCALES.flatMap(pagesIn)

/** The pages the build writes, the sitemap lists and cards are drawn for: published languages only. */
export const SITE_PAGES: PageMeta[] = ALL_PAGES.filter((p) => PUBLISHED[p.locale])

/** Where a page's card is published: /learn/basics/ohms-law → /og/learn/basics/ohms-law.png. */
export const ogImagePath = (page: PageMeta) => (page.card ? `/og${page.path}.png` : page.locale === "en" ? "/og-en.png" : SITE.image)

/** Bump when scripts/og-cards.mjs changes how cards are drawn: the test then asks for a redraw. */
export const OG_TEMPLATE = 1

/** The tab title of a page that doesn't exist, in a language. */
export const notFoundTitle = (locale: Locale = DEFAULT_LOCALE) => `${WORDS[locale].notFound} · ${SITE.name}`
export const NOT_FOUND_TITLE = notFoundTitle()

const byPath = new Map(ALL_PAGES.map((p) => [p.path, p]))

export function pageMeta(pathname: string): PageMeta | undefined {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname
  return byPath.get(path)
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

const published = LOCALES.filter((l) => PUBLISHED[l])

/** The same page in every published language, for hreflang (only when there is more than one). */
function alternates(page: PageMeta): string[] {
  if (published.length < 2) return []
  const base = stripLocale(page.path)
  const link = (lang: string, locale: Locale) => `<link rel="alternate" hreflang="${lang}" href="${esc(SITE.origin + withLocale(base, locale))}" />`
  return [...published.map((l) => link(LANG_TAG[l], l)), link("x-default", DEFAULT_LOCALE)]
}

/**
 * The built index.html, retitled for one page: language, title and description replaced, canonical URL,
 * language alternates and share-card tags added. No page → the 404 fallback: kept out of search.
 */
export function pageHtml(html: string, page: PageMeta | undefined): string {
  const locale = page?.locale ?? DEFAULT_LOCALE
  const title = page?.title ?? notFoundTitle(locale)
  const description = page?.description ?? HOME[locale].description
  const url = page && SITE.origin + page.path
  const tags = page
    ? [
        `<link rel="canonical" href="${esc(url!)}" />`,
        ...alternates(page),
        `<meta property="og:type" content="${stripLocale(page.path).startsWith("/learn/") ? "article" : "website"}" />`,
        `<meta property="og:site_name" content="${SITE.name}" />`,
        `<meta property="og:locale" content="${OG_LOCALE[locale]}" />`,
        `<meta property="og:url" content="${esc(url!)}" />`,
        `<meta property="og:title" content="${esc(title)}" />`,
        `<meta property="og:description" content="${esc(description)}" />`,
        `<meta property="og:image" content="${SITE.origin}${ogImagePath(page)}" />`,
        `<meta property="og:image:width" content="1200" />`,
        `<meta property="og:image:height" content="630" />`,
        `<meta property="og:image:alt" content="${esc(page.card?.title ?? SITE.name)}" />`,
        `<meta name="twitter:card" content="summary_large_image" />`,
      ]
    : [`<meta name="robots" content="noindex" />`]
  const swaps: [RegExp, string][] = [
    [/<html lang="[^"]*">/, `<html lang="${LANG_TAG[locale]}">`],
    [/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`],
    [/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(description)}" />`],
    [/\s*<\/head>/, `\n    ${tags.join("\n    ")}\n  </head>`],
  ]
  // each tag must be there exactly once, or every page would quietly ship the home page's
  return swaps.reduce((out, [re, tag]) => {
    if (out.match(new RegExp(re, "g"))?.length !== 1) {
      throw new Error(`pageHtml: index.html needs exactly one ${re}; update the patterns in src/site/seo.ts`)
    }
    return out.replace(re, () => tag)
  }, html)
}

export function sitemapXml(pages: PageMeta[] = SITE_PAGES): string {
  const many = published.length > 1
  const urls = pages.map((p) => {
    const others = many ? published.map((l) => `<xhtml:link rel="alternate" hreflang="${LANG_TAG[l]}" href="${esc(SITE.origin + withLocale(stripLocale(p.path), l))}" />`).join("") : ""
    return `  <url><loc>${esc(SITE.origin + p.path)}</loc>${others}</url>`
  })
  const ns = many ? ` xmlns:xhtml="http://www.w3.org/1999/xhtml"` : ""
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${ns}>\n${urls.join("\n")}\n</urlset>\n`
}
