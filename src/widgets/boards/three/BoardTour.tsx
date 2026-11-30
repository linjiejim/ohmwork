import * as React from "react"
import { Button } from "@/components/ui/button"
import { useCopy } from "@/i18n/react"
import { cn } from "@/lib/utils"
import type { BoardFocus, BoardSceneProps } from "./BoardScene"

/*
 * The 3D board under a board map, with its tour: block buttons, the scene, and a line about the block or part
 * picked. All of it (the words included) is in the lazily loaded chunk with three.js; the lesson only ships
 * the 平面 / 立体 switch. Each board's Solid.tsx renders <BoardTour> with its own scene and words.
 */

export interface Tour {
  /** For each block of the map (by id): which parts it is, which nets or links to light, labels. */
  focus: Record<string, BoardFocus>
  /** One or two sentences per block, in the reader's language: what to look at on the board. */
  about: Record<string, React.ReactNode>
  /** What a click on a part says: its name and what it does. Parts not listed show their reference only. */
  parts: Record<string, { name: string; role: React.ReactNode }>
  /** Shown before a block or part is picked. */
  overview: React.ReactNode
  /** Accessible description of the 3D view. */
  label: string
}

/** What the board map hands its 3D view: the blocks (ids and names, in map order) and a way to jump to one's section. */
export interface TourProps {
  blocks: { id: string; name: string }[]
  go: (id: string) => void
}

const COPY = {
  zh: { whole: "整块", blocks: "功能块", read: "读这一节", colon: "：" },
  en: { whole: "Whole board", blocks: "Blocks", read: "Read this section", colon: ": " },
}

export function BoardTour({ Scene, tour, blocks, go }: TourProps & { Scene: React.ComponentType<BoardSceneProps>; tour: Tour }) {
  const t = useCopy(COPY)
  const [block, setBlock] = React.useState<string | null>(null)
  const [part, setPart] = React.useState<string | null>(null)
  const focus = block ? (tour.focus[block] ?? null) : null
  const picked = part ? tour.parts[part] : undefined
  const names = React.useMemo(() => Object.fromEntries(Object.entries(tour.parts).map(([ref, p]) => [ref, p.name])), [tour.parts])
  const choose = (id: string | null) => {
    setBlock(id)
    setPart(null)
  }
  const name = (id: string) => blocks.find((b) => b.id === id)?.name ?? id
  return (
    <figure className="flex flex-col">
      <Scene focus={focus} selected={part} onPick={setPart} names={names} label={tour.label} />
      <div role="group" aria-label={t.blocks} className="mt-3 flex flex-wrap justify-center gap-2">
        <Button size="sm" aria-pressed={block === null} className={cn(block === null && "border-foreground")} onClick={() => choose(null)}>
          {t.whole}
        </Button>
        {blocks
          .filter((b) => tour.focus[b.id])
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
            {tour.about[block]}{" "}
            <Button variant="link" size="sm" className="h-auto align-baseline text-small" onClick={() => go(block)}>
              {t.read}
            </Button>
          </span>
        ) : (
          tour.overview
        )}
      </figcaption>
    </figure>
  )
}
