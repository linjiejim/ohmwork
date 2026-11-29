import * as React from "react"
import { Link } from "react-router-dom"
import { ArrowRight, BookA, Calculator, Shapes } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Page, Section } from "@/components/ui/page"
import { Progress } from "@/components/ui/progress"
import { LESSONS, STAGES, chapterPath, chapterText, lessonPath, lessonText, stageText } from "@/curriculum/curriculum"
import { useLocale, useLocalePath, useSiteText } from "@/i18n/react"
import { useProgress } from "@/curriculum/progress"
import { Skeleton } from "@/components/ui/skeleton"

// The demo widget brings the lab toolkit and KaTeX with it; keep them out of the first download.
const OhmsLawLab = React.lazy(() => import("@/widgets/basics/OhmsLawLab").then((m) => ({ default: m.OhmsLawLab })))

export function HomePage() {
  const progress = useProgress()
  const locale = useLocale()
  const to = useLocalePath()
  const t = useSiteText()
  const shortcuts = [
    { to: "/tools", icon: Calculator, title: t.nav.tools, text: t.home.toolsText },
    { to: "/symbols", icon: Shapes, title: t.nav.symbols, text: t.home.symbolsText },
    { to: "/glossary", icon: BookA, title: t.nav.glossary, text: t.home.glossaryText },
  ]
  const next = progress.next
  const minutes = LESSONS.reduce((sum, l) => sum + l.lesson.minutes, 0)
  return (
    <Page width="wide">
      <div className="grid items-start gap-x-12 gap-y-8 pb-4 pt-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:pt-10">
        <div>
          <h1 className="text-display font-semibold sm:text-hero">{t.home.title}</h1>
          <p className="mt-4 max-w-md text-reading text-muted-foreground">{t.home.lead(LESSONS.length)}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button asChild variant="primary" size="lg">
              <Link to={to(lessonPath(next.key))}>
                {progress.started ? t.home.resume(lessonText(next.key, next.lesson, locale).title) : t.home.start}
                <ArrowRight />
              </Link>
            </Button>
          </div>
          {progress.started ? (
            <div className="mt-8 max-w-sm">
              <div className="mb-1.5 flex justify-between text-small text-muted-foreground">
                <span id="home-progress">{t.home.progress}</span>
                <span className="tabular">{t.home.progressCount(progress.count, progress.total)}</span>
              </div>
              <Progress value={progress.count} max={progress.total} aria-labelledby="home-progress" />
            </div>
          ) : (
            <dl className="mt-8 flex gap-8 text-small text-muted-foreground">
              {t.home.stats(STAGES.length, LESSONS.length, Math.round(minutes / 60)).map(([n, label]) => (
                <div key={label}>
                  <dt className="tabular text-title-lg font-semibold text-foreground">{n}</dt>
                  <dd>{label}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <React.Suspense fallback={<Skeleton className="h-[380px] w-full rounded-lg" />}>
          <OhmsLawLab compact />
        </React.Suspense>
      </div>

      {STAGES.map((stage) => (
        <Section key={stage.id} title={stageText(stage, locale).title}>
          <p className="-mt-2 mb-3 max-w-2xl text-body text-muted-foreground">{stageText(stage, locale).summary}</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {stage.chapters.map((chapter) => {
              const done = progress.chapterCount(chapter)
              return (
                <Link
                  key={chapter.id}
                  to={to(chapterPath(chapter.id))}
                  className="flex flex-col rounded-lg border p-4 transition-colors duration-(--duration-fast) hover:border-input hover:bg-accent"
                >
                  <div className="flex items-center gap-2">
                    <chapter.icon className="size-5 text-muted-foreground" />
                    <h3 className="flex-1 text-heading font-semibold">{chapterText(chapter, locale).title}</h3>
                    <span className="tabular text-caption text-faint-foreground">
                      {done}/{chapter.lessons.length}
                    </span>
                  </div>
                  <p className="mt-1.5 text-small text-muted-foreground">{chapterText(chapter, locale).summary}</p>
                  <ul className="mt-3 flex flex-col gap-0.5 text-small text-muted-foreground">
                    {chapter.lessons.map((lesson) => (
                      <li key={lesson.slug} className="flex items-center gap-2">
                        <span aria-hidden className={progress.isDone(`${chapter.id}/${lesson.slug}`) ? "size-1.5 rounded-full bg-success" : "size-1.5 rounded-full bg-input"} />
                        <span className="truncate">{lessonText(`${chapter.id}/${lesson.slug}`, lesson, locale).title}</span>
                      </li>
                    ))}
                  </ul>
                </Link>
              )
            })}
          </div>
        </Section>
      ))}

      <Section title={t.home.reference}>
        <div className="grid gap-3 sm:grid-cols-3">
          {shortcuts.map((s) => (
            <Link key={s.to} to={to(s.to)} className="rounded-lg border p-4 transition-colors duration-(--duration-fast) hover:border-input hover:bg-accent">
              <div className="flex items-center gap-2">
                <s.icon className="size-5 text-muted-foreground" />
                <h3 className="text-heading font-semibold">{s.title}</h3>
              </div>
              <p className="mt-1.5 text-small text-muted-foreground">{s.text}</p>
            </Link>
          ))}
        </div>
      </Section>
    </Page>
  )
}
