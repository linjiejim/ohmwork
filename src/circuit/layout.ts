/*
 * From a circuit to a drawing: each block is placed (place.ts), wired (route.ts) and labelled in a few variations,
 * the cleanest one is kept, and the blocks are set side by side on a sheet.
 *
 * The same description always gives the same drawing: no clocks, no measuring, a fixed number of tries. What is
 * drawn is checked against what was asked for (`faults`): every net in one piece, no two nets touching.
 */
import type { Circuit } from "./parse.ts"
import { isTwo } from "./parts.ts"
import { labelLines, textWidth } from "./label.ts"
import { place, type PlacedPart, type Placement, type Side, type Variant } from "./place.ts"
import { G, Grid, touches, onWire, type Box, type Pt, type Wire } from "./route.ts"

export interface Label {
  /** The part it belongs to, or the net it names. */
  part?: string
  net?: string
  lines: { text: string; x: number; y: number; quiet?: boolean }[]
  anchor: "start" | "middle" | "end"
  box: Box
}

export interface Rail {
  net: string
  x: number
  y: number
  ground: boolean
  /** A supply below the part it feeds (a negative rail): the symbol upside down. */
  down?: boolean
}

/** A net's name at the end of a stub: an open circle for an input or output, a flag for one that goes on elsewhere. */
export interface Tag {
  net: string
  x: number
  y: number
  side: Side
  flag: boolean
  box: Box
}

export interface Drawing {
  parts: PlacedPart[]
  wires: Wire[]
  dots: { net: string; x: number; y: number }[]
  rails: Rail[]
  tags: Tag[]
  labels: Label[]
  /** Pins left open: a small cross. */
  open: Pt[]
  box: Box
  score: number
  stats: { crossings: number; bends: number; overlaps: number; cut: number; faults: number }
}

export interface Sheet {
  /** One per block, already moved to where it stands. */
  blocks: { title: string; frame: Box | null; drawing: Drawing }[]
  width: number
  height: number
}

const hit = (a: Box, b: Box) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]
const wireBox = (w: { a: Pt; b: Pt }): Box => [Math.min(w.a[0], w.b[0]) - 1, Math.min(w.a[1], w.b[1]) - 1, Math.abs(w.a[0] - w.b[0]) + 2, Math.abs(w.a[1] - w.b[1]) + 2]
const railBox = (r: Rail): Box => (r.ground ? [r.x - 11, r.y + 2, 22, 18] : r.down ? [r.x - Math.max(9, textWidth(r.net) / 2), r.y + 1, Math.max(18, textWidth(r.net)), 28] : [r.x - Math.max(9, textWidth(r.net) / 2), r.y - 29, Math.max(18, textWidth(r.net)), 28])

/** Beside a part on one of its sides, or at a corner: above and right (`corner` 1), above and left (−1), below and right (2). */
function labelAt(p: PlacedPart, side: Side, corner = 0): Label {
  const lines = labelLines(p.part)
  const widest = Math.max(...lines.map((l) => textWidth(l)))
  const chip = p.w !== undefined
  const n = lines.length
  if (chip) {
    // inside the box, between the pin names
    const shift = (p.pins.some((q) => q.side === "top") ? 5 : 0) - (p.pins.some((q) => q.side === "bottom") ? 5 : 0)
    return { part: p.part.id, anchor: "middle", lines: lines.map((text, i) => ({ text, x: p.x, y: p.y + shift + 4.5 + (i - (n - 1) / 2) * 15, quiet: i > 0 })), box: [p.x - widest / 2, p.y + shift - n * 7.5, widest, n * 15] }
  }
  const [bx, by, bw, bh] = p.box
  const led = p.part.kind === "led" || p.part.kind === "photodiode"
  if (side === "left" || side === "right") {
    // an LED's arrows are on the right of a column
    const gap = 8 + (led && side === "right" ? 8 : 0)
    const x = side === "right" ? bx + bw + gap - (p.rot === 0 ? 2 : 1) : bx - gap
    const y = p.y - (n - 1) * 7.5
    return { part: p.part.id, anchor: side === "right" ? "start" : "end", lines: lines.map((text, i) => ({ text, x, y: y + 4.5 + i * 15, quiet: i > 0 })), box: [side === "right" ? x : x - widest, y - 7, widest, n * 15 - 1] }
  }
  if (corner) {
    const right = corner > 0
    const x = p.x + (right ? 1 : -1) * (corner === 2 ? 16 : 10)
    const y = corner === 2 ? by + bh + 5 : by - 8 - (n - 1) * 15
    return { part: p.part.id, anchor: right ? "start" : "end", lines: lines.map((text, i) => ({ text, x, y: y + i * 15, quiet: i > 0 })), box: [right ? x : x - widest, y - 11, widest, n * 15 - 1] }
  }
  const cx = p.rot === 0 && !isTwo(p.part.kind) ? p.x + 6 : p.x
  const y = side === "top" ? by - 6 - (n - 1) * 15 - (led ? 8 : 0) : by + bh + 15
  return { part: p.part.id, anchor: "middle", lines: lines.map((text, i) => ({ text, x: cx, y: y + i * 15, quiet: i > 0 })), box: [cx - widest / 2, y - 11, widest, n * 15 - 1] }
}

function tagAt(net: string, x: number, y: number, side: Side, flag: boolean): Tag {
  const w = textWidth(net) + (flag ? 16 : 12)
  const box: Box = side === "right" ? [x - 4, y - 9, w + 4, 18] : side === "left" ? [x - w, y - 9, w + 4, 18] : side === "top" ? [x - w / 2, y - 24, w, 26] : [x - w / 2, y - 2, w, 26]
  return { net, x, y, side, flag, box }
}

const STEP: Record<Side, Pt> = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] }

function draw(c: Circuit, ids: string[], variant: Variant, limit: number): Drawing {
  const p: Placement = place(c, ids, variant)
  const boxes = p.parts.map((q) => q.box)
  const rails: Rail[] = [...p.rails]
  const corners = (q: PlacedPart): number[] => (q.part.kind === "opamp" ? [2, 1] : q.rot === 270 && !isTwo(q.part.kind) ? [0, 1, -1] : [0])
  const guess = p.parts.map((q) => labelAt(q, q.label, corners(q)[0]))
  const all = [...boxes, ...guess.map((l) => l.box), ...rails.map(railBox)]
  const x0 = Math.min(...all.map((b) => b[0])) - 110
  const y0 = Math.min(...all.map((b) => b[1])) - 90
  const grid = new Grid([x0, y0, Math.max(...all.map((b) => b[0] + b[2])) + 110 - x0, Math.max(...all.map((b) => b[1] + b[3])) + 90 - y0])
  boxes.forEach((b) => grid.block(b))
  guess.forEach((l) => grid.avoid(l.box))
  rails.forEach((r) => {
    grid.block(railBox(r))
    grid.pin(`#${r.net}`, [r.x, r.y])
  })
  p.open.forEach((o) => grid.pin("#open", [o.x, o.y]))
  for (const [net, points] of p.points) points.forEach((q) => grid.pin(net, q))
  // a lead to a supply symbol is part of the symbol, not of a wired net
  for (const l of p.leads) grid.lay(c.nets.get(l.net)?.kind !== "signal" && !p.wired.has(l.net) ? `#${l.net}` : l.net, l.a, l.b)

  // ── wires: short nets first, long ones find their way round ──
  const spread = (pts: Pt[]) => Math.max(...pts.map((q) => q[0])) - Math.min(...pts.map((q) => q[0])) + Math.max(...pts.map((q) => q[1])) - Math.min(...pts.map((q) => q[1]))
  const cut: { net: string; at: Pt }[] = []
  for (const [net, points] of [...p.points].sort((a, b) => spread(a[1]) - spread(b[1]))) {
    const failed = grid.connect(net, points, limit)
    if (!failed.length) continue
    // both ends get the net's name instead of a wire
    for (const end of failed) if (!cut.some((q) => q.net === net && grid.joined(net, q.at, end[1]))) cut.push({ net, at: end[1] })
    if (!cut.some((q) => q.net === net && grid.joined(net, q.at, points[0]))) cut.push({ net, at: points[0] })
  }

  // ── names of nets, and one symbol for each supply drawn as a wire ──
  const tags: Tag[] = []
  const solid = () => [...boxes, ...rails.map(railBox), ...tags.map((t) => t.box)]
  const overlaps = (box: Box) => solid().filter((b) => hit(b, box)).length * 3 + grid.wires.filter((w) => hit(wireBox(w), box)).length * 2 + guess.filter((l) => hit(l.box, box)).length

  function place1(net: string, from: Pt[], sides: Side[], make: (x: number, y: number, side: Side) => Box): { x: number; y: number; side: Side; from: Pt } | null {
    let best: { x: number; y: number; side: Side; from: Pt; cost: number } | null = null
    for (const at of from)
      for (const [k, side] of sides.entries()) {
        const [dx, dy] = STEP[side]
        for (let n = 0; n <= 5; n++) {
          const [x, y] = [at[0] + dx * n * G, at[1] + dy * n * G]
          if (n && !grid.free(x, y)) break
          if (!n && grid.wires.some((w) => w.net === net && onWire(w, at[0] + dx * G, at[1] + dy * G))) break
          const cost = overlaps(make(x, y, side)) * 40 + k * 7 + (n === 0 ? 5 : n === 2 ? 0 : Math.abs(n - 2) * 3)
          if (!best || cost < best.cost) best = { x, y, side, from: at, cost }
        }
      }
    return best
  }
  const spots = (net: string): Pt[] => {
    const list = [...(p.points.get(net) ?? [])]
    for (const w of grid.wires) if (w.net === net) for (const q of [w.a, w.b]) if (!list.some((o) => o[0] === q[0] && o[1] === q[1])) list.push(q)
    return list
  }
  const put = (net: string, spot: ReturnType<typeof place1>, flag: boolean) => {
    if (!spot) return
    grid.lay(net, spot.from, [spot.x, spot.y])
    tags.push(tagAt(net, spot.x, spot.y, spot.side, flag))
  }

  for (const net of p.wired) {
    const from = spots(net)
    if (!from.length) continue
    const pieces: Pt[][] = []
    for (const q of from) {
      const piece = pieces.find((s) => grid.joined(net, s[0], q))
      piece ? piece.push(q) : pieces.push([q])
    }
    for (const piece of pieces) {
      const spot = place1(net, piece, ["top"], (x, y) => railBox({ net, x, y, ground: false }))
      if (!spot) continue
      grid.lay(net, spot.from, [spot.x, spot.y])
      rails.push({ net, x: spot.x, y: spot.y, ground: false })
    }
  }
  const names = [...p.points.keys()].filter((n) => !p.wired.has(n))
  for (const net of names) {
    const info = c.nets.get(net)!
    const elsewhere = info.pins.some((q) => !ids.includes(q.part))
    const loose = info.pins.length === 1
    const flag = elsewhere && !info.role
    const ends = cut.filter((q) => q.net === net).map((q) => q.at)
    const wanted = elsewhere || loose || info.role === "input" || info.role === "output"
    if (!ends.length && !wanted) continue
    const from = spots(net)
    // an input is named on the left, everything else on the right; a pin's own side comes first
    const pin = p.parts.flatMap((q) => q.pins).find((q) => q.net === net && from.length === 1)
    const xs = from.map((q) => q[0])
    const leftish = info.role === "input" ? true : info.role === "output" ? false : pin ? pin.side === "left" : false
    const near = [...from].sort((a, b) => (leftish ? a[0] - b[0] : b[0] - a[0])).slice(0, Math.max(3, xs.length))
    const sides: Side[] = pin && (pin.side === "top" || pin.side === "bottom") ? [pin.side, "right", "left"] : leftish ? ["left", "top", "bottom", "right"] : ["right", "top", "bottom", "left"]
    for (const at of ends.length ? ends : [null]) put(net, place1(net, at ? [at] : near, sides, (x, y, side) => tagAt(net, x, y, side, flag || !!at).box), flag || !!at)
  }

  // ── a named node in the middle: its name beside the wire ──
  const labels: Label[] = []
  for (const net of names) {
    const info = c.nets.get(net)!
    if (!info.shown || tags.some((t) => t.net === net)) continue
    let best: { label: Label; cost: number } | null = null
    const w = textWidth(net, 12)
    for (const wire of grid.wires.filter((q) => q.net === net)) {
      const flat = wire.a[1] === wire.b[1]
      const [mx, my] = [(wire.a[0] + wire.b[0]) / 2, (wire.a[1] + wire.b[1]) / 2]
      const length = Math.abs(wire.a[0] - wire.b[0]) + Math.abs(wire.a[1] - wire.b[1])
      const options: Label[] = flat
        ? [-6, 15].map((dy) => ({ net, anchor: "middle", lines: [{ text: net, x: mx, y: my + dy, quiet: true }], box: [mx - w / 2, my + dy - 10, w, 12] }))
        : [6, -6].map((dx) => ({ net, anchor: dx > 0 ? "start" : "end", lines: [{ text: net, x: mx + dx, y: my + 4, quiet: true }], box: [dx > 0 ? mx + dx : mx + dx - w, my - 6, w, 12] }))
      for (const [k, label] of options.entries()) {
        const cost = overlaps(label.box) * 40 + k * 2 + (flat ? Math.max(0, w - length) / 4 : 8)
        if (!best || cost < best.cost) best = { label, cost }
      }
    }
    // no clean place for it: the drawing stays readable without
    if (best && best.cost < 40) labels.push(best.label)
  }

  // ── names of parts: beside them, on whichever side is clear ──
  for (const [k, part] of p.parts.entries()) {
    if (part.w !== undefined) {
      labels.push(guess[k])
      continue
    }
    const sides: Side[] = part.label === "right" ? ["right", "left"] : part.label === "left" ? ["left", "right"] : part.label === "top" ? ["top", "bottom"] : ["bottom", "top"]
    let best: { label: Label; cost: number } | null = null
    const options = [...corners(part).map((k) => ({ side: part.label, corner: k })), ...sides.slice(corners(part)[0] ? 0 : 1).map((side) => ({ side, corner: 0 }))]
    for (const [n, { side, corner }] of options.entries()) {
      if (side === "left" && part.pins.some((q) => q.side === "left") && part.rot === 0) continue
      const label = labelAt(part, side, corner)
      const cost = (solid().filter((b) => hit(b, label.box)).length + grid.wires.filter((w) => hit(wireBox(w), label.box)).length + labels.filter((l) => hit(l.box, label.box)).length) * 10 + n
      if (!best || cost < best.cost) best = { label, cost }
    }
    labels.push(best!.label)
  }

  // ── where three wires meet ──
  const dots: Drawing["dots"] = []
  const seen = new Set<string>()
  for (const w of grid.wires)
    for (const [x, y] of [w.a, w.b]) {
      const key = `${w.net}@${x},${y}`
      if (seen.has(key)) continue
      seen.add(key)
      const ways = new Set<Side>()
      for (const v of grid.wires)
        if (v.net === w.net && onWire(v, x, y)) for (const side of ["left", "right", "top", "bottom"] as const) if (onWire(v, x + STEP[side][0], y + STEP[side][1])) ways.add(side)
      if (ways.size > 2 && !w.net.startsWith("#")) dots.push({ net: w.net, x, y })
    }

  // ── is it what was asked for? ──
  let faults = 0
  for (const [net, points] of p.points) {
    const loose = points.filter((q) => !grid.joined(net, points[0], q))
    faults += loose.filter((q) => !tags.some((t) => t.net === net && grid.joined(net, [t.x, t.y], q)) && !(p.wired.has(net) && rails.some((r) => r.net === net && grid.joined(net, [r.x, r.y], q)))).length
  }
  grid.wires.forEach((u, i) => grid.wires.forEach((v, j) => (faults += j > i && u.net !== v.net && u.net.replace("#", "") !== v.net.replace("#", "") && touches(u, v) ? 1 : 0)))
  grid.wires.forEach((u) => p.parts.forEach((q) => q.pins.forEach((pin) => (faults += pin.net !== u.net.replace("#", "") && onWire(u, pin.x, pin.y) ? 1 : 0))))

  // ── how good does it look? ──
  const tagBoxes = tags.map((t) => t.box)
  const railBoxes = rails.map(railBox)
  let overlaps2 = 0
  const every = [...labels.map((l) => l.box), ...tagBoxes, ...railBoxes]
  every.forEach((a, i) => every.forEach((b, j) => (overlaps2 += j > i && hit(a, b) ? 1 : 0)))
  labels.forEach((l) => {
    const own = l.part && p.parts.find((q) => q.part.id === l.part)
    overlaps2 += grid.wires.filter((w) => hit(wireBox(w), l.box)).length
    overlaps2 += p.parts.filter((q) => !(own === q) && hit(q.box, l.box)).length
  })
  ;[...tagBoxes, ...railBoxes].forEach((b) => (overlaps2 += boxes.filter((q) => hit(q, [b[0] + 4, b[1] + 4, b[2] - 8, b[3] - 8])).length))
  boxes.forEach((a, i) => boxes.forEach((b, j) => (overlaps2 += j > i && hit(a, b) ? 3 : 0)))

  const edge = [...boxes, ...labels.map((l) => l.box), ...tagBoxes, ...railBoxes, ...grid.wires.map(wireBox)]
  const left = Math.min(...edge.map((b) => b[0]))
  const top = Math.min(...edge.map((b) => b[1]))
  const box: Box = [left, top, Math.max(...edge.map((b) => b[0] + b[2])) - left, Math.max(...edge.map((b) => b[1] + b[3])) - top]
  const stats = { crossings: grid.crossings, bends: grid.bends, overlaps: overlaps2, cut: cut.length, faults }
  const wires = grid.wires.map((w) => ({ ...w, net: w.net.replace("#", ""), lead: w.net.startsWith("#") }))
  return {
    parts: p.parts,
    wires,
    dots,
    rails,
    tags,
    labels,
    open: p.open.map((o): Pt => [o.x, o.y]),
    box,
    stats,
    score: faults * 1000 + overlaps2 * 50 + cut.length * 24 + grid.crossings * 14 + grid.bends * 3 + grid.length / 5 + (box[2] + box[3]) / 40,
  }
}

/** The tries: the order written, then small shuffles of it, with each switch thrown now and then. */
function layoutBlock(c: Circuit, ids: string[]): Drawing {
  const boxed = ids.filter((id) => c.parts.get(id)!.kind === "chip")
  const chips = boxed.length > 0
  const opamp = ids.some((id) => c.parts.get(id)!.kind === "opamp")
  const tries: Variant[] = [{}]
  if (opamp) tries.push({ plusTop: true })
  if (chips) tries.push({ mirror: true }, { airy: true }, { airy: true, mirror: true })
  if (boxed.length > 1) for (const swap of boxed.slice(0, 3)) tries.push({ swap })
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const count = ids.length < 3 ? 0 : ids.length < 9 ? 14 : 10
  for (let n = 0; n < count; n++) {
    const reach = 1 + (n % 5) * 1.5
    tries.push({ order: new Map(ids.map((id, i) => [id, i + (random() - 0.5) * 2 * reach])), plusTop: opamp && n % 3 === 1, mirror: chips && n % 2 === 1, airy: chips && n % 4 > 1 })
  }
  let best: Drawing | null = null
  let failure: unknown
  for (const variant of tries) {
    for (const limit of best && best.stats.cut === 0 && best.stats.crossings < 2 ? [Infinity] : [Infinity, 90]) {
      try {
        const d = draw(c, ids, variant, limit)
        // the first try is the order the author wrote: leave it only for something clearly better
        if (!best || d.score < best.score - 6) best = d
        if (!d.stats.crossings && limit === Infinity) break
      } catch (error) {
        failure = error
      }
    }
    if (best && !best.stats.faults && !best.stats.overlaps && !best.stats.crossings && !best.stats.cut && best.stats.bends <= Math.max(2, ids.length / 3)) break
  }
  if (!best) throw failure
  return best
}

const PAD = 22
const TITLE = 26
const GAP = 24

/** More parts than this in one block are more than one picture, whoever forgot to say so. */
const CROWD = 24
const HANDFUL = 14

/**
 * A crowded block, split where it is most loosely tied: start from the first part left and keep taking the one that
 * shares the most with what is already there (a net joining two parts ties them closer than one joining ten).
 */
function split(c: Circuit, ids: string[]): string[][] {
  if (ids.length <= CROWD) return [ids]
  const groups: string[][] = []
  const left = new Set(ids)
  while (left.size) {
    const [first] = left
    const group = [first]
    left.delete(first)
    const tie = new Map<string, number>()
    const pull = (id: string) => {
      for (const { net } of c.parts.get(id)!.pins) {
        const info = net === null ? undefined : c.nets.get(net)
        if (info?.kind !== "signal") continue
        for (const q of info.pins) if (left.has(q.part)) tie.set(q.part, (tie.get(q.part) ?? 0) + 1 / info.pins.length)
      }
    }
    pull(first)
    while (left.size && group.length < HANDFUL) {
      let next: string | null = null
      for (const id of left) if ((tie.get(id) ?? 0) > (next ? (tie.get(next) ?? 0) : 0)) next = id
      if (!next) {
        // nothing tied to it any more: a small group takes the next part as written, a fair-sized one is done
        if (group.length >= HANDFUL / 2) break
        ;[next] = left
      }
      group.push(next)
      left.delete(next)
      pull(next)
    }
    // the order written still decides what goes left of what
    groups.push(ids.filter((id) => group.includes(id)))
  }
  return groups
}

/** Lay out a whole circuit. `aspect`: width over height to aim for when blocks are set side by side. */
export function layoutCircuit(c: Circuit, aspect = 1.5): Sheet {
  const drawn = c.blocks.flatMap((b) => {
    const groups = split(c, b.parts)
    return groups.map((ids, i) => ({ title: groups.length > 1 ? `${b.title} ${i + 1}`.trim() : b.title, drawing: layoutBlock(c, ids) }))
  })
  if (drawn.length === 1) {
    const { drawing, title } = drawn[0]
    move(drawing, PAD - drawing.box[0], PAD - drawing.box[1])
    return { blocks: [{ title, frame: null, drawing }], width: drawing.box[2] + 2 * PAD, height: drawing.box[3] + 2 * PAD }
  }
  const sizes = drawn.map(({ drawing, title }) => ({ w: Math.max(drawing.box[2] + 2 * PAD, textWidth(title, 14) + 2 * PAD), h: drawing.box[3] + 2 * PAD + TITLE }))
  // rows in reading order; the width that brings the sheet closest to the shape asked for
  const widest = Math.max(...sizes.map((s) => s.w))
  const total = sizes.reduce((n, s) => n + s.w + GAP, 0)
  let best: { rows: number[][]; w: number; h: number; cost: number } | null = null
  for (let k = 0; k <= 24; k++) {
    const max = widest + ((total - widest) * k) / 24
    const rows: number[][] = [[]]
    let x = 0
    sizes.forEach((s, i) => {
      if (x && x + s.w > max) {
        rows.push([])
        x = 0
      }
      rows.at(-1)!.push(i)
      x += s.w + GAP
    })
    const w = Math.max(...rows.map((r) => r.reduce((n, i) => n + sizes[i].w + GAP, -GAP)))
    const h = rows.reduce((n, r) => n + Math.max(...r.map((i) => sizes[i].h)) + GAP, -GAP)
    const cost = Math.max(w / aspect, h) + (w * h) / 6000
    if (!best || cost < best.cost - 0.5) best = { rows, w, h, cost }
  }
  const blocks: Sheet["blocks"] = []
  let y = 0
  for (const row of best!.rows) {
    const h = Math.max(...row.map((i) => sizes[i].h))
    // frames in a row end together, and fill its width
    const slack = (best!.w - row.reduce((n, i) => n + sizes[i].w + GAP, -GAP)) / row.length
    let x = 0
    for (const i of row) {
      const w = sizes[i].w + slack
      const { drawing, title } = drawn[i]
      const dx = x + (w - drawing.box[2]) / 2
      const dy = y + TITLE + (h - TITLE - drawing.box[3]) / 2
      move(drawing, Math.round(dx - drawing.box[0]), Math.round(dy - drawing.box[1]))
      blocks.push({ title, frame: [x, y, w, h], drawing })
      x += w + GAP
    }
    y += h + GAP
  }
  return { blocks, width: best!.w, height: best!.h }
}

function move(d: Drawing, dx: number, dy: number) {
  const shift = (b: Box): Box => [b[0] + dx, b[1] + dy, b[2], b[3]]
  const point = ([x, y]: Pt): Pt => [x + dx, y + dy]
  for (const p of d.parts) {
    p.x += dx
    p.y += dy
    p.box = shift(p.box)
    p.pins = p.pins.map((q) => ({ ...q, x: q.x + dx, y: q.y + dy }))
  }
  d.wires.forEach((w) => ((w.a = point(w.a)), (w.b = point(w.b))))
  d.dots.forEach((q) => ((q.x += dx), (q.y += dy)))
  d.rails.forEach((q) => ((q.x += dx), (q.y += dy)))
  d.tags.forEach((q) => ((q.x += dx), (q.y += dy), (q.box = shift(q.box))))
  d.labels.forEach((l) => ((l.box = shift(l.box)), l.lines.forEach((q) => ((q.x += dx), (q.y += dy)))))
  d.open = d.open.map(point)
  d.box = shift(d.box)
}
