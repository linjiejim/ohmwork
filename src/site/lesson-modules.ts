import * as React from "react"
import { DEFAULT_LOCALE, type Locale } from "@/i18n/locale"

// Every lesson is its own chunk, fetched when opened (or earlier, by preloadLesson).
// Chinese is <slug>.mdx; another language sits beside it as <slug>.<locale>.mdx.
const modules = import.meta.glob<{ default: React.ComponentType }>("/src/content/*/*.mdx")
const lazyLessons = new Map<string, React.LazyExoticComponent<React.ComponentType>>()
const started = new Set<string>()

/** Where a lesson's text is in a language: "/src/content/basics/ohms-law.en.mdx". */
export const lessonFile = (key: string, locale: Locale = DEFAULT_LOCALE) => `/src/content/${key}${locale === DEFAULT_LOCALE ? "" : `.${locale}`}.mdx`

/**
 * A lesson's text in a language, and whether it really is in that language: an untranslated lesson
 * falls back to Chinese (`translated: false`) so the page still teaches something.
 */
export function lessonComponent(key: string, locale: Locale = DEFAULT_LOCALE) {
  const own = lessonFile(key, locale) in modules
  const file = own ? lessonFile(key, locale) : lessonFile(key)
  const load = modules[file]
  if (!load) return null
  if (!lazyLessons.has(file)) lazyLessons.set(file, React.lazy(load))
  return { Content: lazyLessons.get(file)!, translated: own }
}

/**
 * Start fetching a lesson's chunk so opening it is instant. The browser caches
 * the module, so React.lazy's own import later resolves at once. Failures are
 * ignored here: the lesson page shows the error when it is actually opened.
 */
export function preloadLesson(key: string, locale: Locale = DEFAULT_LOCALE) {
  const file = lessonFile(key, locale) in modules ? lessonFile(key, locale) : lessonFile(key)
  if (started.has(file)) return
  const load = modules[file]
  if (!load) return
  started.add(file)
  load().catch(() => started.delete(file))
}

/** Preload a few lessons when the browser is idle. */
export function preloadWhenIdle(keys: string[], locale: Locale = DEFAULT_LOCALE) {
  const run = () => keys.forEach((key) => preloadLesson(key, locale))
  if ("requestIdleCallback" in window) {
    const id = window.requestIdleCallback(run, { timeout: 2000 })
    return () => window.cancelIdleCallback(id)
  }
  const t = setTimeout(run, 500)
  return () => clearTimeout(t)
}
