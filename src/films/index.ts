import * as React from "react"
import { DEFAULT_LOCALE, type Locale } from "@/i18n/locale"

/*
 * Lesson films live at src/films/<chapter>/<lesson>/Film.tsx, next to their
 * film.json (script), timing.json and audio.mp3 (both written by
 * scripts/films/build.py). Each is its own chunk, fetched only on a lesson
 * that has one; its audio only when it is played.
 */
const modules = import.meta.glob<{ default: React.ComponentType }>("/src/films/*/*/Film.tsx")
const cache = new Map<string, React.LazyExoticComponent<React.ComponentType>>()

/**
 * The film for a lesson key ("basics/ohms-law"), or null when the lesson has none. Films are narrated
 * in Chinese; other languages get none until they have their own voice-over.
 */
export function lessonFilm(key: string, locale: Locale = DEFAULT_LOCALE) {
  if (locale !== DEFAULT_LOCALE) return null
  const load = modules[`/src/films/${key}/Film.tsx`]
  if (!load) return null
  let film = cache.get(key)
  if (!film) {
    film = React.lazy(load)
    cache.set(key, film)
  }
  return film
}
