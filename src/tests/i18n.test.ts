/**
 * Languages: Chinese at the root and every other language under its prefix, the course catalogue
 * translated in full, and each language's pages named, linked and kept out of the build until published.
 */
import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { CHAPTERS, LESSONS, STAGES } from "@/curriculum/curriculum"
import { CHAPTERS_EN, LESSONS_EN, STAGES_EN } from "@/curriculum/curriculum.en"
import { LOCALES, PUBLISHED, localeOf, stripLocale, withLocale } from "@/i18n/locale"
import { SITE_TEXT } from "@/i18n/site"
import { course } from "@/course"
import { SITE_PAGES, pageHtml, pageMeta } from "@/site/seo"

const indexHtml = fs.readFileSync(path.resolve(import.meta.dirname, "../../index.html"), "utf8")

describe("paths", () => {
  it("tells the language from the path", () => {
    expect(localeOf("/")).toBe("zh")
    expect(localeOf("/learn/basics/ohms-law")).toBe("zh")
    expect(localeOf("/en")).toBe("en")
    expect(localeOf("/en/learn/basics/ohms-law")).toBe("en")
    // a Chinese page whose first segment merely starts with "en" stays Chinese
    expect(localeOf("/energy")).toBe("zh")
  })

  it("adds and strips the prefix, keeping queries and hashes", () => {
    expect(withLocale("/", "en")).toBe("/en")
    expect(withLocale("/learn/basics/ohms-law", "en")).toBe("/en/learn/basics/ohms-law")
    expect(withLocale("/glossary?q=阻抗#top", "en")).toBe("/en/glossary?q=阻抗#top")
    expect(withLocale("/en/tools", "zh")).toBe("/tools")
    expect(withLocale("/en/tools", "en")).toBe("/en/tools")
    expect(withLocale("https://example.com/x", "en")).toBe("https://example.com/x")
    expect(withLocale("#section", "en")).toBe("#section")
    expect(stripLocale("/en")).toBe("/")
    expect(stripLocale("/en/symbols")).toBe("/symbols")
    expect(stripLocale("/symbols")).toBe("/symbols")
  })
})

describe("catalogue", () => {
  it("has English words for every stage, chapter and lesson", () => {
    expect(STAGES.filter((s) => !STAGES_EN[s.id]).map((s) => s.id)).toEqual([])
    expect(CHAPTERS.filter((c) => !CHAPTERS_EN[c.id]).map((c) => c.id)).toEqual([])
    expect(LESSONS.filter((l) => !LESSONS_EN[l.key]).map((l) => l.key)).toEqual([])
  })

  it("translates nothing that isn't in the course", () => {
    const keys = new Set(LESSONS.map((l) => l.key))
    expect(Object.keys(LESSONS_EN).filter((k) => !keys.has(k))).toEqual([])
    expect(Object.keys(CHAPTERS_EN).filter((k) => !CHAPTERS.some((c) => c.id === k))).toEqual([])
  })

  it("keeps Chinese out of the English catalogue and site words (the kit's English with this course's changes too)", () => {
    const fn = (_: string, v: unknown) => (typeof v === "function" ? v.toString() : v)
    const words = JSON.stringify([STAGES_EN, CHAPTERS_EN, LESSONS_EN]) + JSON.stringify(SITE_TEXT.en, fn) + JSON.stringify(course.text("en"), fn)
    expect(words.match(/\p{Script=Han}+/gu) ?? []).toEqual([])
  })
})

describe("pages in every language", () => {
  it("names the English pages, published or not, so /en works in development", () => {
    expect(pageMeta("/en")?.title).toMatch(/Ohmwork/)
    expect(pageMeta("/en/learn/basics/ohms-law")?.title).toBe("Ohm's law · Ohmwork")
    expect(pageMeta("/en/learn/basics/ohms-law")?.locale).toBe("en")
    expect(pageMeta("/en/learn/basics")?.card?.kicker).toBe("Stage 1 · Circuit basics")
  })

  it("builds only published languages", () => {
    for (const locale of LOCALES) expect(SITE_PAGES.some((p) => p.locale === locale), locale).toBe(PUBLISHED[locale])
  })

  it("writes the page's language into its HTML", () => {
    const en = pageHtml(indexHtml, pageMeta("/en/learn/basics/ohms-law"))
    expect(en).toContain('<html lang="en">')
    expect(en).toContain('<meta property="og:locale" content="en_US" />')
    expect(en).toContain("<title>Ohm's law · Ohmwork</title>")
    const zh = pageHtml(indexHtml, pageMeta("/learn/basics/ohms-law"))
    expect(zh).toContain('<html lang="zh-CN">')
  })

  it("links a page to its other languages only once there is more than one", () => {
    const html = pageHtml(indexHtml, pageMeta("/learn/basics/ohms-law"))
    const published = LOCALES.filter((l) => PUBLISHED[l])
    if (published.length > 1) {
      expect(html).toContain('hreflang="en" href="https://ohmwork.linjiejim.com/en/learn/basics/ohms-law"')
      expect(html).toContain('hreflang="x-default"')
    } else {
      expect(html).not.toContain("hreflang")
    }
  })
})
