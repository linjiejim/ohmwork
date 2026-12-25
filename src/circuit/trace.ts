/*
 * The line a flow draws: along the wires from pin to pin, and through each part the way its symbol runs. Where a
 * net is drawn in pieces (two supply symbols, a name at both ends) the line stops at one and goes on at the other.
 */
import type { Flow } from "./parse.ts"
import type { PlacedPart } from "./place.ts"
import { shapeOf } from "./parts.ts"
import { onWire, type Pt, type Wire } from "./route.ts"
import type { Drawing, Sheet } from "./layout.ts"

export function traceFlow(sheet: Sheet, flow: Flow): Pt[][] {
  const lines: Pt[][] = []
  let line: Pt[] = []
  const go = (points: Pt[]) => {
    for (const p of points) {
      const last = line.at(-1)
      if (!last || last[0] !== p[0] || last[1] !== p[1]) line.push(p)
    }
  }
  const stop = () => {
    if (line.length > 1) lines.push(line)
    line = []
  }
  const find = (id: string) => {
    for (const { drawing } of sheet.blocks) {
      const placed = drawing.parts.find((p) => p.part.id === id)
      if (placed) return { drawing, placed }
    }
  }
  const pinAt = (placed: PlacedPart, name: string | null): Pt | null => {
    const pin = placed.pins.find((p) => p.name === name)
    return pin ? [pin.x, pin.y] : null
  }

  // a loop that starts and ends on one part (a coil's current through its diode) goes through that part as well
  const [first, last] = [flow.hops[0], flow.hops.at(-1)!]
  const ring = flow.hops.length > 2 && first.part === last.part && first.from === null && last.to === null && last.from !== first.to
  const hops = ring ? [{ part: first.part, from: last.from, to: first.to }, ...flow.hops.slice(1, -1)] : flow.hops

  hops.forEach((hop, i) => {
    const here = find(hop.part)
    if (!here) return
    const { drawing, placed } = here
    const enter = pinAt(placed, hop.from)
    const leave = pinAt(placed, hop.to)
    // in from a supply or a named net: from its symbol to the pin
    if (i === 0 && enter && flow.nets[0]) go(toSymbol(drawing, flow.nets[0], enter)?.reverse() ?? [enter])
    if (enter) go([enter])
    if (enter && leave) {
      const inside = through(placed, hop.from!, hop.to!, enter, leave)
      if (inside) go(inside)
      else {
        stop()
        go([leave])
      }
    } else if (leave) go([leave])
    const net = flow.nets[i + 1]
    if (!leave || !net) return
    const next = hops[i + 1] ?? (ring ? hops[0] : undefined)
    const there = next && find(next.part)
    const target = there && pinAt(there.placed, next.from)
    if (target && there.drawing === drawing) {
      const way = alongWires(drawing.wires, net, leave, target)
      if (way) return go(way)
    }
    // the net goes on elsewhere, or ends here: out to the nearest symbol or name, and in from the one by the next pin
    go(toSymbol(drawing, net, leave) ?? [])
    if (!target) return
    stop()
    go(toSymbol(there.drawing, net, target)?.reverse() ?? [target])
  })
  stop()
  return lines
}

/** The way along one net's wires from one point to another, or null when they aren't joined. */
export function alongWires(wires: Wire[], net: string, from: Pt, to: Pt): Pt[] | null {
  const mine = wires.filter((w) => w.net === net)
  const key = (p: Pt) => `${p[0]},${p[1]}`
  const nodes = new Map<string, Pt>()
  for (const p of [from, to, ...mine.flatMap((w) => [w.a, w.b])]) nodes.set(key(p), p)
  const steps = new Map<string, Pt | null>([[key(from), null]])
  const dist = new Map([[key(from), 0]])
  const open: Pt[] = [from]
  while (open.length) {
    open.sort((a, b) => dist.get(key(a))! - dist.get(key(b))!)
    const at = open.shift()!
    if (key(at) === key(to)) {
      const way: Pt[] = []
      for (let p: Pt | null = at; p; p = steps.get(key(p)) ?? null) way.push(p)
      return way.reverse()
    }
    for (const w of mine) {
      if (!onWire(w, ...at)) continue
      for (const p of nodes.values()) {
        if (!onWire(w, ...p)) continue
        const d = dist.get(key(at))! + Math.abs(p[0] - at[0]) + Math.abs(p[1] - at[1])
        if (d < (dist.get(key(p)) ?? Infinity)) {
          dist.set(key(p), d)
          steps.set(key(p), at)
          open.push(p)
        }
      }
    }
  }
  return null
}

function toSymbol(d: Drawing, net: string, from: Pt): Pt[] | null {
  let best: Pt[] | null = null
  const length = (p: Pt[]) => p.slice(1).reduce((n, q, i) => n + Math.abs(q[0] - p[i][0]) + Math.abs(q[1] - p[i][1]), 0)
  for (const end of [...d.rails, ...d.tags]) {
    if (end.net !== net) continue
    const way = alongWires(d.wires, net, from, [end.x, end.y])
    if (way && (!best || length(way) < length(best))) best = way
  }
  return best
}

/** The way through a part. Null: it disappears into a chip and comes out at the other pin. */
function through(p: PlacedPart, from: string, to: string, a: Pt, b: Pt): Pt[] | null {
  const shape = shapeOf(p.part.kind)
  if (shape === "two") return [a, b]
  if (shape === "bjt" || shape === "fet") {
    if (p.rot === 270) return [a, [p.x - 10, a[1]], [p.x - 10, p.y + 5], [p.x + 10, p.y + 5], [p.x + 10, b[1]], b]
    // the bar inside the symbol, 20 left of the column; a FET's channel sits 8.5 above and below the middle
    const bar = p.x - 6
    const base = from === "b" || from === "g"
    const far = shape === "bjt" ? 16 : 8.5
    const near = shape === "bjt" ? 5 : 8.5
    const up = (q: Pt) => (q[1] < p.y ? -1 : 1)
    if (base) return [a, [bar, p.y], [bar, p.y + up(b) * near], [p.x + 14, p.y + up(b) * far], b]
    return [a, [p.x + 14, p.y + up(a) * far], [bar, p.y + up(a) * near], [bar, p.y + up(b) * near], [p.x + 14, p.y + up(b) * far], b]
  }
  if (shape === "pot") return from === "w" || to === "w" ? [a, [p.x, p.y], b] : [a, b]
  return shape === "chip" ? null : [a, b]
}
