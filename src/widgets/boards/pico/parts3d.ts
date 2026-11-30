import { CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, Path, Shape } from "three"
import { MATERIAL } from "../three/palette"
import { box, metal, plastic } from "../three/parts"

/*
 * The Pico's own part models, for the `custom` part kind. Each builds in the part's own frame (origin at its
 * centre on the board surface, y up, package x along x, package y along −z), with the shapes and sizes of
 * Raspberry Pi's STEP model (Pico-R3.step), where the BOM's datasheet sizes agree with it. The model is an
 * envelope model: no pins under the packages, no pin-1 marks, no markings, so neither are these.
 */

/** A leadless package (DFN, USON, the SOT-523 body as modelled): a plain epoxy block. */
export function block(l: number, w: number, h: number) {
  return () => {
    const g = new Group()
    g.add(box(l, h, w, plastic(MATERIAL.epoxy)))
    return g
  }
}

/** D1, SOD-123FL: a 2.7 × 1.65 × 0.95 mm body with a flat lead out of each end, 3.6 mm over the leads. */
export function sod123fl() {
  const g = new Group()
  g.add(box(2.7, 0.95, 1.65, plastic(MATERIAL.epoxy)))
  const lead = metal(MATERIAL.tin)
  g.add(box(0.45, 0.15, 0.9, lead, -1.575), box(0.45, 0.15, 0.9, lead, 1.575))
  return g
}

/** X1, a 3.2 × 2.5 × 0.6 mm SMD crystal: a ceramic base under a metal lid. */
export function crystal3225() {
  const g = new Group()
  g.add(box(3.2, 0.22, 2.5, plastic(MATERIAL.resonator)))
  g.add(box(2.9, 0.38, 2.2, metal(MATERIAL.steel), 0, 0.22 + 0.19))
  return g
}

/**
 * SW1, BOOTSEL: a 4.24 × 3.2 × 1.6 mm base with an obround plunger 3.4 × 2.24 mm on it, rounded off on top
 * (0.5 mm), 2.5 mm over the board in all.
 */
export function bootsel() {
  const g = new Group()
  g.add(box(4.24, 1.6, 3.2, plastic("#d9d7cf"))) // design-allow: the switch's off-white base, a shade under its cap
  // the plunger: an obround extruded upward, its top edge bevelled round
  const r = 0.62
  const half = 1.2 - r
  const s = new Shape()
  s.absarc(half, 0, r, -Math.PI / 2, Math.PI / 2, false)
  s.absarc(-half, 0, r, Math.PI / 2, (3 * Math.PI) / 2, false)
  const plunger = new Mesh(
    new ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.5, bevelSegments: 4, curveSegments: 16 }),
    plastic(MATERIAL.white),
  )
  plunger.rotation.x = -Math.PI / 2
  plunger.position.y = 1.6
  g.add(plunger)
  return g
}

/**
 * J1, the micro-USB socket (EDAC 690-005-298-486), as the model has it: a steel shell 7.58 wide and 2.52 tall
 * with the micro-B trapezoid underneath, 5 mm deep, opening at −x where four lips flare out past the board
 * edge. The insulator inside isn't in the model; a dark block stands for it so the opening reads as one.
 * Its frame's origin is the middle of the whole connector, lips included (the shell runs x −2.2 … 2.8).
 */
export function microUsb() {
  const g = new Group()
  const steel = metal(MATERIAL.steel)
  // the profile across the opening: u across (board y), v up
  const outer: [number, number][] = [[2.6, 0], [2.89, 0.13], [3.69, 1.03], [3.79, 1.29], [3.79, 2.12], [3.67, 2.4], [3.39, 2.52]]
  const inner: [number, number][] = [[2.6, 0.34], [2.64, 0.36], [3.43, 1.25], [3.45, 1.29], [3.45, 2.12], [3.39, 2.18]]
  const loop = (half: [number, number][]) => [...half, ...half.map(([u, v]) => [-u, v] as [number, number]).reverse()]
  const shape = <T extends Path>(pts: [number, number][], into: T) => {
    pts.forEach(([u, v], i) => (i ? into.lineTo(u, v) : into.moveTo(u, v)))
    into.closePath()
    return into
  }
  const tube = shape(loop(outer), new Shape())
  tube.holes.push(shape(loop(inner), new Path()))
  const shell = new Mesh(new ExtrudeGeometry(tube, { depth: 4.66, bevelEnabled: false }), steel)
  // extruded along +z; a quarter turn about y lays it along +x, mouth first
  shell.rotation.y = Math.PI / 2
  shell.position.x = -2.2
  const back = new Mesh(new ExtrudeGeometry(shape(loop(outer), new Shape()), { depth: 0.34, bevelEnabled: false }), steel)
  back.rotation.y = Math.PI / 2
  back.position.x = 2.46
  g.add(shell, back)
  // the lips round the mouth, flaring out (x −2.8 … −2.2)
  const top = box(0.65, 0.12, 6.4, steel, -2.5, 2.42)
  top.rotation.z = -0.45
  const bottom = box(0.65, 0.12, 5.2, steel, -2.5, 0.08)
  bottom.rotation.z = 0.45
  g.add(top, bottom)
  for (const side of [-1, 1]) {
    const lip = box(0.65, 0.92, 0.12, steel, -2.5, 1.66, side * 3.78)
    lip.rotation.y = side * 0.45
    g.add(lip)
  }
  // narrow enough to stay inside the trapezoid's lower corners
  g.add(box(3.6, 1.8, 5.1, plastic("#0b0b0c"), 0.66, 0.35 + 0.9)) // design-allow: inside of the connector
  return g
}

/**
 * The plating inside the castellations: a gold half-cylinder in each half-hole of the board edge, from the
 * top face down through the board. `holes` are the half-holes' centres in the part's own frame (x, and z
 * = −board y) and which way the hole opens: the edge it sits on.
 */
export function castellations(holes: { x: number; z: number; edge: "front" | "back" | "left" | "right" }[], thickness: number, colour: string) {
  return () => {
    const g = new Group()
    const gold = metal(colour)
    gold.side = DoubleSide
    // the wall is the half of the cylinder inside the board: θ measured from +z towards +x
    const start = { front: Math.PI / 2, back: -Math.PI / 2, right: Math.PI, left: 0 }
    for (const h of holes) {
      // a hair inside the hole, so it doesn't fight the board's own cut face
      const wall = new Mesh(new CylinderGeometry(0.49, 0.49, thickness, 16, 1, true, start[h.edge], Math.PI), gold)
      wall.position.set(h.x, -thickness / 2, h.z)
      g.add(wall)
    }
    return g
  }
}
