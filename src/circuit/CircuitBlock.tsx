import * as React from "react"
import { useLocation } from "react-router"
import { useCourse } from "jim-learn/kit"
import { Dialog, DialogContent, DialogHeader, Skeleton } from "jim-learn/kit/ui"
import { stripLocale } from "@/i18n/locale"
import { useCopy } from "@/i18n/react"
import { justArrived } from "./arriving"
import { bench, circuitOf, useBench } from "./bench"
import { CircuitCard, CircuitView } from "./CircuitView"
import { isBroken } from "./parse"
import { WORDS } from "./words"

/** Where 电路台 lives. */
export const BENCH_PATH = "/circuits"

/**
 * A ```circuit block in the tutor's answer (src/course.ts → tutor.blocks): a small drawing with its steps. On 电路台
 * a new one also takes the page beside it; anywhere else it opens large over the page.
 */
export default function CircuitBlock({ code, done }: { code: string; done: boolean }) {
  const t = useCopy(WORDS)
  const { pathname } = useLocation()
  const { tutor } = useCourse()
  const root = React.useRef<HTMLDivElement>(null)
  const [large, setLarge] = React.useState(false)
  const onBench = stripLocale(pathname) === BENCH_PATH
  useBench()
  const circuit = done ? circuitOf(code) : null
  const usable = circuit !== null && !isBroken(circuit)
  React.useEffect(() => {
    if (usable && justArrived()) bench.arrive(code)
  }, [usable, code])

  if (!circuit)
    return (
      <div className="my-3 rounded-lg border px-4 py-3" aria-busy="true">
        <p className="text-small text-muted-foreground">{t.drawing}</p>
        <Skeleton className="mt-2 h-32 w-full" />
      </div>
    )
  if (!usable)
    return (
      <div className="my-3">
        <p className="mb-1 text-caption text-muted-foreground">{t.unreadable}</p>
        <pre className="overflow-x-auto rounded-lg border bg-sunken p-3 text-caption">{code}</pre>
      </div>
    )
  const open = () => {
    if (!onBench) return setLarge(true)
    bench.show(code)
    // a panel that covers the page (a narrow window, a phone) gets out of the way
    if (!root.current?.closest("[data-tutor-dock]")) tutor?.close()
  }
  const changes = bench.changesOf(code)
  return (
    <div ref={root}>
      <CircuitCard circuit={circuit} changes={changes} onEnlarge={open} enlargeLabel={onBench ? t.openBench : t.enlarge} />
      <Dialog open={large} onOpenChange={setLarge}>
        <DialogContent className="h-[85dvh] overflow-hidden sm:max-w-[min(75rem,calc(100vw-2rem))]" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader title={circuit.title} />
          {large && <CircuitView circuit={circuit} changes={changes} ai className="flex-1 border-t" />}
        </DialogContent>
      </Dialog>
    </div>
  )
}
