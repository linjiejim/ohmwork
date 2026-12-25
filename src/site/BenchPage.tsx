import * as React from "react"
import { Link, useSearchParams } from "react-router"
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, MessageCircle } from "lucide-react"
import { useCourse } from "jim-learn/kit"
import { Button, IconButton, Page, PageHeader, Popover, PopoverContent, PopoverTrigger } from "jim-learn/kit/ui"
import { bench, circuitOf, useBench } from "@/circuit/bench"
import { CircuitView } from "@/circuit/CircuitView"
import { libraryCircuits, type CircuitGroup } from "@/circuit/library"
import { LESSONS, lessonPath, lessonText } from "@/curriculum/curriculum"
import { useCopy, useLocale, useLocalePath } from "@/i18n/react"

/*
 * 电路台: a schematic on the left, the tutor beside it. The tutor's drawings take the page as they arrive (its
 * ```circuit blocks, src/circuit/CircuitBlock.tsx); before that, and for a reader without a key, there are the
 * built-in circuits. The description is on the page as text, folded away: that is how the tutor knows which circuit
 * the reader has open (jim-learn's tutor reads the page's text).
 */

const COPY = {
  zh: {
    title: "电路台",
    info: "和助教说你想要什么电路，或者想改哪里，它画在这里。点元件或连线，看它连着谁；按步骤，看电流怎么走。",
    pick: "常用电路",
    ask: "让助教画",
    older: "上一张",
    newer: "下一张",
    lesson: "讲它的课",
    code: "代码",
    drawn: "助教画的",
    groups: { start: "入门", drive: "驱动负载", analog: "模拟", power: "电源", mcu: "单片机" } satisfies Record<CircuitGroup, string>,
  },
  en: {
    title: "Circuits",
    info: "Tell the tutor what circuit you want, or what to change, and it is drawn here. Press a part or a wire to see what it joins; take the steps to watch the current.",
    pick: "Common circuits",
    ask: "Ask the tutor",
    older: "Previous drawing",
    newer: "Next drawing",
    lesson: "The lesson",
    code: "Code",
    drawn: "From the tutor",
    groups: { start: "First steps", drive: "Driving loads", analog: "Analog", power: "Power", mcu: "Microcontrollers" } satisfies Record<CircuitGroup, string>,
  },
}

const FIRST = "relay"

export function BenchPage() {
  const t = useCopy(COPY)
  const locale = useLocale()
  const localPath = useLocalePath()
  const { tutor } = useCourse()
  const [params, setParams] = useSearchParams()
  const { drawn, shown } = useBench()
  const [picking, setPicking] = React.useState(false)
  const library = React.useMemo(() => libraryCircuits(locale), [locale])

  const id = params.get("c")
  const builtIn = library.find((c) => c.id === id) ?? library.find((c) => c.id === FIRST)!
  const mine = shown === null ? undefined : drawn[shown]
  const source = mine?.source ?? builtIn.source
  const circuit = circuitOf(source)
  const lesson = mine ? undefined : LESSONS.find((l) => l.key === builtIn.lesson)

  const open = (next: string) => {
    bench.go(null)
    setParams({ c: next }, { replace: true, preventScrollReset: true })
    setPicking(false)
  }
  const groups = Object.keys(t.groups) as CircuitGroup[]

  return (
    <Page width="full" fill className="pb-4 max-sm:pb-3">
      <PageHeader
        title={t.title}
        info={t.info}
        className="mb-3"
        actions={
          <>
            <Popover open={picking} onOpenChange={setPicking}>
              <PopoverTrigger asChild>
                <Button>
                  {t.pick}
                  <ChevronDown />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="max-h-[70dvh] w-72 overflow-y-auto p-1.5">
                {groups.map((g) => (
                  <div key={g} role="group" aria-label={t.groups[g]} className="mb-1 last:mb-0">
                    <p className="px-2 py-1 text-caption text-muted-foreground">{t.groups[g]}</p>
                    {library
                      .filter((c) => c.group === g)
                      .map((c) => (
                        <button key={c.id} type="button" aria-current={(!mine && c.id === builtIn.id) || undefined} onClick={() => open(c.id)} className="block w-full rounded-md px-2 py-1.5 text-left text-body outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-ring aria-[current]:bg-pressed">
                          {c.title}
                        </button>
                      ))}
                  </div>
                ))}
              </PopoverContent>
            </Popover>
            {tutor && (
              <Button variant="primary" onClick={() => tutor.open()}>
                <MessageCircle />
                {t.ask}
              </Button>
            )}
          </>
        }
      />
      <section aria-label={circuit.title} className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border">
        <div className="flex min-h-10 items-center gap-2 border-b py-1 pr-1.5 pl-3">
          <h2 className="min-w-0 truncate text-body font-medium">{circuit.title}</h2>
          {mine && <span className="shrink-0 text-caption text-muted-foreground">{t.drawn}</span>}
          <span className="flex-1" />
          {lesson && (
            <Link to={localPath(lessonPath(lesson.key))} className="flex shrink-0 items-center gap-1 rounded-sm text-small text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring" title={lessonText(lesson.key, lesson.lesson, locale).title}>
              {t.lesson}
              <ArrowRight className="size-3.5" />
            </Link>
          )}
          {drawn.length > 0 && (
            <>
              <IconButton label={t.older} size="icon-sm" disabled={shown === 0} onClick={() => bench.go(shown === null ? drawn.length - 1 : shown - 1)}>
                <ChevronLeft />
              </IconButton>
              <IconButton label={t.newer} size="icon-sm" disabled={shown === null || shown >= drawn.length - 1} onClick={() => bench.go(shown! + 1)}>
                <ChevronRight />
              </IconButton>
            </>
          )}
        </div>
        <CircuitView key={mine ? "tutor" : builtIn.id} circuit={circuit} changes={mine?.changes} ai={!!mine} className="flex-1" />
        <details className="shrink-0 border-t">
          <summary className="cursor-pointer px-3 py-1.5 text-caption text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">{t.code}</summary>
          <pre className="max-h-48 overflow-auto border-t bg-sunken px-3 py-2 text-caption whitespace-pre">{source}</pre>
        </details>
      </section>
    </Page>
  )
}
