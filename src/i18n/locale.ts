/*
 * The site's languages: jim-learn/kit's. Chinese lives at the root (/learn/basics/ohms-law), English under /en
 * (/en/learn/basics/ohms-law), so no link that has shipped ever changes. Which ones are published is in
 * src/site/site.config.ts.
 *
 * Plain TypeScript with no React: vite.config.ts and the scripts load it in Node.
 */
import { publishedOf, type Published } from "jim-learn/kit/config"
import { SITE } from "../site/site.config.ts"

export { DEFAULT_LOCALE, LANG_TAG, LOCALES, LOCALE_NAME, OG_LOCALE, localeOf, stripLocale, withLocale, type Locale } from "jim-learn/kit/config"

/** Which languages are built into pages, listed in the sitemap and offered in the language switch. */
export const PUBLISHED: Published = publishedOf(SITE)
