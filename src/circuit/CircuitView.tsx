import * as React from "react"
import { Link } from "react-router"
import { ChevronLeft, ChevronRight, CircleAlert, Maximize, Minus, Pause, Play, Plus, X } from "lucide-react"
import { useCourse } from "jim-learn/kit"
import { Button, IconButton } from "jim-learn/kit/ui"
import { useInView, usePlayback, LabContext } from "jim-learn/kit/lab"
import { lessonPath } from "@/curriculum/curriculum"
import { useCopy, useLocale, useLocalePath } from "@/i18n/react"
import { cn } from "@/lib/utils"
import { CircuitSvg, type Lit, type Marks } from "./CircuitSvg"
import type { Changes } from "./diff"
import { showValue } from "./label"
import { layoutCircuit, type Sheet } from "./layout"
import type { Circuit } from "./parse"
import type { Box } from "./route"
import { traceFlow } from "./trace"
import { usePanZoom } from "./usePanZoom"
import { KIND_NAMES, problemText, WORDS } from "./words"

/*
 * A circuit to look at. CircuitView fills its box: pan, zoom, point at a wire to see every pin it joins, press a part
 * to ask about it, walk through the steps with the current drawn in. CircuitCard is the small still version inside
 * an answer: the drawing and its steps, nothing that would fight the panel for the wheel.
 */

type Spot = { part: string } | { net: string }

/** The step on show, what it lights, and the current it draws. Step −1 is the whole drawing. */
function useSteps(circuit: Circuit, sheet: Sheet) {
  const [at, setAt] = React.useState(-1)
  React.useEffect(() => setAt(-1), [circuit])
  const index = Math.min(at, circuit.steps.length - 1)
  const step = index >= 0 ? circuit.steps[index] : null
  const flows = React.useMemo(() => step?.flows.map((f) => traceFlow(sheet, f)).filter((f) => f.length > 0) ?? [], [step, sheet])
  const lit = React.useMemo((): Lit | null => {
    if (!step) return null
    const parts = new Set([...step.parts, ...step.flows.flatMap((f) => f.hops.map((h) => h.part))])
    const nets = new Set([...step.nets, ...step.flows.flatMap((f) => f.nets)])
    // a wire between two lit parts is lit too
    for (const net of circuit.nets.values()) if (net.kind === "signal" && new Set(net.pins.filter((p) => parts.has(p.part)).map((p) => p.part)).size > 1) nets.add(net.name)
    if (!step.parts.length) for (const net of step.nets) circuit.nets.get(net)?.pins.forEach((p) => parts.add(p.part))
    return parts.size || nets.size ? { parts, nets } : null
  }, [step, circuit])
  return { index, step, setAt, flows, lit, total: circuit.steps.length }
}

/** Box around what is lit, to bring it into view on a big sheet. */
function boxOf(sheet: Sheet, lit: Lit): Box | null {
  const boxes = sheet.blocks.flatMap((b) => b.drawing.parts.filter((p) => lit.parts.has(p.part.id)).map((p) => p.box))
  if (!boxes.length) return null
  const [x, y] = [Math.min(...boxes.map((b) => b[0])), Math.min(...boxes.map((b) => b[1]))]
  return [x - 40, y - 30, Math.max(...boxes.map((b) => b[0] + b[2])) - x + 130, Math.max(...boxes.map((b) => b[1] + b[3])) - y + 60]
}

const drawingProps = { fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" } as const

function useSheet(circuit: Circuit, aspect?: number) {
  return React.useMemo(() => layoutCircuit(circuit, aspect), [circuit, aspect])
}

const marksOf = (changes?: Changes | null): Marks | null => (changes ? { added: new Set(changes.added), changed: new Set(changes.changed) } : null)

export function CircuitView({ circuit, changes, ai, className }: { circuit: Circuit; changes?: Changes | null; /** Drawn by the model: say so, and offer to have mistakes fixed. */ ai?: boolean; className?: string }) {
  const t = useCopy(WORDS)
  const locale = useLocale()
  const [aspect, setAspect] = React.useState(1.9)
  const sheet = useSheet(circuit, aspect)
  const steps = useSteps(circuit, sheet)
  const playback = usePlayback()
  const [frame, inView] = useInView<HTMLDivElement>()
  const [over, setOver] = React.useState<Spot | null>(null)
  const [picked, setPicked] = React.useState<Spot | null>(null)
  const pan = usePanZoom(sheet.width, sheet.height)
  const marks = React.useMemo(() => marksOf(changes), [changes])

  // blocks are set out for the shape of the window: three shapes, so that dragging its edge doesn't reshuffle them
  const canvas = pan.svg
  React.useLayoutEffect(() => {
    const el = canvas.current
    if (!el || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(() => {
      const { width, height } = el.getBoundingClientRect()
      if (width && height) setAspect(width / height > 1.55 ? 1.9 : width / height > 0.95 ? 1.2 : 0.7)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [canvas])

  React.useEffect(() => {
    setPicked(null)
    setOver(null)
  }, [circuit])
  // on a sheet of several blocks, a step brings its parts into view
  const { focus, fit } = pan
  React.useEffect(() => {
    if (sheet.blocks.length < 2) return
    const box = steps.lit && boxOf(sheet, steps.lit)
    if (box) focus(box)
    else if (steps.index < 0) fit()
  }, [steps.index, steps.lit, sheet, focus, fit])

  const spotOf = (target: EventTarget | null): Spot | null => {
    const el = (target as Element | null)?.closest?.("[data-part],[data-net]")
    const part = el?.getAttribute("data-part")
    const net = el?.getAttribute("data-net")
    return part ? { part } : net && circuit.nets.has(net) ? { net } : null
  }
  const same = (a: Spot | null, b: Spot | null) => JSON.stringify(a) === JSON.stringify(b)
  const shown = over ?? picked
  const hot = shown && "net" in shown ? shown.net : null
  const ringed = shown && "part" in shown ? shown.part : null
  // a part on its own: it and its wires; otherwise what the step lights
  const lit = React.useMemo((): Lit | null => {
    if (!ringed) return steps.lit
    const part = circuit.parts.get(ringed)
    if (!part) return steps.lit
    const nets = new Set(part.pins.flatMap((p) => (p.net !== null && circuit.nets.get(p.net)?.kind === "signal" ? [p.net] : [])))
    return { parts: new Set([ringed, ...[...nets].flatMap((n) => circuit.nets.get(n)!.pins.map((p) => p.part))]), nets }
  }, [ringed, circuit, steps.lit])

  const partLabel = React.useCallback(
    (id: string) => {
      const p = circuit.parts.get(id)!
      return [p.id, p.note, showValue(p), KIND_NAMES[locale][p.kind]].filter(Boolean).join(" ")
    },
    [circuit, locale],
  )
  const netLabel = React.useCallback((net: string) => `${net}, ${t.pins(circuit.nets.get(net)?.pins.length ?? 0)}`, [circuit, t])

  return (
    <LabContext.Provider value={{ inView }}>
      <div ref={frame} className={cn("flex min-h-0 flex-col", className)}>
        <div className="relative min-h-0 flex-1 overflow-hidden bg-sunken">
          <svg
            ref={pan.svg}
            {...drawingProps}
            className="absolute inset-0 size-full cursor-grab touch-none text-foreground outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:cursor-grabbing"
            role="group"
            aria-label={t.canvas(circuit.title)}
            tabIndex={0}
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse" || e.buttons) return
              const spot = spotOf(e.target)
              if (!same(spot, over)) setOver(spot)
            }}
            onPointerLeave={() => setOver(null)}
            onClick={(e) => {
              if (pan.dragged.current) return
              const spot = spotOf(e.target)
              setPicked((now) => (same(spot, now) ? null : spot))
              if (!spot) return
              setOver(null)
            }}
            onDoubleClick={(e) => {
              if (spotOf(e.target)) return
              const block = (e.target as Element).closest("[data-block]")?.getAttribute("data-block")
              const box = block != null && sheet.blocks[Number(block)]?.frame
              box ? pan.focus(box) : pan.fit()
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape" && picked) {
                e.stopPropagation()
                return setPicked(null)
              }
              const spot = spotOf(e.target)
              if (spot && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault()
                return setPicked((now) => (same(spot, now) ? null : spot))
              }
              pan.onKeyDown(e)
            }}
          >
            <rect width="100%" height="100%" fill="transparent" stroke="none" />
            <g ref={pan.group}>
              <CircuitSvg circuit={circuit} sheet={sheet} lit={lit} hot={hot} ringed={ringed} flows={hot || ringed ? undefined : steps.flows} playing={playback.playing} marks={marks} interactive partLabel={partLabel} netLabel={netLabel} />
            </g>
          </svg>
          <div className="absolute top-2 right-2 flex gap-1 rounded-lg border bg-background p-0.5">
            <IconButton label={t.zoomOut} size="icon-sm" onClick={() => pan.zoomAt(0.8, undefined, undefined, true)}>
              <Minus />
            </IconButton>
            <IconButton label={t.zoomIn} size="icon-sm" onClick={() => pan.zoomAt(1.25, undefined, undefined, true)}>
              <Plus />
            </IconButton>
            <IconButton label={t.fit} size="icon-sm" onClick={() => pan.fit()}>
              <Maximize />
            </IconButton>
          </div>
          {changes && <ChangeList changes={changes} onPick={(part) => setPicked({ part })} />}
          {shown && <Info circuit={circuit} spot={shown} pinned={!!picked && same(shown, picked)} onPick={setPicked} />}
        </div>
        <StepBar steps={steps} playing={playback.playing} onPlay={playback.toggle} className="border-t px-3 py-2" />
        <Notes circuit={circuit} ai={ai} className="border-t px-3 py-1.5" />
      </div>
    </LabContext.Provider>
  )
}

/** The small version in an answer. Steps work; everything else is behind `onEnlarge`. */
export function CircuitCard({ circuit, changes, onEnlarge, enlargeLabel }: { circuit: Circuit; changes?: Changes | null; onEnlarge: () => void; enlargeLabel: string }) {
  const sheet = useSheet(circuit, 1.1)
  const steps = useSteps(circuit, sheet)
  const playback = usePlayback()
  const [frame, inView] = useInView<HTMLDivElement>()
  const marks = React.useMemo(() => marksOf(changes), [changes])
  const t = useCopy(WORDS)
  return (
    <LabContext.Provider value={{ inView }}>
      <div ref={frame} className="my-3 overflow-hidden rounded-lg border">
        <div className="flex min-h-9 items-center gap-2 border-b py-1 pr-1 pl-3">
          <p className="min-w-0 flex-1 truncate text-small font-medium">{circuit.title}</p>
          <IconButton label={enlargeLabel} size="icon-sm" onClick={onEnlarge}>
            <Maximize />
          </IconButton>
        </div>
        <button type="button" aria-label={`${enlargeLabel}: ${circuit.title}`} onClick={onEnlarge} className="block w-full cursor-zoom-in bg-sunken p-1 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
          <svg viewBox={`0 0 ${sheet.width} ${sheet.height}`} {...drawingProps} className="mx-auto block max-h-80 max-w-full" style={{ width: Math.min(sheet.width * 1.15, 640), aspectRatio: `${sheet.width} / ${sheet.height}` }}>
            <CircuitSvg circuit={circuit} sheet={sheet} lit={steps.lit} flows={steps.flows} playing={playback.playing} marks={marks} />
          </svg>
        </button>
        <StepBar steps={steps} playing={playback.playing} onPlay={playback.toggle} className="border-t px-3 py-2" />
        <Notes circuit={circuit} ai className="border-t px-3 py-1.5" />
      </div>
      <span className="sr-only">{t.canvas(circuit.title)}</span>
    </LabContext.Provider>
  )
}

function StepBar({ steps, playing, onPlay, className }: { steps: ReturnType<typeof useSteps>; playing: boolean; onPlay: () => void; className?: string }) {
  const t = useCopy(WORDS)
  if (!steps.total) return null
  const { index, step, total, setAt } = steps
  return (
    <div className={cn("flex items-start gap-2", className)}>
      <div className="min-w-0 flex-1" aria-live="polite">
        <p className="text-small font-medium">{step ? t.step(index + 1, total, step.title) : t.whole}</p>
        {step && <p className="text-small text-muted-foreground">{step.text.charAt(0).toUpperCase() + step.text.slice(1)}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        {steps.flows.length > 0 && (
          <IconButton label={playing ? t.pause : t.play} size="icon-sm" onClick={onPlay}>
            {playing ? <Pause /> : <Play />}
          </IconButton>
        )}
        <IconButton label={t.prev} size="icon-sm" disabled={index < 0} onClick={() => setAt(index - 1)}>
          <ChevronLeft />
        </IconButton>
        <IconButton label={t.next} size="icon-sm" disabled={index >= total - 1} onClick={() => setAt(index + 1)}>
          <ChevronRight />
        </IconButton>
      </div>
    </div>
  )
}

/** What the program found wrong, and that a model drew it. Nothing to say for a built-in circuit. */
function Notes({ circuit, ai, className }: { circuit: Circuit; ai?: boolean; className?: string }) {
  const t = useCopy(WORDS)
  const locale = useLocale()
  const localPath = useLocalePath()
  const { tutor } = useCourse()
  // a flow or a focus that didn't work out costs the reader nothing: the step is still there
  const wrong = circuit.problems.filter((p) => p.code !== "flow" && p.code !== "focus")
  if (!ai && !wrong.length) return null
  const list = wrong.map((p) => `${p.line ? `${t.line(p.line)}: ` : ""}${problemText(p, locale)}`)
  return (
    <div className={cn("text-caption text-muted-foreground", className)}>
      {wrong.length > 0 && (
        <details className="mb-1">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 text-warning [&::-webkit-details-marker]:hidden">
            <CircleAlert className="size-3.5 shrink-0" />
            {t.problems(wrong.length)}
          </summary>
          <ul className="mt-1 list-disc pl-5">
            {list.slice(0, 8).map((text, i) => (
              <li key={i}>{text}</li>
            ))}
          </ul>
          {ai && tutor && (
            <Button size="sm" className="mt-1.5" onClick={() => tutor.ask(t.askFix(list.slice(0, 12).map((l) => `- ${l}`).join("\n")), [], { think: true })}>
              {t.fix}
            </Button>
          )}
        </details>
      )}
      {ai && (
        <p>
          {t.ai}{" "}
          <Link to={localPath(lessonPath("design/review-ai-circuit"))} className="underline decoration-border underline-offset-4 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            {t.check}
          </Link>
        </p>
      )}
    </div>
  )
}

function ChangeList({ changes, onPick }: { changes: Changes; onPick: (part: string) => void }) {
  const t = useCopy(WORDS)
  const rows = (["added", "changed", "removed"] as const).filter((k) => changes[k].length)
  return (
    <div className="absolute top-2 left-2 flex max-w-[60%] flex-wrap gap-x-3 gap-y-1 rounded-lg border bg-background px-2.5 py-1.5 text-caption">
      {rows.map((k) => (
        <span key={k} className="text-muted-foreground">
          {t.changes[k]}{" "}
          {changes[k].slice(0, 6).map((id) =>
            k === "removed" ? (
              <span key={id} className="mr-1 line-through">
                {id}
              </span>
            ) : (
              <button key={id} type="button" className="mr-1 rounded-sm font-medium text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring" onClick={() => onPick(id)}>
                {id}
              </button>
            ),
          )}
          {changes[k].length > 6 && "…"}
        </span>
      ))}
    </div>
  )
}

const MANY = 6
/** A question about one part isn't worth a half-minute wait. */
const QUICK = { think: false }

/** The card for what the pointer is on, or what was pressed. Pressed, it stays and offers questions. */
function Info({ circuit, spot, pinned, onPick }: { circuit: Circuit; spot: Spot; pinned: boolean; onPick: (spot: Spot | null) => void }) {
  const t = useCopy(WORDS)
  const locale = useLocale()
  const { tutor } = useCourse()
  const part = "part" in spot ? circuit.parts.get(spot.part) : undefined
  const net = "net" in spot ? circuit.nets.get(spot.net) : undefined
  if (!part && !net) return null
  const chip = "rounded-sm bg-muted px-1.5 py-0.5 text-caption tabular text-foreground outline-none enabled:hover:bg-pressed focus-visible:ring-2 focus-visible:ring-ring"
  const name = part ? [part.id, part.note, showValue(part)].filter(Boolean).join(" ") : net!.shown ? net!.name : t.wire
  // a net named n1 means nothing to the reader: say it by two of its pins
  const spoken = net && !net.shown ? net.pins.slice(0, 2).map((p) => `${p.part}.${p.pin}`).join(locale === "en" ? " – " : " 到 ") : name
  return (
    <div className={cn("absolute bottom-2 left-2 max-w-[min(22rem,calc(100%-1rem))] rounded-lg border bg-background px-3 py-2", !pinned && "pointer-events-none")} data-circuit-info>
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 text-small font-medium">
          {name}
          <span className="ml-2 font-normal text-muted-foreground">{part ? (part.kind === "chip" ? "" : KIND_NAMES[locale][part.kind]) : `${net!.kind === "ground" ? `${t.ground} · ` : net!.kind === "power" ? `${t.supply} · ` : ""}${t.pins(net!.pins.length)}`}</span>
        </p>
        {pinned && (
          <IconButton label={t.close} size="icon-sm" className="-my-1 -mr-1.5" onClick={() => onPick(null)}>
            <X />
          </IconButton>
        )}
      </div>
      <div className="mt-1 flex flex-wrap gap-1">
        {part
          ? part.pins.slice(0, 12).map((p) => (
              <button key={p.name} type="button" className={chip} disabled={!pinned || p.net === null} onClick={() => p.net !== null && onPick({ net: p.net })}>
                {part.pins.length > 2 || !/^[12]$/.test(p.name) ? `${p.name} → ` : ""}
                {p.net === null ? t.open : circuit.nets.get(p.net)?.shown ? p.net : mates(circuit, part.id, p.net)}
              </button>
            ))
          : net!.pins.slice(0, MANY).map((p) => (
              <button key={`${p.part}.${p.pin}`} type="button" className={chip} disabled={!pinned} onClick={() => onPick({ part: p.part })}>
                {p.part}.{p.pin}
              </button>
            ))}
        {net && net.pins.length > MANY && <span className="self-center text-caption text-muted-foreground">{t.more(net.pins.length)}</span>}
      </div>
      {pinned && tutor && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {part ? (
            <>
              <Button size="sm" onClick={() => tutor.ask(t.askWhat(circuit.title, spoken), [], QUICK)}>
                {t.what}
              </Button>
              <Button size="sm" onClick={() => tutor.ask(t.askWithout(circuit.title, spoken), [], QUICK)}>
                {t.without}
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => tutor.ask(t.askNet(circuit.title, spoken), [], QUICK)}>
              {t.whatNet}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

/** An unnamed net, said by what else is on it: "Q1.b R2.1". */
function mates(circuit: Circuit, part: string, net: string) {
  const rest = circuit.nets.get(net)?.pins.filter((p) => p.part !== part) ?? []
  return rest.length ? rest.slice(0, 2).map((p) => `${p.part}.${p.pin}`).join(" ") + (rest.length > 2 ? "…" : "") : net
}
