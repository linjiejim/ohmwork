/*
 * A circuit description (docs/CIRCUIT.md) → parts, nets, blocks, steps, and what is wrong with it.
 *
 * The description says what connects to what, never where things go: a line per part, each pin with the name of
 * the net it is on. Nothing in it is code and nothing is trusted: names end up as text in an SVG, every number
 * here is bounded, and a line that can't be read is reported and skipped, so the rest is still drawn.
 */
import { isGroundName, isPlainName, isPowerName, isThrowaway, isOneWay, isTwo, KINDS, kindOf, pinOf, shapeOf, type Kind, type KindName } from "./parts.ts"

/** The whole drawing. More than this belongs in a real EDA tool. */
export const MAX_PARTS = 100
const MAX_LINES = 400
const MAX_LINE = 400
const MAX_FLOWS = 3

export type NetKind = "power" | "ground" | "signal"

export interface PinRef {
  part: string
  pin: string
}

export interface Part {
  id: string
  kind: KindName
  /** The word the description used for a chip-like part: "reg", "conn", "chip". */
  word: string
  value: string
  /** 「复位」: what the part is for, in quotes on its line. */
  note?: string
  /** In the order written. `net` is null for a pin left open on purpose (NC). */
  pins: { name: string; net: string | null; side?: "left" | "right" }[]
  block: number
  line: number
}

export interface Net {
  name: string
  kind: NetKind
  /** What the description declared it as. */
  role?: "power" | "input" | "output"
  pins: PinRef[]
  /** Worth its name on the drawing: declared, or named like something ("ADC", not "n1"). */
  shown: boolean
}

/** One stretch of a flow: through a part, from one of its pins to another; or along a net. */
export interface Hop {
  part: string
  from: string | null
  to: string | null
}

export interface Flow {
  /** The items as written, for the text version. */
  items: string[]
  hops: Hop[]
  /** The net between hop i and hop i + 1; before the first hop and after the last one when the flow starts or ends on a net. */
  nets: string[]
  /** It ends where it began. */
  loop: boolean
}

export interface Step {
  title: string
  text: string
  parts: string[]
  nets: string[]
  flows: Flow[]
}

export type ProblemCode =
  | "line"
  | "kind"
  | "pin"
  | "twice"
  | "short"
  | "open"
  | "alone"
  | "noled"
  | "many"
  | "empty"
  | "flow"
  | "focus"

export interface Problem {
  code: ProblemCode
  /** error: the drawing would say something the description can't mean. warn: drawn, and worth a second look. */
  level: "error" | "warn"
  line?: number
  /** What the message names: a part, a pin, a word. */
  args: string[]
}

export interface Circuit {
  title: string
  parts: Map<string, Part>
  nets: Map<string, Net>
  /** Titles, in order. One untitled block when the description has none. */
  blocks: { title: string; parts: string[] }[]
  steps: Step[]
  problems: Problem[]
  source: string
}

const ID = /^[A-Za-z][A-Za-z0-9_]{0,15}$/
/** `pin:net`, where a pin may be called D+, IN-, CC1/2 and a net 5V, USB_D+, 3V3. */
const PAIR = /^([^\s:|"]{1,24}):([^\s:|"]{1,24})$/

const isChip = (kind: KindName) => shapeOf(kind) === "chip"

export function parseCircuit(source: string): Circuit {
  const parts = new Map<string, Part>()
  const nets = new Map<string, Net>()
  const roles = new Map<string, "power" | "input" | "output">()
  const blocks: Circuit["blocks"] = []
  const rawSteps: { title: string; focus: string[]; text: string; flows: { items: string[]; line: number }[]; line: number }[] = []
  const problems: Problem[] = []
  const say = (code: ProblemCode, level: Problem["level"], line: number | undefined, ...args: string[]) => {
    if (problems.length < 60) problems.push({ code, level, line, args })
  }
  let title = ""
  let block = -1

  // supplies and ground are matched without regard to case; other nets are not (btn and BTN can be two nodes)
  const spelled = new Map<string, string>()
  const netName = (word: string) => {
    if (/^(0v|vss)$/i.test(word)) return "GND"
    if (isGroundName(word)) return word.toUpperCase()
    if (!isPowerName(word)) return word
    const key = word.toLowerCase()
    if (!spelled.has(key)) spelled.set(key, word)
    return spelled.get(key)!
  }

  const lines = source.replace(/\r/g, "").split("\n").slice(0, MAX_LINES)
  lines.forEach((raw, i) => {
    const n = i + 1
    const line = raw.replace(/(^|\s)#.*$/, "").trim().slice(0, MAX_LINE)
    if (!line || line.startsWith("```")) return
    const [head = "", ...restWords] = line.split(/\s+/)
    const rest = line.slice(head.length).trim()
    switch (head.toLowerCase()) {
      case "circuit":
      case "title":
        title = rest.slice(0, 60)
        return
      case "net": {
        const [name, role] = restWords
        const r = role?.toLowerCase()
        if (!name) return say("line", "error", n, line)
        const key = netName(name)
        if (r === "power" || r === "input" || r === "output") roles.set(key, r)
        return
      }
      case "block":
        blocks.push({ title: rest.slice(0, 40), parts: [] })
        block = blocks.length - 1
        return
      case "step": {
        const m = rest.match(/^([^[\]:：]*)(?:\[([^\]]*)\])?\s*[:：]?\s*(.*)$/)
        if (m) rawSteps.push({ title: m[1].trim().slice(0, 40), focus: splitFocus(m[2] ?? ""), text: m[3].trim().slice(0, 300), flows: [], line: n })
        return
      }
      case "flow": {
        const items = rest.split(/\s*(?:>|→|->)\s*/).map((s) => s.trim()).filter(Boolean).slice(0, 24)
        const step = rawSteps.at(-1)
        if (!step || items.length < 2) return say("flow", "warn", n, rest)
        if (step.flows.length < MAX_FLOWS) step.flows.push({ items, line: n })
        return
      }
    }
    readPart(line, n)
  })

  function readPart(line: string, n: number) {
    const note = line.match(/"([^"]{0,40})"/)
    const words = line.replace(/"[^"]*"/g, " ").replace(/\|/g, " | ").trim().split(/\s+/)
    const [id = "", word = ""] = words
    const kind = kindOf(word)
    if (!ID.test(id) || words.length < 2) return say("line", "error", n, line.slice(0, 40))
    if (!kind) return say("kind", "error", n, id, word.slice(0, 20))
    if (parts.has(id)) return say("twice", "error", n, id)
    if (parts.size >= MAX_PARTS) {
      if (!problems.some((p) => p.code === "many")) say("many", "error", n, String(MAX_PARTS))
      return
    }
    if (block < 0) {
      blocks.push({ title: "", parts: [] })
      block = 0
    }
    const part: Part = { id, kind, word: word.toLowerCase(), value: "", note: note?.[1].trim() || undefined, pins: [], block, line: n }
    const value: string[] = []
    const bar = words.indexOf("|")
    for (let i = 2; i < words.length; i++) {
      const w = words[i]
      if (w === "|") continue
      const m = w.match(PAIR)
      if (!m) {
        if (!part.pins.length && value.length < 6) value.push(w)
        continue
      }
      const name = pinOf(kind, m[1])
      if (!name && isTwo(kind) && !KINDS[kind].pins.some((p) => p === "a") && words.filter((o) => PAIR.test(o)).length === 1) {
        // "SW1 button  RST:GND": a part with no polarity between two nets, said the short way
        part.pins.push({ name: "1", net: netName(m[1]) }, { name: "2", net: netName(m[2]) })
        continue
      }
      if (!name) {
        say("pin", "error", n, id, m[1], KINDS[kind].pins.join(" "))
        continue
      }
      if (part.pins.some((p) => p.name === name)) {
        // a chip may well have two pins of one name (two GND pads): one is enough when they are on one net
        const same = part.pins.find((p) => p.name === name)!
        if (same.net !== (/^nc$/i.test(m[2]) ? null : netName(m[2]))) say("twice", "error", n, `${id}.${name}`)
        continue
      }
      if (part.pins.length >= 48) break
      part.pins.push({ name, net: /^nc$/i.test(m[2]) ? null : netName(m[2]), side: isChip(kind) && bar > 0 ? (i < bar ? "left" : "right") : undefined })
    }
    part.value = value.join(" ").slice(0, 28)
    const k: Kind = KINDS[kind]
    const missing = k.pins.filter((p) => !k.optional?.includes(p) && !part.pins.some((q) => q.name === p))
    if (missing.length === k.pins.length && k.pins.length) return say("open", "error", n, id, k.pins.join(" "))
    if (missing.length) say("open", "error", n, id, missing.join(" "))
    if (isChip(kind) && !part.pins.length) return say("open", "error", n, id, "")
    if (isTwo(kind) && part.pins.length === 2 && part.pins[0].net !== null && part.pins[0].net === part.pins[1].net) say("short", "error", n, id)
    // pins in the kind's own order, so "first pin" means the same everywhere
    if (k.pins.length) part.pins.sort((a, b) => k.pins.indexOf(a.name) - k.pins.indexOf(b.name))
    parts.set(id, part)
    blocks[block].parts.push(id)
  }

  // ── nets ──
  for (const part of parts.values())
    for (const pin of part.pins) {
      if (pin.net === null) continue
      let net = nets.get(pin.net)
      if (!net) {
        const role = roles.get(pin.net)
        const kind: NetKind = isGroundName(pin.net) ? "ground" : role === "power" || (!role && isPowerName(pin.net)) ? "power" : "signal"
        nets.set(pin.net, (net = { name: pin.net, kind, role, pins: [], shown: kind !== "signal" || !!role || !(isThrowaway(pin.net) || isPlainName(pin.net)) }))
      }
      net.pins.push({ part: part.id, pin: pin.name })
    }
  // a pin alone on a net whose name differs from another's only in case: the same net, misspelt
  for (const net of [...nets.values()]) {
    if (net.kind !== "signal" || net.pins.length > 1 || net.role) continue
    const twin = [...nets.values()].find((n) => n !== net && n.name.toLowerCase() === net.name.toLowerCase())
    if (!twin) continue
    const { part, pin } = net.pins[0]
    if (parts.get(part)!.pins.some((p) => p.net === twin.name)) continue
    parts.get(part)!.pins.find((p) => p.name === pin)!.net = twin.name
    twin.pins.push(net.pins[0])
    nets.delete(net.name)
  }
  for (const net of nets.values()) {
    const only = net.pins[0]
    // one pin on a net nobody declared goes nowhere: usually a misspelt name
    // (a chip's pin with a name of its own, TXD or IO2, is a label: the drawing shows it, and that is all it is)
    if (net.kind === "signal" && net.pins.length === 1 && !net.role && !(isChip(parts.get(only.part)!.kind) && !isThrowaway(net.name))) say("alone", "warn", parts.get(only.part)!.line, `${only.part}.${only.pin}`, net.name)
  }
  if (!parts.size) say("empty", "error", undefined)
  checkLeds()

  /** An LED straight between two rails (or two such LEDs) has nothing to limit its current. */
  function checkLeds() {
    for (const p of parts.values()) {
      if (p.kind !== "led" || p.pins.length < 2) continue
      const rail = p.pins.every((q) => q.net !== null && nets.get(q.net)!.kind !== "signal")
      // a 12 V strip or a module is drawn as an LED and limits its own current
      if (rail && !/v|灯带|灯条|strip|模组|module/i.test(p.value + (p.note ?? ""))) say("noled", "warn", p.line, p.id)
    }
  }

  const rank = (net: string) => ({ signal: 0, power: 1, ground: 2 })[nets.get(net)!.kind]

  // ── steps ──
  const partId = new Map([...parts.keys()].map((id) => [id.toLowerCase(), id]))
  const netId = (word: string) => (nets.has(netName(word)) ? netName(word) : [...nets.keys()].find((n) => n.toLowerCase() === word.toLowerCase()))
  const steps = rawSteps.slice(0, 12).map((raw): Step => {
    const step: Step = { title: raw.title, text: raw.text, parts: [], nets: [], flows: [] }
    let words = raw.focus
    // a block's name may have spaces in it, so it is looked for in the whole list first
    for (const b of blocks) if (b.title && words.join(" ").includes(b.title)) {
      step.parts.push(...b.parts)
      words = words.join(" ").replace(b.title, " ").split(" ").filter(Boolean)
    }
    for (const w of words) {
      const p = partId.get(w.split(".")[0].toLowerCase())
      const net = netId(w)
      if (p) step.parts.push(p)
      else if (net) step.nets.push(net)
      else say("focus", "warn", raw.line, w)
    }
    step.parts = [...new Set(step.parts)]
    for (const f of raw.flows) {
      const flow = readFlow(f.items)
      if (flow) step.flows.push(flow)
      else say("flow", "warn", f.line, f.items.join(" > "))
    }
    return step
  })

  /**
   * The pins a flow goes through. Written as parts and nets only, so each part's way in is the pin on the net it
   * shares with the item before, its way out the pin on the net it shares with the item after. A diode is crossed
   * from anode to cathode, a transistor's base or gate is never a way out. The first route that fits is taken.
   */
  function readFlow(written: string[]): Flow | null {
    const items: ({ part: Part } | { net: string })[] = []
    for (const word of written) {
      // "Q1.C" is not the syntax, but it can only mean the part; written twice in a row (Q1.C > Q1.E) it is one crossing
      const part = parts.get(partId.get(word.split(".")[0].toLowerCase()) ?? "")
      const net = part ? undefined : netId(word)
      const last = items.at(-1)
      if (part) {
        if (!(last && "part" in last && last.part === part)) items.push({ part })
      } else if (net !== undefined) items.push({ net })
      else return null
    }
    const hops: Hop[] = []
    const between: string[] = []
    let steps = 0
    const pinsOn = (part: Part, net: string) => part.pins.filter((p) => p.net === net).map((p) => p.name)
    const walk = (i: number, on: string | null): boolean => {
      if (++steps > 4000) return false
      if (i === items.length) return true
      const item = items[i]
      if ("net" in item) {
        if (on !== null && on !== item.net) return false
        const next = walk(i + 1, item.net)
        return next
      }
      const { part } = item
      const ins = on === null ? [null] : pinsOn(part, on)
      for (const from of ins) {
        if (from !== null && !mayEnter(part, from)) continue
        if (i === items.length - 1) {
          hops.push({ part: part.id, from, to: null })
          return true
        }
        const after = items[i + 1]
        const want = "net" in after ? [after.net] : [...new Set(part.pins.map((p) => p.net).filter((n): n is string => n !== null && after.part.pins.some((q) => q.net === n)))]
        // signal nets before supplies: two chips always share GND, and that is hardly ever the path meant
        want.sort((a, b) => rank(a) - rank(b))
        for (const net of want)
          for (const to of pinsOn(part, net)) {
            if (to === from || !mayLeave(part, from, to)) continue
            hops.push({ part: part.id, from, to })
            between.push(net)
            if (walk(i + 1, net)) return true
            hops.pop()
            between.pop()
          }
      }
      return false
    }
    if (!walk(0, null) || !hops.length) return null
    const first = items[0]
    const last = items.at(-1)!
    const nets = ["net" in first ? first.net : "", ...between, "net" in last && !("net" in first && items.length === 1) ? last.net : ""]
    // `between` already holds the net a hop leaves on, so a closing net item repeats it
    if ("net" in last) nets.splice(nets.length - 2, 1)
    const loop = "part" in first && "part" in last ? first.part === last.part && items.length > 2 : "net" in first && "net" in last && first.net === last.net
    return { items: written, hops, nets, loop }
  }

  return { title, parts, nets, blocks: blocks.filter((b) => b.parts.length), steps, problems, source }
}

/** 「R1 Q1 USB 供电」, 「R1、Q1」, "R1, Q1": spaces and commas of either kind. */
const splitFocus = (s: string) => s.split(/[\s,，、]+/).filter(Boolean).slice(0, 40)

function mayEnter(part: Part, pin: string) {
  if (isOneWay(part.kind)) return pin === "a"
  if (shapeOf(part.kind) === "gate" || part.kind === "opamp") return pin !== "out"
  return true
}

function mayLeave(part: Part, from: string | null, to: string) {
  if (isOneWay(part.kind)) return to === "k"
  switch (part.kind) {
    case "npn":
      return to === "e" || (from === null && to === "c") || (from === "b" && to === "c")
    case "pnp":
      return (from === "e" || from === null) && to !== "e" ? true : from === "b" ? to === "c" : false
    case "nmos":
    case "pmos":
      // a body diode conducts the other way: a P-channel MOSFET against reversed supply is entered at its drain
      return to !== "g"
  }
  if (shapeOf(part.kind) === "gate" || part.kind === "opamp") return to === "out"
  return true
}

/** Does the description hold up well enough to draw? */
export const isBroken = (c: Circuit) => !c.parts.size || c.problems.some((p) => p.code === "many")
