/*
 * Where the parts of one block go, the way a person would draw them:
 *
 *   - supplies on top, ground at the bottom: whatever leads from one to the other stands in a column
 *   - a transistor joins the column its current flows down, its base or gate reaching out to the left
 *   - signals run left to right: what drives something stands left of it, parts between two signals lie flat
 *   - feedback goes over the op-amp it belongs to
 *   - a chip is a box; supply pins on top, ground below, the rest left and right
 *
 * This file decides columns, order and positions. layout.ts then draws the wires and labels, tries a few
 * variations and keeps the cleanest.
 */
import type { Circuit, Net, NetKind, Part } from "./parse.ts"
import { isOneWay, isTwo, shapeOf } from "./parts.ts"
import { G, type Box, type Pt } from "./route.ts"
import { textWidth, labelLines } from "./label.ts"

export type Side = "left" | "right" | "top" | "bottom"
export type Rot = 0 | 90 | 180 | 270

/** Things a layout may try differently. */
export interface Variant {
  /** Nudges the left-to-right order: part id → rank. */
  order?: Map<string, number>
  /** Chip pins nobody placed: which side the first of them take. */
  mirror?: boolean
  /** Op-amp with + on top. */
  plusTop?: boolean
  /** Pins of a small chip 40 apart instead of 20. */
  airy?: boolean
  /** A chip drawn the other way round, left for right. */
  swap?: string
}

export interface PlacedPin {
  name: string
  net: string | null
  x: number
  y: number
  side: Side
}

export interface PlacedPart {
  part: Part
  x: number
  y: number
  rot: Rot
  flip?: boolean
  /** Chips: size of the box. */
  w?: number
  h?: number
  pins: PlacedPin[]
  box: Box
  /** Where its name would like to go. */
  label: Side
}

/** One part in a column or a row; `rev`: its second pin comes first. `tri`: a transistor or potentiometer, whose third pin sticks out. */
interface Link {
  id: string
  rev: boolean
  tri?: { net: string | null; pin: string; side: "left" | "right" }
}
interface Col {
  t: "col"
  links: Link[]
  nets: string[]
  rank: number
}
interface Row {
  t: "row"
  links: Link[]
  nets: string[]
  rank: number
  over?: Body
}
interface Body {
  t: "body"
  id: string
  w: number
  h: number
  rot: Rot
  pins: { name: string; net: string | null; side: Side; dx: number; dy: number }[]
  rank: number
}
type Item = Col | Row | Body

const STEP = 80
const DC = (p: Part) => p.kind !== "capacitor" && p.kind !== "electrolytic" && p.kind !== "crystal"

export interface Placement {
  parts: PlacedPart[]
  /** Stubs that belong to a net before any routing: the leads between a column's parts. */
  leads: { net: string; a: Pt; b: Pt }[]
  /** Pins of nets that are to be joined by wires. */
  points: Map<string, Pt[]>
  /** Places where a supply or ground symbol goes. */
  rails: { net: string; x: number; y: number; ground: boolean; down?: boolean }[]
  /** Supply nets drawn as a wire in this block: they need one symbol somewhere. */
  wired: Set<string>
  /** Pins left open on purpose, or named but used nowhere else in the block. */
  open: { x: number; y: number }[]
}

export function place(c: Circuit, ids: string[], variant: Variant): Placement {
  const parts = ids.map((id) => c.parts.get(id)!)
  const written = new Map(ids.map((id, i) => [id, i]))
  const rankOf = (id: string) => variant.order?.get(id) ?? written.get(id) ?? 0
  const here = new Map<string, { part: Part; pin: string }[]>()
  for (const part of parts) for (const pin of part.pins) if (pin.net !== null) here.set(pin.net, [...(here.get(pin.net) ?? []), { part, pin: pin.name }])
  // a pin with nothing on it (a line with a pin missing) is "" in a column: on no net at all
  const nowhere: Net = { name: "", kind: "signal", pins: [], shown: false }
  const net = (name: string): Net => c.nets.get(name) ?? nowhere
  const kind = (name: string): NetKind => net(name).kind
  const signal = (name: string | null): name is string => name !== null && name !== "" && kind(name) === "signal"
  /** Something else is on this net: another block, or the outside world. */
  const tagged = (name: string) => net(name).role === "input" || net(name).role === "output" || net(name).pins.length > (here.get(name)?.length ?? 0)
  const degree = (name: string) => (here.get(name)?.length ?? 0) + (tagged(name) ? 1 : 0)
  const netOf = (p: Part, pin: string) => p.pins.find((q) => q.name === pin)?.net ?? null

  const used = new Set<string>()
  const items: Item[] = []
  const wired = new Set<string>()
  const twos = parts.filter((p) => isTwo(p.kind) && p.pins.length === 2 && p.pins.every((q) => q.net !== null))
  const ends = (p: Part): [string, string] => [p.pins[0].net!, p.pins[1].net!]
  const other = (p: Part, from: string) => (ends(p)[0] === from ? ends(p)[1] : ends(p)[0])
  const link = (p: Part, from: string): Link => ({ id: p.id, rev: ends(p)[0] !== from })
  const free = (name: string) => twos.filter((p) => !used.has(p.id) && ends(p).includes(name))

  /** Unused two-terminal parts leading from `from` to a supply (or ground): the fewest parts, as written. */
  function pathTo(from: string, goal: NetKind, opts: { caps?: boolean; max?: number } = {}): { links: Link[]; nets: string[] } | null {
    const max = opts.max ?? 4
    let level = [{ links: [] as Link[], nets: [from] }]
    for (let n = 0; n < max; n++) {
      const next: typeof level = []
      const found: typeof level = []
      for (const way of level) {
        const at = way.nets.at(-1)!
        for (const p of free(at)) {
          if (way.links.some((l) => l.id === p.id)) continue
          const to = other(p, at)
          if (way.nets.includes(to)) continue
          const step = { links: [...way.links, link(p, at)], nets: [...way.nets, to] }
          if (kind(to) === goal) {
            if (DC(p) || opts.caps) found.push(step)
          } else if (kind(to) === "signal" && DC(p)) next.push(step)
        }
      }
      if (found.length) return found.sort((a, b) => Number(!DC(c.parts.get(a.links.at(-1)!.id)!)) - Number(!DC(c.parts.get(b.links.at(-1)!.id)!)))[0]
      level = next.slice(0, 60)
    }
    return null
  }
  const take = (links: Link[]) => links.forEach((l) => used.add(l.id))
  const flipped = (way: { links: Link[]; nets: string[] }) => ({ links: [...way.links].reverse().map((l) => ({ ...l, rev: !l.rev })), nets: [...way.nets].reverse() })
  const rankOfLinks = (links: Link[]) => Math.min(...links.map((l) => rankOf(l.id)))
  const addCol = (links: Link[], nets: string[]) => {
    take(links)
    const col: Col = { t: "col", links, nets, rank: rankOfLinks(links) }
    items.push(col)
    return col
  }

  // ── boxes: chips, op-amps, gates ──
  for (const p of parts) {
    const shape = shapeOf(p.kind)
    if (shape === "chip" || shape === "opamp" || shape === "gate") {
      used.add(p.id)
      items.push(body(p))
    }
  }

  // ── a series pass transistor lies in the supply line, its gate below ──
  for (const p of parts) {
    if (shapeOf(p.kind) !== "fet") continue
    const [g, d, s] = [netOf(p, "g"), netOf(p, "d"), netOf(p, "s")]
    if (d === null || s === null) continue
    const along = p.kind === "pmos" ? kind(d) === "power" : kind(s) === "power" || (kind(d) === "power" && kind(s) !== "ground" && !pathTo(s, "ground"))
    if (!along) continue
    used.add(p.id)
    // turned a quarter: drain left, source right, gate below; its line runs 14 above the centre, 10 on the grid
    items.push({ t: "body", id: p.id, w: 60, h: 40, rot: 270, rank: rankOf(p.id), pins: [{ name: "d", net: d, side: "left", dx: -40, dy: -10 }, { name: "s", net: s, side: "right", dx: 40, dy: -10 }, { name: "g", net: g, side: "bottom", dx: 0, dy: 40 }] })
  }

  // ── four diodes in a ring: two columns between the rails they make ──
  for (const [p1, p2] of pairs(twos.filter((p) => isOneWay(p.kind) && p.kind !== "led"))) {
    if (used.has(p1.id) || used.has(p2.id)) continue
    const [x, y] = [netOf(p1, "a")!, netOf(p2, "a")!]
    const plus = netOf(p1, "k")!
    if (plus !== netOf(p2, "k") || x === y || !signal(x) || !signal(y)) continue
    const low = (at: string) => twos.find((q) => !used.has(q.id) && q !== p1 && q !== p2 && isOneWay(q.kind) && netOf(q, "k") === at)
    const [q1, q2] = [low(x), low(y)]
    if (!q1 || !q2 || netOf(q1, "a") !== netOf(q2, "a")) continue
    const minus = netOf(q1, "a")!
    if (kind(plus) === "power") wired.add(plus)
    addCol([{ id: p1.id, rev: true }, { id: q1.id, rev: true }], [plus, x, minus])
    addCol([{ id: p2.id, rev: true }, { id: q2.id, rev: true }], [plus, y, minus])
  }

  // ── transistors and potentiometers, each with what stands above and below it ──
  for (const p of parts) {
    const shape = shapeOf(p.kind)
    if (used.has(p.id) || (shape !== "bjt" && shape !== "fet" && shape !== "pot")) continue
    const [topPin, sidePin, lowPin] = shape === "pot" ? ["1", "w", "2"] : { npn: ["c", "b", "e"], pnp: ["e", "b", "c"], nmos: ["d", "g", "s"], pmos: ["s", "g", "d"] }[p.kind as "npn"]
    const rev = shape === "pot" && netOf(p, "1") !== null && kind(netOf(p, "1")!) === "ground"
    const [top, low] = rev ? [netOf(p, lowPin), netOf(p, topPin)] : [netOf(p, topPin), netOf(p, lowPin)]
    used.add(p.id)
    const up = signal(top) ? pathTo(top, "power") : null
    if (up) take(up.links)
    const down = signal(low) ? pathTo(low, "ground") : null
    if (down) take(down.links)
    const above = up && flipped(up)
    items.push({
      t: "col",
      links: [...(above?.links ?? []), { id: p.id, rev, tri: { net: netOf(p, sidePin), pin: sidePin, side: shape === "pot" ? "right" : "left" } }, ...(down?.links ?? [])],
      nets: [...(above?.nets ?? [top ?? ""]), ...(down?.nets ?? [low ?? ""])],
      rank: Math.min(rankOf(p.id), ...(above ? [rankOfLinks(above.links)] : []), ...(down ? [rankOfLinks(down.links)] : [])),
    })
  }

  // ── parts in the supply line itself: a fuse, a diode against reversed supply ──
  const supplies = (name: string) => kind(name) === "power" || net(name).role === "input" || (here.get(name) ?? []).some((q) => q.part.word.startsWith("con") || q.part.word === "usb" || q.part.kind === "battery")
  for (const p of twos) {
    if (used.has(p.id) || !["fuse", "diode", "schottky", "inductor"].includes(p.kind)) continue
    let [from, to] = ends(p)
    if (!isOneWay(p.kind) && kind(from) === "power" && kind(to) !== "power") [from, to] = [to, from]
    if (kind(from) === "ground" || kind(to) === "ground" || !supplies(from) || !(kind(to) === "power" || (kind(from) === "power" && isOneWay(p.kind)))) continue
    take([link(p, from)])
    items.push({ t: "row", links: [link(p, from)], nets: [from, to], rank: rankOf(p.id) })
    for (const name of [from, to]) if (kind(name) === "power") wired.add(name)
  }

  // ── supply to ground, straight down ──
  for (const p of twos) {
    if (used.has(p.id)) continue
    const top = ends(p).find((n) => kind(n) === "power")
    if (!top) continue
    const low = other(p, top)
    if (kind(low) === "ground") addCol([link(p, top)], [top, low])
    else if (kind(low) === "signal" && DC(p)) {
      const down = pathThrough(p, top, low)
      if (down) addCol(down.links, down.nets)
    }
  }
  function pathThrough(p: Part, top: string, low: string) {
    used.add(p.id)
    const down = pathTo(low, "ground", { caps: true })
    used.delete(p.id)
    return down && { links: [link(p, top), ...down.links], nets: [top, ...down.nets] }
  }

  // ── a chain of parts between two nets that branch or end: through nets that join just two of them ──
  function chain(p: Part) {
    used.add(p.id)
    const grow = (from: string) => {
      const out: { links: Link[]; nets: string[] } = { links: [], nets: [] }
      for (let at = from; signal(at) && degree(at) === 2; ) {
        const [q] = free(at)
        if (!q) break
        used.add(q.id)
        out.links.push(link(q, at))
        at = other(q, at)
        out.nets.push(at)
      }
      return out
    }
    const [a, b] = ends(p)
    const right = grow(b)
    const left = flipped(grow(a))
    return { links: [...left.links, { id: p.id, rev: false }, ...right.links], nets: [...left.nets, a, b, ...right.nets] }
  }
  const beside: Col[] = []
  for (const p of twos) {
    if (used.has(p.id)) continue
    let way = chain(p)
    const first = way.nets[0]
    const last = way.nets.at(-1)!
    if (kind(last) === "power" || (kind(first) === "ground" && kind(last) !== "ground")) way = flipped(way)
    const [from, to] = [way.nets[0], way.nets.at(-1)!]
    const n = way.links.length
    if (kind(from) === "power") addCol(way.links, way.nets)
    else if (kind(to) === "ground") {
      // IN → R1 → LED → ground: along, and only the last part down
      const k = n > 1 && degree(from) <= 2 ? n - 1 : 0
      if (k) items.push({ t: "row", links: way.links.slice(0, k), nets: way.nets.slice(0, k + 1), rank: rankOfLinks(way.links.slice(0, k)) })
      addCol(way.links.slice(k), way.nets.slice(k))
    } else {
      const spot = besideBody(from, to)
      if (spot) beside.push(addCol(spot === "down" ? way.links : flipped(way).links, spot === "down" ? way.nets : flipped(way).nets))
      else items.push({ t: "row", links: way.links, nets: way.nets, rank: rankOfLinks(way.links) })
    }
  }
  /** Both ends on one chip, and not on opposite sides: the part stands beside it. */
  function besideBody(a: string, b: string): "down" | "up" | null {
    for (const it of items) {
      if (it.t !== "body" || shapeOf(c.parts.get(it.id)!.kind) === "opamp") continue
      const [pa, pb] = [it.pins.find((q) => q.net === a), it.pins.find((q) => q.net === b)]
      if (!pa || !pb || (pa.side !== pb.side && pa.side !== "bottom" && pb.side !== "bottom")) continue
      return pa.dy <= pb.dy ? "down" : "up"
    }
    return null
  }
  // what stands beside a chip goes on down to ground if there is a part for it
  for (const col of beside) {
    const low = col.nets.at(-1)!
    const next = items.find((i): i is Col => i.t === "col" && i !== col && i.nets[0] === low && kind(i.nets.at(-1)!) === "ground" && !i.links.some((l) => l.tri))
    if (!next) continue
    col.links.push(...next.links)
    col.nets.push(...next.nets.slice(1))
    items.splice(items.indexOf(next), 1)
  }

  // ── a supply that feeds a pin on a chip's side is a wire there, not a row of loose symbols ──
  for (const it of items) {
    if (it.t !== "body") continue
    for (const q of it.pins) if (q.net !== null && kind(q.net) === "power" && (q.side === "left" || q.side === "right" || (it.rot === 270 && q.side !== "bottom")) && (here.get(q.net)?.length ?? 0) > 1) wired.add(q.net)
  }
  for (const it of items) if (it.t === "body") tidyPins(it)
  matchPins(items.filter((i): i is Body => i.t === "body" && shapeOf(c.parts.get(i.id)!.kind) === "chip"))

  /** Two chips wired to each other: the second takes the order of the first, so the wires between them don't cross. */
  function matchPins(chips: Body[]) {
    chips.forEach((b, k) => {
      for (const a of chips.slice(0, k)) {
        const shared = (x: Body, y: Body) => x.pins.filter((q) => (q.side === "left" || q.side === "right") && signal(q.net) && y.pins.some((o) => o.net === q.net && (o.side === "left" || o.side === "right")))
        const mine = shared(b, a)
        if (mine.length < 2) continue
        const order = shared(a, b).map((q) => q.net)
        const slots = mine.map((q) => b.pins.indexOf(q))
        const sorted = [...mine].sort((p, q) => order.indexOf(p.net) - order.indexOf(q.net))
        slots.forEach((at, i) => (b.pins[at] = sorted[i]))
        size(b, c.parts.get(b.id)!)
        return
      }
    })
  }

  /** Reorder a chip's side pins to follow the column they connect to, and bring them to one side. */
  function tidyPins(b: Body) {
    if (shapeOf(c.parts.get(b.id)!.kind) !== "chip") return
    for (const it of items) {
      if (it.t !== "col") continue
      const shared = b.pins.filter((q) => (q.side === "left" || q.side === "right") && signal(q.net) && it.nets.includes(q.net))
      if (new Set(shared.map((q) => q.net)).size < 2) continue
      const side = shared.filter((q) => q.side === "right").length > shared.length / 2 ? "right" : "left"
      shared.forEach((q) => (q.side = side))
      const at = (q: { net: string | null }) => it.nets.indexOf(q.net ?? "")
      const slots = shared.map((q) => b.pins.indexOf(q))
      const sorted = [...shared].sort((p, q) => at(p) - at(q))
      slots.forEach((slot, k) => (b.pins[slot] = sorted[k]))
    }
    size(b, c.parts.get(b.id)!)
  }

  function body(p: Part): Body {
    const b: Body = { t: "body", id: p.id, w: 0, h: 0, rot: 0, rank: rankOf(p.id) + 0.5, pins: [] }
    const shape = shapeOf(p.kind)
    if (shape === "opamp") {
      const top = variant.plusTop ? "in+" : "in-"
      b.w = 64
      b.h = 64
      for (const q of p.pins) {
        if (q.name === "out") b.pins.push({ name: q.name, net: q.net, side: "right", dx: 50, dy: 0 })
        else if (q.name === "v+" || q.name === "v-") b.pins.push({ name: q.name, net: q.net, side: q.name === "v+" ? "top" : "bottom", dx: 0, dy: q.name === "v+" ? -40 : 40 })
        else b.pins.push({ name: q.name, net: q.net, side: "left", dx: -40, dy: q.name === top ? -20 : 20 })
      }
      return b
    }
    if (shape === "gate") {
      b.w = 56
      b.h = 40
      const single = p.pins.filter((q) => q.name !== "out").length < 2
      for (const q of p.pins) b.pins.push(q.name === "out" ? { name: "out", net: q.net, side: "right", dx: 40, dy: 0 } : { name: q.name, net: q.net, side: "left", dx: -40, dy: single ? 0 : q.name === "a" ? -10 : 10 })
      return b
    }
    const loose: Body["pins"] = []
    const conn = /^(con|usb|header)/.test(p.word)
    for (const q of p.pins) {
      const k = q.net === null ? "signal" : kind(q.net)
      const through = /^(v?in|vi|v?out|vo|sw|fb|adj)\d*$/i.test(q.name)
      const side: Side | null =
        k === "ground" && !(conn && p.pins.length < 3) ? "bottom" : k === "power" && !through && !conn ? "top" : q.side ? q.side : conn ? "right" : /^(v?out|vo|q|y|do|sw|ro)\d*$/i.test(q.name) ? "right" : /^(v?in|vi|di|en|adj|a)\d*$/i.test(q.name) ? "left" : null
      const pin = { name: q.name, net: q.net, side: side ?? "left", dx: 0, dy: 0 }
      b.pins.push(pin)
      if (!side) loose.push(pin)
    }
    // pins nobody placed: a few all go to one side, many are shared out in the order written
    const half = loose.length > 3 ? Math.ceil(loose.length / 2) : loose.length
    loose.forEach((q, i) => (q.side = i < half !== Boolean(variant.mirror) ? "left" : "right"))
    if (variant.swap === p.id) for (const q of b.pins) q.side = q.side === "left" ? "right" : q.side === "right" ? "left" : q.side
    size(b, p)
    return b
  }

  function size(b: Body, p: Part) {
    const on = (s: Side) => b.pins.filter((q) => q.side === s)
    const [l, r, t, o] = [on("left"), on("right"), on("top"), on("bottom")]
    const pitch = variant.airy && Math.max(l.length, r.length) <= 4 ? 40 : 20
    const name = Math.max(...labelLines(p).map((l) => textWidth(l)), 0)
    const inner = 2 * Math.max(0, ...[...l, ...r].map((q) => textWidth(q.name, 12))) + name + 36
    const across = 40 * Math.max(t.length, o.length) + 10
    b.w = Math.ceil(Math.max(80, inner, across, ...[t, o].map((s) => s.reduce((n, q) => n + textWidth(q.name, 12) + 14, 0))) / 20) * 20
    b.h = Math.ceil(Math.max(60, pitch * (Math.max(l.length, r.length) + (pitch === 40 ? 0 : 1)) + (t.length ? 20 : 0) + (o.length ? 20 : 0)) / 20) * 20
    const shift = (t.length ? 10 : 0) - (o.length ? 10 : 0)
    for (const side of [l, r]) side.forEach((q, i) => ((q.dx = q.side === "left" ? -b.w / 2 - G : b.w / 2 + G), (q.dy = Math.round(((i - (side.length - 1) / 2) * pitch + shift) / G) * G)))
    for (const side of [t, o]) side.forEach((q, i) => ((q.dx = Math.round(((i - (side.length - 1) / 2) * 40) / G) * G), (q.dy = q.side === "top" ? -b.h / 2 - G : b.h / 2 + G)))
  }

  // ── left to right: who drives whom ──
  const after = new Map<Item, Set<Item>>(items.map((i) => [i, new Set()]))
  const leads = (a: Item, b: Item, seen = new Set<Item>()): boolean => a === b || (!seen.has(a) && (seen.add(a), [...after.get(a)!].some((n) => leads(n, b, seen))))
  const before = (a: Item, b: Item) => a !== b && !leads(b, a) && after.get(a)!.add(b)
  const wire = (name: string | null): name is string => name !== null && name !== "" && (kind(name) === "signal" || wired.has(name))
  const cols = items.filter((i): i is Col => i.t === "col")
  const bodies = items.filter((i): i is Body => i.t === "body")
  const rows = items.filter((i): i is Row => i.t === "row")
  const sideOf = (b: Body, name: string) => b.pins.find((q) => q.net === name)?.side
  const taps = (col: Col) => col.links.filter((l) => l.tri && wire(l.tri.net)).map((l) => l.tri!)
  for (const b of bodies) {
    for (const col of cols) {
      for (const name of new Set(col.nets)) {
        const s = wire(name) && sideOf(b, name)
        if (s) (s === "right" || (s === "bottom" && b.rot === 270)) ? before(b, col) : before(col, b)
      }
      for (const tap of taps(col)) if (sideOf(b, tap.net!)) tap.side === "left" ? before(b, col) : before(col, b)
    }
    for (const d of bodies) for (const q of b.pins) if (b !== d && q.side === "right" && wire(q.net) && sideOf(d, q.net) === "left") before(b, d)
  }
  for (const col of cols) for (const tap of taps(col)) for (const o of cols) if (o !== col && (o.nets.includes(tap.net!) || (tap.side === "right" && taps(o).some((t) => t.net === tap.net && t.side === "left")))) tap.side === "left" ? before(o, col) : before(col, o)
  const touching = (i: Item, name: string) => (i.t === "col" ? i.nets.includes(name) || taps(i).some((t) => t.net === name) : i.t === "body" ? i.pins.some((q) => q.net === name) : false)
  /** A row may only leave a body on its right, and only arrive at a base or an input from the left. */
  const givesRight = (i: Item, name: string) => (i.t === "body" ? sideOf(i, name) === "right" : i.t === "col" && (i.nets.includes(name) || taps(i).some((t) => t.net === name && t.side === "right")))
  for (const r of rows) {
    const [a, b] = [r.nets[0], r.nets.at(-1)!]
    const froms = items.filter((i) => i !== r && i.t !== "row" && touching(i, a))
    const tos = items.filter((i) => i !== r && i.t !== "row" && touching(i, b))
    const same = froms.find((i): i is Body => i.t === "body" && tos.includes(i))
    if (same) {
      r.over = same
      if (sideOf(same, a) === "right") turn(r)
      continue
    }
    if (froms.some((i) => !givesRight(i, a)) && !tos.some((i) => !givesRight(i, b))) {
      turn(r)
      tos.forEach((i) => before(i, r))
      froms.forEach((i) => before(r, i))
    } else if (froms.some((x) => tos.some((y) => leads(y, x)))) {
      turn(r)
      tos.forEach((i) => before(i, r))
      froms.forEach((i) => before(r, i))
    } else {
      // IN comes from the left, OUT leaves on the right
      if ((c.nets.get(b)!.role === "input" || c.nets.get(a)!.role === "output") && !froms.length !== !tos.length) {
        turn(r)
        tos.forEach((i) => before(i, r))
        froms.forEach((i) => before(r, i))
      } else {
        froms.forEach((i) => before(i, r))
        tos.forEach((i) => before(r, i))
      }
    }
  }
  for (const r of rows) for (const s of rows) if (r !== s && !r.over && !s.over && r.nets.at(-1) === s.nets[0]) before(r, s)
  function turn(r: Row) {
    const f = flipped(r)
    r.links = f.links
    r.nets = f.nets
  }

  const flow = items.filter((i) => !(i.t === "row" && i.over))
  const line: Item[] = []
  const waiting = new Set(flow)
  while (waiting.size) {
    const ready = [...waiting].filter((i) => ![...waiting].some((j) => j !== i && after.get(j)!.has(i)))
    const next = (ready.length ? ready : [...waiting]).sort((x, y) => x.rank - y.rank)[0]
    line.push(next)
    waiting.delete(next)
  }
  // rows that all run into one point (the inputs of a summing amplifier) stand one above the other
  const lifted = new Map<Row, { with: Row; n: number }>()
  const loners = line.filter((i): i is Row => i.t === "row" && !items.some((j) => j !== i && (j.t === "row" ? j.nets.at(-1) === i.nets[0] || j.nets[0] === i.nets[0] : touching(j, i.nets[0]))))
  for (const r of loners) {
    const lead = loners.find((o) => o !== r && !lifted.has(o) && o.nets.at(-1) === r.nets.at(-1) && line.indexOf(o) < line.indexOf(r))
    if (lead) lifted.set(r, { with: lead, n: 1 + [...lifted.values()].filter((l) => l.with === lead).length })
  }

  const across = new Map<Item, number>()
  const snap = (v: number) => Math.ceil(v / G) * G
  let x = 0
  const wide = (id: string) => Math.max(20, ...labelLines(c.parts.get(id)!).map((l) => textWidth(l)))
  const rowStep = (id: string) => Math.max(STEP, Math.ceil((wide(id) + 14) / 20) * 20)
  for (const i of line) {
    const group = i.t === "row" ? lifted.get(i) : undefined
    if (group) {
      across.set(i, across.get(group.with)!)
      continue
    }
    if (i.t === "col") {
      const leftTap = i.links.some((l) => l.tri?.side === "left")
      const rightTap = i.links.some((l) => l.tri?.side === "right")
      x = snap(x + (leftTap ? 70 : rightTap ? 30 + Math.max(...i.links.filter((l) => l.tri).map((l) => wide(l.id))) : 30))
      across.set(i, x)
      const right = Math.max(rightTap ? 40 : 0, ...i.links.filter((l) => l.tri?.side !== "right").map((l) => (c.parts.get(l.id)!.kind === "led" ? 28 : 20) + wide(l.id)), ...i.nets.filter((n) => !signal(n)).map((n) => textWidth(n) / 2))
      x += right + 14
    } else if (i.t === "body") {
      // room for the names of nets that go on elsewhere
      const names = (side: Side) => Math.max(0, ...i.pins.filter((q) => q.side === side && q.net !== null && q.net !== "" && (tagged(q.net) || degree(q.net) < 2)).map((q) => textWidth(q.net!) + 24))
      x = snap(x + 40 + i.w / 2 + names("left"))
      across.set(i, x)
      x += i.w / 2 + Math.max(50, 24 + names("right"))
    } else {
      x = snap(x + 20)
      across.set(i, x)
      x += i.links.reduce((n, l) => n + rowStep(l.id), 0) + 10
    }
  }

  // ── top to bottom: a shared net at one height ──
  const height = new Map<Item, number>()
  /** How far below the item's own zero it has this net. */
  const level = (i: Item, name: string): number | undefined => {
    if (i.t === "row") return i.nets[0] === name || i.nets.at(-1) === name ? 0 : undefined
    if (i.t === "body") return i.pins.find((q) => q.net === name)?.dy
    const k = i.nets.indexOf(name)
    if (k >= 0) return k * STEP
    const t = i.links.findIndex((l) => l.tri?.net === name)
    return t >= 0 ? t * STEP + STEP / 2 : undefined
  }
  const netsOf = (i: Item) => (i.t === "col" ? [...i.nets, ...taps(i).map((t) => t.net!)] : i.t === "row" ? [i.nets[0], i.nets.at(-1)!] : i.pins.map((q) => q.net)).filter(wire)
  const weight = (i: Item) => (i.t === "col" ? i.links.length + (i.links.some((l) => l.tri) ? 0.5 : 0) : i.t === "body" ? 1.8 : 0)
  const order = [...line].sort((p, q) => weight(q) - weight(p) || p.rank - q.rank)
  while (height.size < line.length) {
    let pick: { i: Item; y: number; score: number } | null = null
    for (const i of order) {
      if (height.has(i)) continue
      for (const j of order) {
        if (!height.has(j)) continue
        for (const name of netsOf(i)) {
          const [li, lj] = [level(i, name), level(j, name)]
          if (li === undefined || lj === undefined) continue
          // rows last (they fit anywhere), and near neighbours first
          const score = weight(i) * 10 - Math.abs(across.get(i)! - across.get(j)!) / 200 - (kind(name) === "power" ? 4 : 0)
          if (!pick || score > pick.score) pick = { i, y: height.get(j)! + lj - li, score }
        }
      }
    }
    if (pick) height.set(pick.i, Math.round(pick.y / G) * G)
    else height.set(order.find((i) => !height.has(i))!, 0)
  }

  for (const [r, l] of lifted) height.set(r, height.get(l.with)! - 60 * l.n)

  // ── coordinates ──
  const out: Placement = { parts: [], leads: [], points: new Map(), rails: [], wired, open: [] }
  const point = (name: string, x: number, y: number) => {
    const list = out.points.get(name) ?? []
    if (!list.some((p) => p[0] === x && p[1] === y)) list.push([x, y])
    out.points.set(name, list)
  }
  /** A pin's end: joined by wire, or given its own supply or ground symbol. */
  const end = (name: string | null, x: number, y: number, down = false) => {
    if (name === null || name === "") out.open.push({ x, y })
    else if (wire(name)) point(name, x, y)
    else out.rails.push({ net: name, x, y, ground: kind(name) === "ground", down: down && kind(name) === "power" })
  }
  const lead = (name: string | null, a: Pt, b: Pt) => {
    if (name !== null && name !== "" && (a[0] !== b[0] || a[1] !== b[1])) out.leads.push({ net: name, a, b })
  }
  for (const i of line) {
    const y0 = height.get(i)!
    const x0 = across.get(i)!
    if (i.t === "col") {
      i.links.forEach((l, k) => {
        const part = c.parts.get(l.id)!
        const y = y0 + k * STEP + STEP / 2
        const [above, below] = [i.nets[k], i.nets[k + 1]]
        if (l.tri && shapeOf(part.kind) !== "pot") {
          const flip = part.kind === "pnp" || part.kind === "pmos"
          const names = { npn: ["c", "e"], pnp: ["e", "c"], nmos: ["d", "s"], pmos: ["s", "d"] }[part.kind as "npn"]
          out.parts.push({ part, x: x0 - 14, y, rot: 0, flip, label: "right", box: [x0 - 32, y - 26, 38, 52], pins: [{ name: l.tri.pin, net: l.tri.net, x: x0 - 50, y, side: "left" }, { name: names[0], net: above || null, x: x0, y: y - 30, side: "top" }, { name: names[1], net: below || null, x: x0, y: y + 30, side: "bottom" }] })
          lead(l.tri.net, [x0 - 50, y], [x0 - 44, y])
          end(l.tri.net, x0 - 50, y)
        } else {
          const rot: Rot = l.rev ? 270 : 90
          const [n1, n2] = part.pins.length > 1 && shapeOf(part.kind) !== "pot" ? [part.pins[0].name, part.pins[1].name] : ["1", "2"]
          const pins: PlacedPin[] = [{ name: l.rev ? n2 : n1, net: above || null, x: x0, y: y - 30, side: "top" }, { name: l.rev ? n1 : n2, net: below || null, x: x0, y: y + 30, side: "bottom" }]
          if (l.tri) {
            // the wiper points right with pin 1 on top; upside down it would point left, so the part is mirrored instead
            pins.push({ name: "w", net: l.tri.net, x: x0 + 30, y, side: "right" })
            lead(l.tri.net, [x0 + 30, y], [x0 + 26, y])
            end(l.tri.net, x0 + 30, y)
          }
          out.parts.push({ part, x: x0, y, rot: l.tri ? 90 : rot, label: l.tri ? "left" : "right", box: [x0 - 13, y - 27, l.tri ? 36 : 26, 54], pins })
        }
      })
      i.nets.forEach((name, k) => {
        const y = y0 + k * STEP
        if (k > 0) lead(name, [x0, y - G], [x0, y])
        if (k < i.nets.length - 1) lead(name, [x0, y], [x0, y + G])
        end(name || null, x0, y, k > 0 && k === i.nets.length - 1)
      })
    } else if (i.t === "body") bodyAt(i, x0, y0)
    else rowAt(i, x0, y0)
  }
  const stacked = new Map<Body, number>()
  for (const r of rows) {
    if (!r.over) continue
    const n = stacked.get(r.over) ?? 0
    stacked.set(r.over, n + 1)
    const length = r.links.reduce((s, l) => s + rowStep(l.id), 0)
    const top = r.over.pins.some((q) => q.side === "top" && q.net !== null) ? 40 : 0
    rowAt(r, Math.round((across.get(r.over)! - length / 2) / G) * G, Math.round((height.get(r.over)! - r.over.h / 2 - 38 - top - n * 50) / G) * G)
  }
  return out

  function rowAt(r: Row, x: number, y: number) {
    end(r.nets[0], x, y)
    r.links.forEach((l, k) => {
      const part = c.parts.get(l.id)!
      const w = rowStep(l.id)
      const cx = x + w / 2
      const [n1, n2] = [part.pins[0].name, part.pins[1].name]
      out.parts.push({ part, x: cx, y, rot: l.rev ? 180 : 0, label: "top", box: [cx - 27, y - 13, 54, 26], pins: [{ name: l.rev ? n2 : n1, net: r.nets[k], x: cx - 30, y, side: "left" }, { name: l.rev ? n1 : n2, net: r.nets[k + 1], x: cx + 30, y, side: "right" }] })
      lead(r.nets[k], [x, y], [cx - 30, y])
      lead(r.nets[k + 1], [cx + 30, y], [x + w, y])
      x += w
      if (k < r.links.length - 1) point(r.nets[k + 1], x, y)
      else end(r.nets[k + 1], x, y)
    })
  }

  function bodyAt(b: Body, x: number, y: number) {
    const part = c.parts.get(b.id)!
    const pins = b.pins.map((q): PlacedPin => ({ name: q.name, net: q.net, side: q.side, x: x + q.dx, y: y + q.dy }))
    const shape = shapeOf(part.kind)
    out.parts.push({
      part,
      x,
      y: shape === "fet" ? y + 4 : y,
      rot: b.rot,
      w: shape === "chip" ? b.w : undefined,
      h: shape === "chip" ? b.h : undefined,
      label: shape === "chip" ? "top" : shape === "fet" ? "top" : "bottom",
      box: shape === "fet" ? [x - 26, y - 22, 52, 46] : [x - b.w / 2, y - b.h / 2, b.w, b.h],
      pins,
    })
    for (const q of pins) {
      if (q.net !== null && signal(q.net) && degree(q.net) < 2) out.open.push({ x: q.x, y: q.y })
      if (shape === "fet") lead(q.net, [q.x, q.y], q.name === "g" ? [q.x, y + 34] : [q.name === "d" ? x - 30 : x + 30, q.y])
      if (q.net === null) out.open.push({ x: q.x, y: q.y })
      else end(q.net, q.x, q.y, q.side === "bottom")
    }
  }
}

function pairs<T>(list: T[]): [T, T][] {
  return list.flatMap((a, i) => list.slice(i + 1).map((b): [T, T] => [a, b]))
}
