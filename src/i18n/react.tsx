import * as React from "react"
import { DEFAULT_LOCALE, withLocale, type Locale } from "./locale"
import { SITE_TEXT, type SiteText } from "./site"

/** The language of the page being shown. The shell provides it from the URL; tests and bare widgets get Chinese. */
export const LocaleContext = React.createContext<Locale>(DEFAULT_LOCALE)

export function useLocale(): Locale {
  return React.useContext(LocaleContext)
}

/** Turn a site path into the current language's: "/learn/x" → "/en/learn/x" on an English page. */
export function useLocalePath(): (path: string) => string {
  const locale = useLocale()
  return React.useCallback((path: string) => withLocale(path, locale), [locale])
}

/** The site's own words (navigation, buttons, the lab kit) in the current language. */
export function useSiteText(): SiteText {
  return SITE_TEXT[useLocale()]
}

/**
 * A widget's words, kept beside its code:
 *
 *   const COPY = { zh: { title: "欧姆定律实验台" }, en: { title: "Ohm's law bench" } }
 *   const t = useCopy(COPY)
 *
 * `en` must have every key `zh` has (the type checks it). A widget not yet translated has no `en`
 * and shows its Chinese on English pages; the i18n test lists those.
 */
export function useCopy<T>(copy: { zh: T; en?: NoInfer<T> }): T {
  const locale = useLocale()
  return (locale === "en" && copy.en) || copy.zh
}
