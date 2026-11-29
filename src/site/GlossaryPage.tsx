import * as React from "react"
import { Link, useSearchParams } from "react-router-dom"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Page, PageHeader } from "@/components/ui/page"
import { StateView } from "@/components/ui/state"
import { LESSONS, lessonPath, lessonText } from "@/curriculum/curriculum"
import { useCopy, useLocale, useLocalePath } from "@/i18n/react"
import { cn } from "@/lib/utils"
import { GLOSSARY, glossaryText } from "@/site/glossary-data"

const COPY = {
  zh: {
    title: "术语表",
    info: "课程里出现的名词和缩写，每个一两句话。点课程名可以跳到讲它的那一课。",
    placeholder: "例如：阻抗、PWM、pull-up",
    search: "搜索术语",
    noMatch: "没有符合的术语",
  },
  en: {
    title: "Glossary",
    info: "The terms and abbreviations used in the course, a sentence or two each. Click a lesson name to go to the lesson that teaches it.",
    placeholder: "For example: impedance, PWM, pull-up",
    search: "Search terms",
    noMatch: "No matching terms",
  },
}

const lessonByKey = new Map(LESSONS.map((l) => [l.key, l]))

/** Every term the course uses, each in a sentence or two, with the lesson that teaches it. */
export function GlossaryPage() {
  const t = useCopy(COPY)
  const locale = useLocale()
  const to = useLocalePath()
  const [params, setParams] = useSearchParams()
  const query = params.get("q") ?? ""
  const setQuery = (q: string) => setParams(q ? { q } : {}, { replace: true })
  // names match in both languages (so ?q= takes a Chinese or an English term on either page), the definition in the one shown;
  // an exact name comes first, then other name matches, then definitions
  const shown = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    const all = GLOSSARY.map((entry) => ({ entry, words: glossaryText(entry, locale) }))
    if (!q) return all
    const rank = ({ entry, words }: (typeof all)[number]) => {
      const names = [entry.term, entry.en ?? ""].map((n) => n.toLowerCase())
      if (names.some((n) => n === q)) return 0
      if (names.some((n) => n.includes(q))) return 1
      return words.text.toLowerCase().includes(q) ? 2 : -1
    }
    return all
      .map((g) => ({ ...g, rank: rank(g) }))
      .filter((g) => g.rank >= 0)
      .sort((a, b) => a.rank - b.rank)
  }, [query, locale])
  return (
    <Page width="narrow">
      <PageHeader title={t.title} info={t.info} />
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-faint-foreground" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.placeholder} aria-label={t.search} className="pl-8" />
      </div>
      {shown.length === 0 ? (
        <StateView kind="no-match" title={t.noMatch} onClearFilters={() => setQuery("")} />
      ) : (
        <dl className="overflow-hidden rounded-lg border">
          {shown.map(({ entry, words }) => {
            const lesson = entry.lesson ? lessonByKey.get(entry.lesson) : undefined
            return (
              <div key={entry.term} className="border-b px-4 py-3 last:border-b-0">
                <dt className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-body font-semibold">{words.term}</span>
                  {words.alt && <span className="text-small text-faint-foreground">{words.alt}</span>}
                </dt>
                <dd className="mt-0.5 text-body text-muted-foreground">
                  {words.text}
                  {lesson && (
                    <>
                      {" "}
                      {/* a Chinese lesson name is short enough to keep on one line; an English one may need to wrap on a phone */}
                      <Link
                        to={to(lessonPath(lesson.key))}
                        className={cn("text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground", locale === "zh" && "whitespace-nowrap")}
                      >
                        {lessonText(lesson.key, lesson.lesson, locale).title}
                      </Link>
                    </>
                  )}
                </dd>
              </div>
            )
          })}
        </dl>
      )}
    </Page>
  )
}
