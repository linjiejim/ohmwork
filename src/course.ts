import type * as React from "react"
import { defineCourse, type ChapterArt } from "jim-learn/kit"
import { curriculum } from "@/curriculum/curriculum"
import { suggestCircuits, thinkToDraw } from "@/circuit/asking"
import { circuitBlock } from "@/circuit/tutor-block"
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
  /*
   * 助教: a side panel where the reader asks a model about the page, with a DeepSeek key of their own (kept
   * encrypted in the browser, sent to DeepSeek only). The panel, markdown and mermaid are fetched when it is
   * first opened; a lesson's source is fetched when a question about it is asked. A signed-in reader without a key
   * gets a few questions a day through the account center (`trial`; off wherever sign-in is off). The panel tells
   * guests about the trial as soon as it is on here, so a build only turns it on once the account center really
   * offers it: VITE_TUTOR_TRIAL=1 (a repository variable, like VITE_ACCOUNT_BASE). Always on in development.
   * jim-learn's docs/tutor.md has the whole of it.
   */
  tutor: {
    load: () => import("jim-learn/kit/tutor"),
    subject: { zh: "电子电路", en: "electronics" },
    brief: {
      zh: "这门课的约定：计算题写出代入数值的那一步，结果带单位。涉及市电、高压、大电流和锂电池的操作，回答里提醒安全。",
      en: "This course's habits: in a calculation, show the step where the numbers go in, and give the result with its unit. When mains voltage, high voltage, large currents or lithium cells are involved, mention safety.",
    },
    // each lesson's source as a text file of the site: vite.config.ts → lessonSources() writes them
    sources: `${import.meta.env.BASE_URL}lesson-source`,
    mermaid: () => import("mermaid"),
    // ```circuit in an answer: a schematic, laid out from a description of what connects to what (docs/CIRCUIT.md)
    blocks: { circuit: circuitBlock },
    // drawing one is worth thinking first: 深入思考 is on for these questions, with a line saying why
    think: thinkToDraw,
    suggest: suggestCircuits,
    trial: import.meta.env.DEV || import.meta.env.VITE_TUTOR_TRIAL === "1",
    // development: the model's address can be changed in settings, to point at a stand-in on localhost
    customEndpoint: import.meta.env.DEV,
  },
})
