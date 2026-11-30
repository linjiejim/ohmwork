import * as React from "react"
import { Link } from "react-router-dom"
import { ArrowRight, ChevronLeft, ChevronRight, FileSearch } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Callout } from "@/components/ui/callout"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { LESSONS, chapterText, lessonPath, lessonText } from "@/curriculum/curriculum"
import { useCopy, useLocale, useLocalePath } from "@/i18n/react"
import { ControlField, Lab, LabControls, LabNote, LabStage, Label, Schematic, Solid, ViewToggle, trace, useRevealLit, type LabView, type LazySolid, type Pt } from "@/lab"
import type { BoardFocus, BoardSceneProps } from "./three/BoardScene"
import { Quiz } from "@/lab/Quiz"
import { cn } from "@/lib/utils"

/*
 * The pieces every board teardown is built from (拆板子, src/content/boards/):
 *
 *   <BoardMap>    the whole board as a block diagram; a block jumps to its section and ticks once read
 *   <MapConnector>, <MapArrow>   the rest of that diagram: connectors, and arrows that only turn at right angles
 *   <BlockWalk>   one block's simplified schematic, read step by step: each step lights its parts
 *   <Layer>       a piece of that drawing, lit when the current step names one of its tags
 *   <Predict>     a question to answer before reading the block (a <Quiz> that says so)
 *   <Concept>     a term in a note that opens a small card for the lesson that teaches it
 *   <SourceRef>   where to find the same block on the official schematic
 *
 * A block's section starts with <BlockWalk id="power">; BoardMap links to "#block-power".
 */

const COPY = {
  zh: {
    step: (n: number, total: number, name: string) => `第 ${n} / ${total} 步：${name}`,
    prev: "上一步",
    next: "下一步",
    seen: (n: number, total: number) => `已拆 ${n} / ${total} 块`,
    seenLabel: (name: string) => `${name}（已读完）`,
    predict: "先猜一猜",
    lesson: "去这一课",
    source: "对照原图",
    open: "打开官方原理图",
  },
  en: {
    step: (n: number, total: number, name: string) => `Step ${n} of ${total}: ${name}`,
    prev: "Back",
    next: "Next",
    seen: (n: number, total: number) => `${n} of ${total} blocks read`,
    seenLabel: (name: string) => `${name} (read)`,
    predict: "Predict first",
    lesson: "Go to the lesson",
    source: "Compare with the original",
    open: "Open the official schematic",
  },
}

// ── which blocks of a board the reader has walked through, kept on this device ──────────────────────

const SEEN_KEY = "ohmwork:boards-seen"
const listeners = new Set<() => void>()
let seenCache: Record<string, string[]> | null = null

function readSeen(): Record<string, string[]> {
  if (seenCache) return seenCache
  try {
    const parsed = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "{}")
    seenCache = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {}
  } catch {
    seenCache = {}
  }
  return seenCache!
}

function markSeen(board: string, block: string) {
  const all = readSeen()
  if (all[board]?.includes(block)) return
  seenCache = { ...all, [board]: [...(all[board] ?? []), block] }
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(seenCache))
  } catch {
    // storage blocked: the ticks last for this visit
  }
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

/** The blocks of `board` the reader has walked to the end. */
export function useSeenBlocks(board: string): string[] {
  const all = React.useSyncExternalStore(subscribe, readSeen, () => ({}) as Record<string, string[]>)
  return all[board] ?? []
}

const anchor = (block: string) => `block-${block}`

// ── the overview ──────────────────────────────────────────────────────────────────────────────────

export interface MapBlock {
  id: string
  name: string
  /** Second line, small: the main part ("U1 NCP1117"). */
  part?: string
  x: number
  y: number
  w: number
  h: number
}

/**
 * The whole board as a block diagram, in the board's own layout terms (power on the left, USB on the
 * right…). Each block is a button that scrolls to its section; blocks already walked get a tick.
 * `children` draws the arrows between blocks (SVG, same coordinates).
 */
export function BoardMap({
  board,
  title,
  hint,
  width,
  height,
  label,
  blocks,
  solid,
  children,
}: {
  board: string
  title: string
  hint?: React.ReactNode
  width: number
  height: number
  label: string
  blocks: MapBlock[]
  /** The board in 3D, offered by a 平面 / 立体 switch in the title bar. */
  solid?: BoardSolid
  children?: React.ReactNode
}) {
  const t = useCopy(COPY)
  const seen = useSeenBlocks(board)
  const [view, setView] = React.useState<LabView>("flat")
  const go = (id: string) => document.getElementById(anchor(id))?.scrollIntoView?.({ behavior: "smooth", block: "start" })
  const diagram = (
        <Schematic width={width} height={height} label={label}>
          {children}
          {blocks.map((b) => {
            const done = seen.includes(b.id)
            return (
              <g
                key={b.id}
                role="button"
                tabIndex={0}
                aria-label={done ? t.seenLabel(b.name) : b.name}
                onClick={() => go(b.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    go(b.id)
                  }
                }}
                className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-[var(--ring)] [&:hover>rect]:fill-[var(--accent)]"
              >
                <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={6} fill="var(--background)" stroke={done ? trace.good : undefined} strokeWidth={done ? 2 : undefined} />
                <text x={b.x + b.w / 2} y={b.y + b.h / 2 + (b.part ? -3 : 4.5)} textAnchor="middle" fontSize={13} fontWeight={600} stroke="none" fill="var(--foreground)">
                  {b.name}
                </text>
                {b.part && (
                  <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 13} textAnchor="middle" fontSize={12} stroke="none" fill="var(--muted-foreground)" className="tabular">
                    {b.part}
                  </text>
                )}
                {done && <path d={`M${b.x + b.w - 15} ${b.y + 10}l3 3l6 -6`} stroke={trace.good} strokeWidth={1.75} fill="none" />}
              </g>
            )
          })}
        </Schematic>
  )
  return (
    <Lab title={title} hint={hint} actions={solid && <ViewToggle value={view} onChange={setView} preload={solid.scene.preload} />}>
      <LabStage>
        {solid && view === "solid" ? (
          <Solid flat={diagram}>
            <BoardSolidView solid={solid} blocks={blocks} go={go} />
          </Solid>
        ) : (
          diagram
        )}
      </LabStage>
      <LabNote tone={seen.length === blocks.length ? "good" : "neutral"}>
        <span className="tabular">{t.seen(blocks.filter((b) => seen.includes(b.id)).length, blocks.length)}</span>
      </LabNote>
    </Lab>
  )
}

/**
 * What a board map needs to offer its board in 3D. The scene and the board data are a lazily loaded chunk
 * (three.js and all); everything here is small and ships with the lesson.
 */
export interface BoardSolid {
  scene: LazySolid<BoardSceneProps>
  /** For each block of the map (by id): which parts it is, which nets to light, where the current comes in. */
  focus: Record<string, BoardFocus>
  /** One or two sentences per block, in the reader's language: what to look at on the board. */
  about: Record<string, React.ReactNode>
  /** What a click on a part says: its name and what it does. Parts not listed show their reference and value. */
  parts: Record<string, { name: string; role: React.ReactNode }>
  /** Shown before a block or part is picked. */
  overview: React.ReactNode
  /** Accessible description of the 3D view. */
  label: string
}

const SOLID_COPY = {
  zh: {
    whole: "整块",
    blocks: "功能块",
    /** Between a name and what follows it. */
    colon: "：",
    read: "读这一节",
    clear: "取消选中",
  },
  en: {
    whole: "Whole board",
    blocks: "Blocks",
    colon: ": ",
    read: "Read this section",
    clear: "Clear selection",
  },
}

/** The 3D board under a board map: block buttons, the scene, and a line about the block or part picked. */
function BoardSolidView({ solid, blocks, go }: { solid: BoardSolid; blocks: MapBlock[]; go: (id: string) => void }) {
  const t = useCopy(SOLID_COPY)
  const [block, setBlock] = React.useState<string | null>(null)
  const [part, setPart] = React.useState<string | null>(null)
  const Scene = solid.scene
  const focus = block ? (solid.focus[block] ?? null) : null
  const picked = part ? solid.parts[part] : undefined
  const choose = (id: string | null) => {
    setBlock(id)
    setPart(null)
  }
  const name = (id: string) => blocks.find((b) => b.id === id)?.name ?? id
  return (
    <figure className="flex flex-col">
      <Scene focus={focus} selected={part} onPick={setPart} label={solid.label} />
      <div role="group" aria-label={t.blocks} className="mt-3 flex flex-wrap justify-center gap-2">
        <Button size="sm" aria-pressed={block === null} className={cn(block === null && "border-foreground")} onClick={() => choose(null)}>
          {t.whole}
        </Button>
        {blocks
          .filter((b) => solid.focus[b.id])
          .map((b) => (
            <Button key={b.id} size="sm" aria-pressed={block === b.id} className={cn(block === b.id && "border-foreground")} onClick={() => choose(b.id)}>
              {b.name}
            </Button>
          ))}
      </div>
      <figcaption aria-live="polite" className="mx-auto mt-3 min-h-10 max-w-[560px] text-small text-muted-foreground">
        {part ? (
          <span>
            <span className="font-medium text-foreground">
              {part}
              {picked ? ` · ${picked.name}` : ""}
            </span>
            {picked ? (
              <>
                {t.colon}
                {picked.role}
              </>
            ) : null}
          </span>
        ) : block ? (
          <span>
            <span className="font-medium text-foreground">{name(block)}</span>
            {t.colon}
            {solid.about[block]}{" "}
            <Button variant="link" size="sm" className="h-auto align-baseline text-small" onClick={() => go(block)}>
              {t.read}
            </Button>
          </span>
        ) : (
          solid.overview
        )}
      </figcaption>
    </figure>
  )
}

/** Something on a <BoardMap> that isn't a block to read (a connector, the headers): dashed, not clickable. */
export function MapConnector({ x, y, w, h, name }: { x: number; y: number; w: number; h: number; name: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="var(--sunken)" stroke="var(--input)" strokeDasharray="4 3" />
      <text x={x + w / 2} y={y + h / 2 + 4.5} textAnchor="middle" fontSize={13} stroke="none" fill="var(--muted-foreground)">
        {name}
      </text>
    </g>
  )
}

/**
 * A connection on a <BoardMap>: straight runs through `points` that only turn at right angles, with the
 * arrowhead on the last one. Its name sits at `at`, beside the line, never on it.
 */
export function MapArrow({ points, label, at, anchor = "middle" }: { points: Pt[]; label?: string; at?: Pt; anchor?: "start" | "middle" | "end" }) {
  const [px, py] = points[points.length - 2]
  const [tx, ty] = points[points.length - 1]
  const len = Math.hypot(tx - px, ty - py) || 1
  const ux = (tx - px) / len
  const uy = (ty - py) / len
  const hx = tx - ux * 7
  const hy = ty - uy * 7
  return (
    <g stroke="var(--muted-foreground)" strokeWidth={1.4} fill="none" strokeLinejoin="round">
      <path d={points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("")} />
      <path d={`M${hx - uy * 3.5} ${hy + ux * 3.5}L${tx} ${ty}L${hx + uy * 3.5} ${hy - ux * 3.5}`} />
      {label && at && (
        <Label x={at[0]} y={at[1]} anchor={anchor} size={12} muted>
          {label}
        </Label>
      )}
    </g>
  )
}

// ── one block, step by step ───────────────────────────────────────────────────────────────────────

export interface WalkStep {
  name: string
  /** Tags of the layers this step lights. Empty: the whole block at full strength. */
  tags: string[]
  note: React.ReactNode
}

const Focus = React.createContext<string[] | null>(null)

/** A piece of a <BlockWalk> drawing: full strength when the step names one of `tags`, faded otherwise. */
export function Layer({ tags, children }: { tags: string[]; children: React.ReactNode }) {
  const focus = React.useContext(Focus)
  const on = focus == null || tags.some((tag) => focus.includes(tag))
  return (
    <g opacity={on ? 1 : 0.2} data-lit={focus != null && on ? "" : undefined}>
      {children}
    </g>
  )
}

/**
 * A block of the board, read step by step. The first step shows the whole block; each next one lights
 * the parts it talks about and says why they are there. Reaching the last step ticks the block on the
 * board map. On a phone the drawing pans to whatever is lit.
 */
export function BlockWalk({
  board,
  id,
  title,
  hint,
  width,
  height,
  label,
  steps,
  children,
}: {
  board: string
  id: string
  title: string
  hint?: React.ReactNode
  width: number
  height: number
  label: string
  steps: WalkStep[]
  children: React.ReactNode
}) {
  const t = useCopy(COPY)
  const [step, setStep] = React.useState(0)
  const current = steps[step]
  const reveal = useRevealLit<SVGGElement>(step)
  const go = (to: number) => {
    const next = Math.max(0, Math.min(steps.length - 1, to))
    setStep(next)
    if (next === steps.length - 1) markSeen(board, id)
  }
  return (
    <div id={anchor(id)} className="scroll-mt-16">
      <Lab title={title} hint={hint} onReset={() => setStep(0)}>
        <LabStage>
          <Focus.Provider value={current.tags.length ? current.tags : null}>
            <Schematic width={width} height={height} label={label}>
              <g ref={reveal}>{children}</g>
            </Schematic>
          </Focus.Provider>
        </LabStage>
        <LabControls columns={1}>
          <ControlField label={t.step(step + 1, steps.length, current.name)}>
            <Button size="sm" disabled={step === 0} onClick={() => go(step - 1)}>
              <ChevronLeft aria-hidden />
              {t.prev}
            </Button>
            <Button size="sm" variant={step === steps.length - 1 ? "secondary" : "primary"} disabled={step === steps.length - 1} onClick={() => go(step + 1)}>
              {t.next}
              <ChevronRight aria-hidden />
            </Button>
            {/* where you are, as dots: quiet, and a tap target only on wider screens */}
            <span aria-hidden className="ml-1 flex items-center gap-1">
              {steps.map((s, i) => (
                <span key={s.name} className={cn("size-1.5 rounded-full", i === step ? "bg-foreground" : i < step ? "bg-muted-foreground" : "bg-input")} />
              ))}
            </span>
          </ControlField>
        </LabControls>
        <LabNote>{current.note}</LabNote>
      </Lab>
    </div>
  )
}

// ── around the walk ───────────────────────────────────────────────────────────────────────────────

/** A question to answer before reading a block: the reader commits to a guess, then the walk explains it. */
export function Predict(props: React.ComponentProps<typeof Quiz>) {
  const t = useCopy(COPY)
  return <Quiz kicker={t.predict} {...props} />
}

/**
 * A term in a note, linked to the lesson that teaches it. Tapping it opens a small card (that lesson's
 * title and one-line summary, and a link) instead of leaving the page: the reader stays in the teardown.
 */
export function Concept({ to, children }: { /** Lesson key: "analog/opamp-basics". */ to: string; children: React.ReactNode }) {
  const t = useCopy(COPY)
  const locale = useLocale()
  const path = useLocalePath()
  const ref = LESSONS.find((l) => l.key === to)
  if (!ref) throw new Error(`<Concept to="${to}">: no such lesson`)
  const words = lessonText(ref.key, ref.lesson, locale)
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className="text-foreground underline decoration-input decoration-dotted underline-offset-4 transition-colors duration-(--duration-fast) hover:decoration-foreground">
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={12} className="w-72 p-3">
        <div className="text-caption text-faint-foreground">
          <ref.chapter.icon aria-hidden className="mr-1 inline size-3.5 align-[-2px]" />
          {chapterText(ref.chapter, locale).title}
        </div>
        <div className="mt-1 text-body font-medium">{words.title}</div>
        <p className="mt-1 text-small text-muted-foreground">{words.summary}</p>
        <Button asChild size="sm" variant="secondary" className="mt-3">
          <Link to={path(lessonPath(ref.key))}>
            {t.lesson}
            <ArrowRight />
          </Link>
        </Button>
      </PopoverContent>
    </Popover>
  )
}

/** Where the block is on the official schematic, so the reader practises finding it in the real drawing. */
export function SourceRef({ href, children }: { href: string; children: React.ReactNode }) {
  const t = useCopy(COPY)
  return (
    <Callout tone="neutral" icon={<FileSearch />} className="lesson-aside my-5 px-4 py-3 text-body">
      <p className="font-medium">{t.source}</p>
      {/* MDX wraps a multi-line body in its own <p> */}
      <div>{children}</div>
      <p>
        <a href={href} target="_blank" rel="noreferrer">
          {t.open}
        </a>
      </p>
    </Callout>
  )
}
