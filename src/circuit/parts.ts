/*
 * The parts a circuit description can use: what each kind is called, which pins it has, and how a pin may be
 * spelled. Plain data with no React, so the parser and the layout run in tests and scripts.
 *
 * Two-terminal parts have a first and a second pin. For a polarized one the first is the positive side
 * (anode, +), the way src/lab/schematic.tsx draws it: terminal A on the left at rot 0.
 */

/** How a kind is laid out: a two-terminal part (a potentiometer adds a wiper), a transistor, or a block with pins on its sides. */
export type Shape = "two" | "pot" | "bjt" | "fet" | "opamp" | "gate" | "chip"

export interface Kind {
  shape: Shape
  /** Pin names as the drawing and the net list show them. Empty for a chip: it has the pins it is given. */
  pins: readonly string[]
  /** Pins that may be left out without a complaint (an op-amp's supply, an unused gate input). */
  optional?: readonly string[]
  /** Other spellings → pin name, lower case. */
  spell?: Readonly<Record<string, string>>
  /** Current goes from the first pin to the second only. */
  oneWay?: boolean
}

const PLAIN = { a: "1", b: "2", "+": "1", "-": "2", p1: "1", p2: "2", c1: "1", c2: "2", in: "1", out: "2" }
const ANODE = { "1": "a", "2": "k", "+": "a", "-": "k", c: "k", anode: "a", cathode: "k", p: "a", n: "k" }
const PLUS = { "1": "+", "2": "-", p: "+", n: "-", a: "+", k: "-", pos: "+", neg: "-", l: "+" }
const plain: Kind = { shape: "two", pins: ["1", "2"], spell: PLAIN }
const diode: Kind = { shape: "two", pins: ["a", "k"], spell: ANODE, oneWay: true }
const plus: Kind = { shape: "two", pins: ["+", "-"], spell: PLUS }
const bjt: Kind = { shape: "bjt", pins: ["b", "c", "e"], spell: { base: "b", collector: "c", emitter: "e" } }
const fet: Kind = { shape: "fet", pins: ["g", "d", "s"], spell: { gate: "g", drain: "d", source: "s", c: "d", e: "s" } }
const gate2: Kind = { shape: "gate", pins: ["a", "b", "out"], spell: { "1": "a", "2": "b", in1: "a", in2: "b", y: "out", q: "out", o: "out" } }
const gate1: Kind = { shape: "gate", pins: ["a", "out"], spell: { "1": "a", in: "a", y: "out", q: "out", o: "out", "2": "out" } }

export const KINDS = {
  resistor: plain,
  capacitor: plain,
  inductor: plain,
  crystal: plain,
  fuse: plain,
  switch: plain,
  button: plain,
  thermistor: plain,
  ldr: plain,
  lamp: plain,
  coil: plain,
  motor: { ...plain, spell: { ...PLAIN, m1: "1", m2: "2" } },
  buzzer: plus,
  electrolytic: plus,
  battery: plus,
  pot: { shape: "pot", pins: ["1", "2", "w"], spell: { a: "1", b: "2", wiper: "w", "3": "2" } },
  ac: plain,
  diode,
  schottky: diode,
  zener: { ...diode, oneWay: false },
  led: diode,
  photodiode: { ...diode, oneWay: false },
  npn: bjt,
  pnp: bjt,
  nmos: fet,
  pmos: fet,
  opamp: {
    shape: "opamp",
    pins: ["in+", "in-", "out", "v+", "v-"],
    optional: ["v+", "v-"],
    spell: { "+": "in+", "-": "in-", inp: "in+", inn: "in-", o: "out", output: "out", vcc: "v+", vdd: "v+", vs: "v+", vee: "v-", vss: "v-", gnd: "v-" },
  },
  and: gate2,
  or: gate2,
  nand: gate2,
  nor: gate2,
  xor: gate2,
  not: gate1,
  chip: { shape: "chip", pins: [] },
} as const satisfies Record<string, Kind>

export type KindName = keyof typeof KINDS

/** Names a model (or a reader) is likely to write for the kinds above. */
const ALIASES: Record<string, KindName> = {
  res: "resistor",
  cap: "capacitor",
  ecap: "electrolytic",
  relay: "coil",
  potentiometer: "pot",
  photoresistor: "ldr",
  ntc: "thermistor",
  ptc: "thermistor",
  xtal: "crystal",
  bulb: "lamp",
  comparator: "opamp",
  inverter: "not",
  buffer: "chip",
  ic: "chip",
  mcu: "chip",
  reg: "chip",
  regulator: "chip",
  ldo: "chip",
  module: "chip",
  sensor: "chip",
  conn: "chip",
  connector: "chip",
  header: "chip",
  usb: "chip",
  ferrite: "inductor",
  tvs: "zener",
  key: "button",
  pushbutton: "button",
  speaker: "buzzer",
  source: "battery",
  dc: "battery",
}

export function kindOf(word: string): KindName | undefined {
  const w = word.toLowerCase()
  return w in KINDS ? (w as KindName) : ALIASES[w]
}

/** The pin a spelling means, or undefined when the kind has no such pin. A chip takes any name as it is. */
export function pinOf(kind: KindName, word: string): string | undefined {
  const k: Kind = KINDS[kind]
  if (k.shape === "chip") return word
  const w = word.toLowerCase()
  return k.pins.includes(w) ? w : k.spell?.[w]
}

export const shapeOf = (kind: KindName): Shape => KINDS[kind].shape
export const isTwo = (kind: KindName) => KINDS[kind].shape === "two"
export const isOneWay = (kind: KindName) => (KINDS[kind] as Kind).oneWay === true

const GROUND = /^(gnd|agnd|dgnd|pgnd|vss|0v)$/i
const POWER = /^([+-]?\d+(\.\d+)?v\d*|\d+v\d+|v(cc|dd|bat|bus|ee|m|sys|aa|io)|avdd|avcc)$/i
export const isGroundName = (name: string) => GROUND.test(name)
export const isPowerName = (name: string) => POWER.test(name) && !isGroundName(name)

/** A net nobody named on purpose: n1, n2, net3, _x. Everything else is worth showing on the drawing. */
export const isThrowaway = (name: string) => /^(n|net|node|x|_)_?\d*$/i.test(name) || name.startsWith("_")

/** Names that only say which electrode a wire is on ("base", "gate", "led_a"): in the net list, not on the drawing. */
export const isPlainName = (name: string) => /^(base|gate|drain|source|emitter|collector|anode|cathode|coil|led|[abcdegk]|led_?[ak]?|[bcgk]|anod|coll?|em)_?\d*$/i.test(name)
