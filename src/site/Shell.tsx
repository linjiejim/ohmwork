import * as React from "react"
import { Outlet, useLocation, useNavigate } from "react-router-dom"
import { BookA, Calculator, Circle, CircleCheck, CloudOff, Home, Moon, Search, Shapes, Sun, User } from "lucide-react"
import { AppShell, NavGroup, NavItem } from "@/components/ui/app-shell"
import { CommandGroup, CommandItem, CommandPalette, useCommandPalette } from "@/components/ui/command-palette"
import { Kbd } from "@/components/ui/kbd"
import { IconButton } from "@/components/ui/button"
import { AccountDialog } from "@/auth/AccountDialog"
import { displayName, initAuth, openAccountDialog, startLogin, useAuth } from "@/auth/store"
import { resolveAppearance, useAppearance } from "@/lib/appearance"
import { LESSONS, STAGES, chapterPath, chapterText, lessonPath, lessonText, stageText } from "@/curriculum/curriculum"
import { useProgress } from "@/curriculum/progress"
import { GLOSSARY, glossaryText } from "@/site/glossary-data"
import { preloadWhenIdle } from "@/site/lesson-modules"
import { notFoundTitle, pageMeta } from "@/site/seo"
import { TOOLS, toolPath, toolText } from "@/site/tools"
import { LANG_TAG, LOCALE_NAME, PUBLISHED, localeOf, stripLocale, withLocale, type Locale } from "@/i18n/locale"
import { LocaleContext, useLocale, useLocalePath, useSiteText } from "@/i18n/react"
import { SITE_TEXT } from "@/i18n/site"
import { notify } from "@/components/ui/toast"
import { configureStrings, en as kitEn, zh as kitZh } from "@/lib/strings"

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <rect width="24" height="24" rx="6" fill="currentColor" />
      <path d="M3.5 12H7L8.5 7.5L11.5 16.5L14.5 7.5L16 12H20.5" fill="none" stroke="var(--background)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Brand() {
  const navigate = useNavigate()
  const to = useLocalePath()
  return (
    <button type="button" onClick={() => navigate(to("/"))} className="flex items-center gap-2 rounded-md px-1 text-body font-semibold">
      <BrandMark className="size-5 shrink-0" />
      Ohmwork
    </button>
  )
}

/** The reference pages at the top of the sidebar and in the ⌘K palette, in the current language. */
function usePages() {
  const { nav } = useSiteText()
  return [
    { path: "/", label: nav.home, icon: Home, keywords: nav.homeKeywords },
    { path: "/tools", label: nav.tools, icon: Calculator, keywords: nav.toolsKeywords },
    { path: "/symbols", label: nav.symbols, icon: Shapes, keywords: nav.symbolsKeywords },
    { path: "/glossary", label: nav.glossary, icon: BookA, keywords: nav.glossaryKeywords },
  ]
}

/** An open chapter's lessons are the next clicks in the sidebar: fetch them while idle so switching shows no blank. */
function PreloadChapter({ keys }: { keys: string[] }) {
  const id = keys.join()
  const locale = useLocale()
  React.useEffect(() => preloadWhenIdle(id.split(","), locale), [id, locale])
  return null
}

function SideNav({ onSearch }: { onSearch: () => void }) {
  const path = stripLocale(useLocation().pathname)
  const navigate = useNavigate()
  const progress = useProgress()
  const locale = useLocale()
  const to = useLocalePath()
  const t = useSiteText()
  const [, , activeChapter, activeLesson] = path.split("/")
  const inLearn = path.startsWith("/learn/")
  return (
    <>
      <NavGroup>
        <NavItem icon={<Search />} label={t.nav.search} onClick={onSearch} trailing={<Kbd>⌘K</Kbd>} />
        {usePages().map((p) => (
          <NavItem key={p.path} icon={<p.icon />} label={p.label} active={path === p.path || (p.path !== "/" && path.startsWith(`${p.path}/`))} onClick={() => navigate(to(p.path))} />
        ))}
      </NavGroup>
      {STAGES.map((stage) => (
        <NavGroup key={stage.id} label={stageText(stage, locale).title}>
          {stage.chapters.map((chapter) => {
            const open = inLearn && activeChapter === chapter.id
            return (
              <React.Fragment key={chapter.id}>
                <NavItem
                  icon={<chapter.icon />}
                  label={chapterText(chapter, locale).title}
                  active={open && !activeLesson}
                  onClick={() => navigate(to(chapterPath(chapter.id)))}
                  trailing={
                    <span className="tabular text-caption text-faint-foreground">
                      {progress.chapterCount(chapter)}/{chapter.lessons.length}
                    </span>
                  }
                />
                {open && <PreloadChapter keys={chapter.lessons.map((l) => `${chapter.id}/${l.slug}`)} />}
                {open && (
                  <li>
                    <ul className="my-0.5 ml-4 flex flex-col gap-px border-l pl-1.5">
                      {chapter.lessons.map((lesson) => {
                        const key = `${chapter.id}/${lesson.slug}`
                        return (
                          <NavItem
                            key={key}
                            icon={progress.isDone(key) ? <CircleCheck className="text-success" /> : <Circle className="text-faint-foreground" />}
                            label={lessonText(key, lesson, locale).title}
                            active={activeLesson === lesson.slug}
                            onClick={() => navigate(to(lessonPath(key)))}
                          />
                        )
                      })}
                    </ul>
                  </li>
                )}
              </React.Fragment>
            )
          })}
        </NavGroup>
      ))}
    </>
  )
}

export const REPO_URL = "https://github.com/linjiejim/ohmwork"
export const AUTHOR = { name: "Jim Lin", url: "https://jimlin.me" }

/** lucide dropped brand icons, so the GitHub mark is drawn here. */
function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={className}>
      <path
        fill="currentColor"
        d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
      />
    </svg>
  )
}

/** Optional account entry in the corner of the sidebar; hidden when the account service is unconfigured. */
function AccountFooterEntry() {
  const auth = useAuth()
  const { nav } = useSiteText()
  if (auth.status === "disabled") return null
  if (auth.status === "authenticated" && auth.user) {
    const label = displayName(auth.user)
    return (
      <button
        type="button"
        onClick={openAccountDialog}
        className="flex h-(--nav-item-h) w-full items-center gap-2 rounded-md px-2 text-body text-foreground transition-colors duration-(--duration-fast) hover:bg-accent"
      >
        <User className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate text-left">{label}</span>
        {auth.syncState === "offline" && <CloudOff className="size-3.5 shrink-0 text-warning" aria-label={nav.offline} />}
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={() => void startLogin()}
      className="flex h-(--nav-item-h) w-full items-center gap-2 rounded-md px-2 text-body text-muted-foreground transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground"
    >
      <User className="size-4 shrink-0" />
      <span className="truncate">{nav.signIn}</span>
    </button>
  )
}

/**
 * One icon in the top bar: light or dark, showing where a click takes you. With nothing picked the
 * site follows the OS. Switching to whatever the OS is showing right now hands the choice back to the
 * OS, so "follow the system" stays reachable without a third state. A stored pick outlives later OS
 * switches.
 */
function AppearanceToggle() {
  const { resolved, setAppearance } = useAppearance()
  const { nav } = useSiteText()
  const next = resolved === "dark" ? "light" : "dark"
  return (
    <IconButton
      label={next === "dark" ? nav.toDark : nav.toLight}
      size="icon-sm"
      className="text-muted-foreground"
      onClick={() => setAppearance(next === resolveAppearance("system") ? "system" : next)}
    >
      {next === "dark" ? <Moon /> : <Sun />}
    </IconButton>
  )
}

/** Bottom of the sidebar: optional account sync, then one quiet line for where the code lives and who made it. */
function SidebarFooter() {
  return (
    <div className="flex flex-col gap-0.5">
      <AccountFooterEntry />
      {/* inline, not flex: the space before "by" is a real one, for copying and screen readers. "GitHub" and the
          smaller "by Jim Lin" share one baseline; the icon is centred and stays out of the baseline. */}
      <p className="flex h-(--nav-item-h) min-w-0 items-center px-2 text-muted-foreground">
        <span className="truncate">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-baseline gap-2 text-body transition-colors duration-(--duration-fast) hover:text-foreground"
          >
            <GitHubMark className="size-4 shrink-0 self-center" />
            GitHub
          </a>{" "}
          <span className="text-caption text-faint-foreground">
            by{" "}
            <a href={AUTHOR.url} target="_blank" rel="noreferrer" className="underline decoration-input underline-offset-4 transition-colors duration-(--duration-fast) hover:text-foreground hover:decoration-foreground">
              {AUTHOR.name}
            </a>
          </span>
        </span>
      </p>
    </div>
  )
}

function SearchPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate()
  const locale = useLocale()
  const to = useLocalePath()
  const t = useSiteText()
  const pages = usePages()
  return (
    <CommandPalette open={open} onOpenChange={onOpenChange} placeholder={t.search.placeholder} label={t.search.label}>
      <CommandGroup heading={t.search.lessons}>
        {LESSONS.map(({ key, lesson, chapter }) => {
          const words = lessonText(key, lesson, locale)
          const chapterTitle = chapterText(chapter, locale).title
          // both languages' words match, so a Chinese reader typing "ohm" or an English one typing 欧姆 still lands
          const keywords = [...new Set([...(lesson.keywords ?? []), ...(words.keywords ?? []), lesson.title, chapterTitle, words.summary])]
          return (
            <CommandItem key={key} value={`${words.title} ${key}`} icon={<chapter.icon />} hint={chapterTitle} keywords={keywords} onSelect={() => navigate(to(lessonPath(key)))}>
              {words.title}
            </CommandItem>
          )
        })}
      </CommandGroup>
      <CommandGroup heading={t.search.pages}>
        {pages.map((p) => (
          <CommandItem key={p.path} value={`page ${p.label}`} icon={<p.icon />} keywords={p.keywords} onSelect={() => navigate(to(p.path))}>
            {p.label}
          </CommandItem>
        ))}
      </CommandGroup>
      <CommandGroup heading={t.search.tools}>
        {TOOLS.map((tool) => {
          const words = toolText(tool, locale)
          return (
            <CommandItem key={tool.id} value={`tool ${words.title}`} icon={<tool.icon />} keywords={words.keywords} onSelect={() => navigate(to(toolPath(tool.id)))}>
              {words.title}
            </CommandItem>
          )
        })}
      </CommandGroup>
      <CommandGroup heading={t.search.terms}>
        {GLOSSARY.map((g) => {
          const words = glossaryText(g, locale)
          return (
            <CommandItem key={g.term} value={`term ${g.term} ${g.en ?? ""}`} icon={<BookA />} hint={words.alt} keywords={[g.term, ...(g.en ? [g.en] : [])]} onSelect={() => navigate(to(`/glossary?q=${encodeURIComponent(words.term)}`))}>
              {words.term}
            </CommandItem>
          )
        })}
      </CommandGroup>
    </CommandPalette>
  )
}

/**
 * The other language, as one quiet text button beside the appearance icon: the same page in English
 * or Chinese. Only once a second language is published (src/i18n/locale.ts PUBLISHED).
 */
function LanguageSwitch() {
  const { pathname, search, hash } = useLocation()
  const navigate = useNavigate()
  const locale = useLocale()
  const other: Locale = locale === "en" ? "zh" : "en"
  if (!PUBLISHED[other]) return null
  return (
    <button
      type="button"
      lang={LANG_TAG[other]}
      onClick={() => navigate(withLocale(stripLocale(pathname), other) + search + hash)}
      className="h-(--control-sm) shrink-0 rounded-md px-1.5 text-small text-muted-foreground transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground"
    >
      {other === "en" ? "EN" : "中文"}
      <span className="sr-only"> {LOCALE_NAME[other]}</span>
    </button>
  )
}

const LANGUAGE_HINT_KEY = "ohmwork:language-hint"

/**
 * A reader whose browser prefers the other language hears once that it exists: one quiet toast with a
 * switch, in that language. Never redirects, never repeats (remembered on this device).
 */
function useLanguageHint(locale: Locale) {
  const navigate = useNavigate()
  React.useEffect(() => {
    const other: Locale = locale === "en" ? "zh" : "en"
    if (!PUBLISHED[other] || typeof navigator === "undefined") return
    const langs = (navigator.languages?.length ? navigator.languages : [navigator.language]).map((l) => l.toLowerCase())
    const first = langs[0] ?? ""
    const wantsOther = other === "en" ? first.startsWith("en") && !langs.some((l) => l.startsWith("zh")) : first.startsWith("zh")
    if (!wantsOther) return
    try {
      if (localStorage.getItem(LANGUAGE_HINT_KEY)) return
      localStorage.setItem(LANGUAGE_HINT_KEY, "1")
    } catch {
      return
    }
    const words = SITE_TEXT[other].nav
    notify.info(words.alsoIn, { action: { label: words.switchTo, onClick: () => navigate(withLocale(stripLocale(window.location.pathname), other) + window.location.search) } })
  }, [locale, navigate])
}

/** The frame around every page: course navigation on the left, the page on the right, ⌘K search. */
export function Shell() {
  const { pathname } = useLocation()
  const locale = localeOf(pathname)
  // the kit's own words (close, cancel, retry…) follow the page; set before anything below renders
  configureStrings(locale === "en" ? kitEn : kitZh)
  React.useEffect(() => {
    document.documentElement.lang = LANG_TAG[locale]
  }, [locale])
  useLanguageHint(locale)
  const [open, setOpen] = useCommandPalette()
  const content = React.useRef<HTMLDivElement>(null)
  // the main area scrolls on its own, so a new page has to be sent back to the top by hand
  React.useEffect(() => {
    content.current?.parentElement?.scrollTo(0, 0)
  }, [pathname])
  // the tab, history and bookmarks name the page you are on (same titles the build writes into each page's HTML)
  React.useEffect(() => {
    document.title = pageMeta(pathname)?.title ?? notFoundTitle(locale)
  }, [pathname, locale])
  // the browser chrome matches the page, also when the sidebar toggle overrides the OS
  const { resolved } = useAppearance()
  React.useEffect(() => {
    const bg = getComputedStyle(document.documentElement).getPropertyValue("--background").trim()
    if (bg) document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => (m.content = bg))
  }, [resolved])
  // optional sign-in: restore the session, or finish a sign-in returning from the account center
  React.useEffect(() => {
    void initAuth()
  }, [])
  return (
    <LocaleContext.Provider value={locale}>
      <AppShell
        brand={<Brand />}
        actions={
          <>
            <LanguageSwitch />
            <AppearanceToggle />
          </>
        }
        sidebar={<SideNav onSearch={() => setOpen(true)} />}
        footer={<SidebarFooter />}
      >
        {/* full height, so a page that fills the window (Page fill) can size itself to it */}
        <div ref={content} className="h-full">
          <Outlet />
        </div>
      </AppShell>
      <SearchPalette open={open} onOpenChange={setOpen} />
      <AccountDialog />
    </LocaleContext.Provider>
  )
}
