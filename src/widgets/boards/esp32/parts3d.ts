import { CylinderGeometry, Group, Mesh } from "three"
import { MATERIAL } from "../three/palette"
import { box, cylinder, marked, metal, plastic } from "../three/parts"
import { markingTexture } from "../three/surface"

/*
 * The DevKitC's own part models, for the `custom` part kind. Each builds in the part's own frame: origin at
 * its centre on the board surface, y up, package x along x, package y along −z. Sizes are from the parts'
 * datasheets; where the layout fixes a position (the module's pads, the USB socket's outline, the switch
 * outline, the land pattern a lead has to reach), the layout wins.
 */

/** Pad positions of the module, in its own frame: 14 down each long side, 10 across the bottom end. */
const SIDE_PADS = Array.from({ length: 14 }, (_, i) => 5.25 - i * 1.27)
const END_PADS = Array.from({ length: 10 }, (_, i) => -5.71 + i * 1.27)

/**
 * D2, ESP32-WROOM-32E: an 18 × 25.5 mm module, 3.1 mm tall. A 0.8 mm black PCB with gold castellations at
 * its pads; the tinned shield can over the chip, crystal and flash, etched with the module's name; and at
 * the far end (package +y) the bare PCB with the antenna's meander under its solder mask. Only the overall
 * size is the datasheet's; the shield's outline and the meander's shape are approximate.
 */
export function wroom32e() {
  const g = new Group()
  const pcb = 0.8
  g.add(box(18, pcb, 25.5, plastic(MATERIAL.module)))
  // castellations: half-holes plated gold on the module's edges
  const gold = metal(MATERIAL.gold)
  for (const y of SIDE_PADS) g.add(box(0.12, pcb, 0.9, gold, -9.0, pcb / 2, -y), box(0.12, pcb, 0.9, gold, 9.0, pcb / 2, -y))
  for (const x of END_PADS) g.add(box(0.9, pcb, 0.12, gold, x, pcb / 2, 12.75))
  // the shield: from just short of the bottom end to where the antenna's keep-out starts
  const shield = { l: 16.8, w: 18.0, y0: -12.1 }
  const can = metal(MATERIAL.tin)
  const top = metal("#ffffff") // design-allow: white, so the etched texture shows its own colours
  top.map = markingTexture(["ESP32-WROOM-32E"], shield.l, shield.w, "#6c7176", MATERIAL.tin) // design-allow: laser etching on the tinned can
  const h = 3.1 - pcb
  g.add(box(shield.l, h, shield.w, [can, can, top, can, can, can], 0, pcb + h / 2, -(shield.y0 + shield.w / 2)))
  // the antenna: a meandered copper line under black mask, a shade lighter than the bare board
  const trace = plastic("#2a2c30") // design-allow: copper seen through the module's black solder mask
  const at = (x1: number, y1: number, x2: number, y2: number) => {
    const len = Math.hypot(x2 - x1, y2 - y1)
    const seg = box(Math.abs(x2 - x1) > 0.01 ? len + 0.5 : 0.5, 0.03, Math.abs(y2 - y1) > 0.01 ? len + 0.5 : 0.5, trace, (x1 + x2) / 2, pcb + 0.015, -(y1 + y2) / 2)
    g.add(seg)
  }
  // feed up from the shield, along the top, then down and up across the width
  const lo = 8.2
  const hi = 11.9
  at(-6.6, 6.2, -6.6, hi)
  at(-6.6, hi, -3.8, hi)
  let x = -3.8
  let down = true
  while (x < 7.2) {
    at(x, down ? hi : lo, x, down ? lo : hi)
    at(x, down ? lo : hi, x + 1.6, down ? lo : hi)
    x += 1.6
    down = !down
  }
  at(-7.6, 6.2, -7.6, 9.6) // the short ground stub beside the feed
  return g
}

interface Lead {
  /** Position along the package's x. */
  x: number
  width: number
}

/**
 * A gull-wing package: a body l × w × h raised 0.1 mm off the board, leads out of its −y side (`bottom`) and
 * +y side (`top`), each reaching `reach` mm out of the body to land on its pad.
 */
function gullwing(l: number, w: number, h: number, bottom: Lead[], top: Lead[], reach: number, marking?: string[]) {
  const g = new Group()
  g.add(marked(l, h - 0.1, w, plastic(MATERIAL.epoxy), marking, 0.1 + (h - 0.1) / 2))
  const tin = metal(MATERIAL.tin)
  const lift = Math.min(h * 0.45, 0.6)
  for (const [leads, dir] of [
    [bottom, 1],
    [top, -1],
  ] as const) {
    for (const { x, width } of leads) {
      const edge = (dir * w) / 2
      // out of the body, down, and a foot on the pad
      g.add(box(width, 0.13, reach * 0.4, tin, x, lift, edge + (dir * reach * 0.2)))
      g.add(box(width, lift, 0.13, tin, x, lift / 2, edge + dir * reach * 0.4))
      g.add(box(width, 0.13, reach * 0.6, tin, x, 0.065, edge + dir * reach * 0.7))
    }
  }
  return g
}

/** U2, AMS1117-3.3 in SOT-223: a 6.5 × 3.5 × 1.6 mm body, three leads at 2.3 mm pitch, the wide tab opposite. */
export const sot223 = (marking?: string[]) => () =>
  gullwing(
    6.5,
    3.5,
    1.6,
    [-2.3, 0, 2.3].map((x) => ({ x, width: 0.7 })),
    [{ x: 0, width: 3.0 }],
    1.75,
    marking,
  )

/** Q1, Q2, SS8050 in SOT-23: a 2.9 × 1.3 × 1.0 mm body, pins 1 and 2 1.9 mm apart on one side, pin 3 opposite. */
export const sot23 = () =>
  gullwing(
    2.9,
    1.3,
    1.0,
    [-0.95, 0.95].map((x) => ({ x, width: 0.4 })),
    [{ x: 0, width: 0.4 }],
    0.55,
  )

/**
 * SW1, SW2: 3 × 4 mm SMD tactile switches (the silkscreen's outline), a terminal out of each 3 mm end onto
 * the pads 5 mm apart: a black base, a steel cover and a round black plunger, 2 mm tall in all. The layout
 * gives only the outline and the pads; the rest is a generic switch of that size.
 */
export function tact3x4() {
  const g = new Group()
  g.add(box(4.0, 1.2, 3.0, plastic(MATERIAL.plastic)))
  g.add(box(4.0, 0.15, 3.0, metal(MATERIAL.steel), 0, 1.2 + 0.075))
  const plunger = cylinder(0.8, 0.65, plastic(MATERIAL.plastic), 28)
  plunger.position.y = 1.35 + 0.325
  g.add(plunger)
  const tin = metal(MATERIAL.tin)
  for (const s of [-1, 1]) {
    g.add(box(0.15, 0.9, 1.4, tin, s * 2.08, 0.45))
    g.add(box(1.3, 0.13, 1.4, tin, s * 2.7, 0.065))
  }
  return g
}

/**
 * J1, the Micro USB socket, as its silkscreen outline draws it: a 7.4 mm wide steel shell, 6 mm deep, its
 * front lip 6.6 mm wide and 0.65 mm deeper (the shell's front sits just past the board edge), opening at
 * package +y. The height, 2.6 mm, is a typical Micro-B socket's: the layout doesn't give it.
 */
export function microUsb() {
  const g = new Group()
  const steel = metal(MATERIAL.steel)
  const h = 2.6
  // body from package y −3.335 to 2.685, lip on to 3.335
  g.add(box(7.4, h, 6.02, steel, 0, h / 2, 0.325))
  g.add(box(6.6, h, 0.65, steel, 0, h / 2, -3.01))
  // the opening and the tongue inside it
  const dark = plastic("#0b0b0c") // design-allow: inside of the connector
  g.add(box(6.0, 1.75, 0.04, dark, 0, h / 2, -3.34))
  g.add(box(3.6, 0.35, 0.05, plastic(MATERIAL.plastic), 0, h / 2 + 0.25, -3.36))
  return g
}

/**
 * J2, J3: 1 × 19 male headers mounted under the board (the part sits on the bottom face, so its +y points
 * down): a 2.5 mm plastic strip against the board, gold pins 6 mm below it for a breadboard, and their short
 * ends through the board with a solder joint on top.
 */
export function maleHeader(pins: number, board = 1.6) {
  const g = new Group()
  const pitch = 2.54
  const l = pins * pitch
  g.add(box(l, 2.5, 2.5, plastic(MATERIAL.plastic)))
  const gold = metal(MATERIAL.gold)
  const tin = metal(MATERIAL.tin)
  // short end 1.4 mm above the top face, long end 6 mm below the strip
  const above = board + 1.4
  const below = 2.5 + 6.0
  for (let i = 0; i < pins; i++) {
    const x = -l / 2 + pitch * (i + 0.5)
    g.add(box(0.64, above + below, 0.64, gold, x, (below - above) / 2))
    // the solder joint: a low cone around the pin on the top face
    const joint = new Mesh(new CylinderGeometry(0.42, 0.75, 0.55, 16), tin)
    joint.position.set(x, -board - 0.27, 0)
    joint.rotation.x = Math.PI
    g.add(joint)
  }
  return g
}
