import { useLocale } from "jim-learn/kit"
import { SITE_TEXT, type SiteText } from "./site"

/*
 * The language of the page and words beside the code that shows them: jim-learn/kit's (useLocale, useLocalePath,
 * useCopy). Widgets keep importing them from here.
 */
export { LocaleContext, useCopy, useLocale, useLocalePath } from "jim-learn/kit"

/** Ohmwork's own words (toolbox, symbols, the home page's pitch, the circuit kit) in the current language. */
export function useSiteText(): SiteText {
  return SITE_TEXT[useLocale()]
}
