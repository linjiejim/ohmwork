import type * as React from "react"
import { defineCourse, type ChapterArt } from "jim-learn/kit"
import { curriculum } from "@/curriculum/curriculum"
import { SERIES_COLORS, trace } from "@/lab/colors"
import { GLOSSARY } from "@/site/glossary-data"
import { seo } from "@/site/seo"
import { SITE } from "@/site/site.config"
import { TEXT } from "@/site/text"

type Modules = Record<string, () => Promise<{ default: React.ComponentType }>>

/*
 * Ohmwork as jim-learn/kit sees it: config, curriculum, where the lessons (Chinese and English) and films are,
 * words, colours. main.tsx mounts it with <CourseProvider>.
 */
export const course = defineCourse({
  site: SITE,
  curriculum,
  seo,
  text: TEXT,
  glossary: GLOSSARY,
  content: import.meta.glob("/src/content/*/*.mdx") as Modules,
  films: import.meta.glob("/src/films/*/*/Film.tsx") as Modules,
  art: import.meta.glob<{ default: ChapterArt }>("/src/art/*.tsx"),
  // without VITE_ACCOUNT_BASE sign-in is off and the site is local-only, in development too (`npm run dev:account` sets it)
  accountBase: import.meta.env.VITE_ACCOUNT_BASE,
  accountApp: import.meta.env.VITE_ACCOUNT_APP,
  // English is published; nothing else to preview
  preview: import.meta.env.DEV,
  // voltage orange, current blue: <Timing> draws a signal as a voltage unless it says otherwise
  colors: { series: SERIES_COLORS, signal: trace.voltage },
})
