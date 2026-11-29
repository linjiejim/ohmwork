import { Link, useNavigate, useParams } from "react-router-dom"
import { Check, ChevronRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Page, PageHeader } from "@/components/ui/page"
import { StateView } from "@/components/ui/state"
import { chapterText, findChapter, lessonPath, lessonText, levelText, stageText } from "@/curriculum/curriculum"
import { useLocale, useLocalePath, useSiteText } from "@/i18n/react"
import { preloadLesson } from "./lesson-modules"
import { useProgress } from "@/curriculum/progress"
import { LEVEL_TONE } from "@/site/LessonPage"

/** One chapter: its lessons in order, each with what it teaches. The page to skim when reviewing. */
export function ChapterPage() {
  const { chapterId } = useParams()
  const navigate = useNavigate()
  const progress = useProgress()
  const locale = useLocale()
  const to = useLocalePath()
  const t = useSiteText()
  const found = findChapter(chapterId)
  if (!found) {
    return (
      <Page width="narrow">
        <StateView kind="empty" title={t.chapter.missing} action={<Button onClick={() => navigate(to("/"))}>{t.notFound.backHome}</Button>} />
      </Page>
    )
  }
  const { chapter, stage } = found
  const done = progress.chapterCount(chapter)
  return (
    <Page width="narrow">
      <div className="mb-1 text-small text-muted-foreground">{stageText(stage, locale).title}</div>
      <PageHeader
        title={chapterText(chapter, locale).title}
        info={chapterText(chapter, locale).summary}
        actions={<span className="tabular text-small text-muted-foreground">{t.chapter.progress(done, chapter.lessons.length)}</span>}
      />
      <ol className="overflow-hidden rounded-lg border">
        {chapter.lessons.map((lesson, i) => {
          const key = `${chapter.id}/${lesson.slug}`
          const isDone = progress.isDone(key)
          const words = lessonText(key, lesson, locale)
          return (
            <li key={key} className="border-b last:border-b-0">
              <Link to={to(lessonPath(key))} onPointerEnter={() => preloadLesson(key, locale)} onFocus={() => preloadLesson(key, locale)} className="flex items-center gap-3 px-4 py-3 transition-colors duration-(--duration-fast) hover:bg-accent">
                <span
                  className={
                    isDone
                      ? "grid size-6 shrink-0 place-items-center rounded-full bg-success-subtle text-success [&_svg]:size-3.5"
                      : "tabular grid size-6 shrink-0 place-items-center rounded-full bg-muted text-caption font-medium text-muted-foreground"
                  }
                >
                  {isDone ? <Check aria-label={t.lesson.done} /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-body font-medium">{words.title}</span>
                    <Badge tone={LEVEL_TONE[lesson.level]}>{levelText(lesson.level, locale)}</Badge>
                  </span>
                  <span className="mt-0.5 block text-small text-muted-foreground">{words.summary}</span>
                </span>
                <span className="tabular shrink-0 text-caption text-faint-foreground max-sm:hidden">{t.chapter.minutes(lesson.minutes)}</span>
                <ChevronRight className="size-4 shrink-0 text-faint-foreground" />
              </Link>
            </li>
          )
        })}
      </ol>
    </Page>
  )
}
