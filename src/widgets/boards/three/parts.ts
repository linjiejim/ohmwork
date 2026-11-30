import { BoxGeometry, CircleGeometry, Color, CylinderGeometry, Group, Mesh, MeshLambertMaterial, MeshPhongMaterial, type Material, type Texture } from "three"
import { MATERIAL, type LedColour } from "./palette"
import { markingTexture } from "./surface"

/*
 * Parts built from boxes and cylinders, sized from datasheets. Each builder returns a group in the part's
 * own frame: origin at the part's centre on the board surface, y up, package x along x and package y along
 * −z (so placing it is one rotation about y by the CAD rotation). Every mesh gets its own material, tagged
 * with its colour, so the scene can dim parts that aren't being talked about.
 */

/** `turn` spins the whole part about its vertical axis, in degrees (a chip LED whose footprint runs along y). */
export type PartLook = (
  | { kind: "none" }
  | { kind: "chip"; l: number; w: number; h: number; body: "ceramic" | "resistor" | "ferrite" | "varistor" | "fuse" }
  | { kind: "led"; l: number; w: number; h: number; colour: LedColour }
  | { kind: "array"; l: number; w: number; h: number; terminals: number }
  | { kind: "ic"; l: number; w: number; h: number; leads: "gull" | "flat" | "none"; perSide: [number, number, number, number]; pitch: number; marking?: string[] }
  | { kind: "sot"; l: number; w: number; h: number; bottom: number; top: number; tab?: boolean; marking?: string[] }
  | { kind: "dip"; pins: number; marking?: string[]; socket?: boolean }
  | { kind: "can"; d: number; h: number }
  | { kind: "header"; pins: number; rows: number; female: boolean; height: number }
  | { kind: "usb-b" }
  | { kind: "usb-micro" }
  | { kind: "dc-jack" }
  | { kind: "button"; l: number; w: number; h: number; cap: number; capColour?: string; body?: string }
  | { kind: "crystal"; l: number; w: number; h: number }
  | { kind: "resonator"; l: number; w: number; h: number }
  | { kind: "melf"; l: number; d: number }
  | { kind: "diode"; l: number; w: number; h: number }
  /** A board's own part model (a module, an odd connector): build it with `plastic` and `metal` below. */
  | { kind: "custom"; build: () => Group }
) & { turn?: number }

/** A matte material (plastic, epoxy, ceramic), tagged so the scene can fade it. */
export const plastic = (colour: string) => tag(new MeshLambertMaterial({ color: new Color(colour) }))
/** A shiny material (tin, gold, steel), tagged so the scene can fade it. */
export const metal = (colour: string) => tag(new MeshPhongMaterial({ color: new Color(colour), shininess: 70, specular: new Color(0.55, 0.55, 0.55) }))

/** Remember a material's own colour, so dimming it can always go back. */
function tag<M extends MeshLambertMaterial | MeshPhongMaterial>(m: M) {
  m.userData.base = m.color.clone()
  return m
}

/** A box l (x) × h (y) × w (z), resting on y = 0 unless placed otherwise. */
export function box(l: number, h: number, w: number, material: Material | Material[], x = 0, y = h / 2, z = 0) {
  const mesh = new Mesh(new BoxGeometry(l, h, w), material)
  mesh.position.set(x, y, z)
  return mesh
}

export function cylinder(r: number, h: number, material: Material, segments = 24) {
  return new Mesh(new CylinderGeometry(r, r, h, segments), material)
}

/** A box whose top face carries a texture (IC markings). BoxGeometry's faces: +x, −x, +y, −y, +z, −z. */
export function marked(l: number, h: number, w: number, body: Material, lines: string[] | undefined, y = h / 2) {
  if (!lines?.length) return box(l, h, w, body, 0, y)
  const top = tag(new MeshLambertMaterial({ map: markingTexture(lines, l, w, MATERIAL.marking, MATERIAL.epoxy) as Texture }))
  top.color.set(1, 1, 1)
  top.userData.base = top.color.clone()
  return box(l, h, w, [body, body, top, body, body, body], 0, y)
}

/** Gull-wing or flat leads along one side of an IC body, `n` of them at `pitch`, coming out along `dir`. */
function leads(group: Group, n: number, pitch: number, along: "x" | "z", offset: number, dir: 1 | -1, style: "gull" | "flat", h: number) {
  const m = metal(MATERIAL.tin)
  const span = (n - 1) * pitch
  const reach = style === "gull" ? 0.55 : 0.25
  for (let i = 0; i < n; i++) {
    const t = -span / 2 + i * pitch
    const width = Math.min(0.4, pitch * 0.55)
    // the foot on the board, and (for gull wings) the shoulder up into the body
    const foot = along === "x" ? box(width, 0.12, reach, m, t, 0.06, offset + dir * reach * 0.5) : box(reach, 0.12, width, m, offset + dir * reach * 0.5, 0.06, t)
    group.add(foot)
    if (style === "gull") {
      const lift = Math.min(h * 0.5, 0.5)
      const shoulder = along === "x" ? box(width, lift, 0.14, m, t, lift / 2, offset) : box(0.14, lift, width, m, offset, lift / 2, t)
      group.add(shoulder)
    }
  }
}

export function buildPart(look: PartLook): Group {
  const outer = new Group()
  const g = new Group()
  outer.add(g)
  if (look.turn) g.rotation.y = (look.turn * Math.PI) / 180
  switch (look.kind) {
    case "none":
      break
    case "custom":
      g.add(look.build())
      break
    case "chip": {
      const bodyColour = { ceramic: MATERIAL.ceramic, resistor: MATERIAL.resistor, ferrite: MATERIAL.inductor, varistor: "#6d6a63", fuse: MATERIAL.fuse }[look.body] // design-allow: varistor body grey
      const e = look.l * 0.2
      g.add(box(look.l - 2 * e, look.h, look.w, plastic(bodyColour)))
      const cap = metal(MATERIAL.tin)
      g.add(box(e, look.h * 1.02, look.w * 1.02, cap, -(look.l - e) / 2), box(e, look.h * 1.02, look.w * 1.02, cap, (look.l - e) / 2))
      if (look.body === "resistor") g.add(box(look.l - 2 * e, 0.01, look.w * 0.9, plastic(MATERIAL.resistor), 0, look.h + 0.005))
      break
    }
    case "led": {
      const e = look.l * 0.18
      g.add(box(look.l - 2 * e, look.h * 0.55, look.w, plastic(MATERIAL.white)))
      const lens = tag(new MeshPhongMaterial({ color: new Color(MATERIAL.white), shininess: 90, specular: new Color(0.4, 0.4, 0.4), transparent: true, opacity: 0.92 }))
      lens.userData.baseOpacity = 0.92
      const dome = box(look.l - 2 * e, look.h * 0.45, look.w * 0.92, lens, 0, look.h * 0.55 + look.h * 0.225)
      dome.userData.led = look.colour
      g.add(dome)
      const cap = metal(MATERIAL.tin)
      g.add(box(e, look.h * 0.5, look.w, cap, -(look.l - e) / 2, look.h * 0.25), box(e, look.h * 0.5, look.w, cap, (look.l - e) / 2, look.h * 0.25))
      break
    }
    case "array": {
      g.add(box(look.l, look.h, look.w * 0.8, plastic(MATERIAL.resistor)))
      const m = metal(MATERIAL.tin)
      const per = look.terminals / 2
      const pitch = look.l / per
      for (let i = 0; i < per; i++) {
        const x = -look.l / 2 + pitch * (i + 0.5)
        g.add(box(pitch * 0.5, look.h * 0.8, look.w * 0.12, m, x, look.h * 0.4, -look.w * 0.44), box(pitch * 0.5, look.h * 0.8, look.w * 0.12, m, x, look.h * 0.4, look.w * 0.44))
      }
      break
    }
    case "ic": {
      const body = plastic(MATERIAL.epoxy)
      const raise = look.leads === "gull" ? 0.1 : 0
      g.add(marked(look.l, look.h - raise, look.w, body, look.marking, raise + (look.h - raise) / 2))
      // pin-1 dimple
      const dot = new Mesh(new CircleGeometry(Math.min(look.l, look.w) * 0.06, 16), plastic("#0d0d0f")) // design-allow: pin-1 dimple, darker than the epoxy
      dot.rotation.x = -Math.PI / 2
      dot.position.set(-look.l / 2 + Math.min(look.l, look.w) * 0.14, look.h + 0.002, -look.w / 2 + Math.min(look.l, look.w) * 0.14)
      g.add(dot)
      if (look.leads !== "none") {
        const [left, bottom, right, top] = look.perSide
        // package sides: left (−x), bottom (−y → +z), right (+x), top (+y → −z)
        if (left) leads(g, left, look.pitch, "z", -look.l / 2, -1, look.leads, look.h)
        if (right) leads(g, right, look.pitch, "z", look.l / 2, 1, look.leads, look.h)
        if (bottom) leads(g, bottom, look.pitch, "x", look.w / 2, 1, look.leads, look.h)
        if (top) leads(g, top, look.pitch, "x", -look.w / 2, -1, look.leads, look.h)
      }
      break
    }
    case "sot": {
      const body = plastic(MATERIAL.epoxy)
      g.add(marked(look.l, look.h - 0.1, look.w, body, look.marking, 0.1 + (look.h - 0.1) / 2))
      leads(g, look.bottom, look.l / (look.bottom + 0.6), "x", look.w / 2, 1, "gull", look.h)
      if (look.tab) {
        const m = metal(MATERIAL.tin)
        g.add(box(look.l * 0.5, 0.12, 1.4, m, 0, 0.06, -look.w / 2 - 0.7))
      } else if (look.top) {
        leads(g, look.top, look.l / (look.top + 0.6), "x", -look.w / 2, -1, "gull", look.h)
      }
      break
    }
    case "dip": {
      const half = look.pins / 2
      const length = half * 2.54 + 0.6
      if (look.socket) {
        // a turned-pin DIP socket under the chip: a black frame with a slot down the middle
        const frame = plastic(MATERIAL.plastic)
        g.add(box(length + 0.8, 3.2, 2.6, frame, 0, 1.6, -3.81 + 0.2), box(length + 0.8, 3.2, 2.6, frame, 0, 1.6, 3.81 - 0.2))
        g.add(box(1.6, 3.2, 10.2, frame, -(length + 0.8) / 2 + 0.8), box(1.6, 3.2, 10.2, frame, (length + 0.8) / 2 - 0.8))
      }
      const lift = look.socket ? 3.4 : 0.6
      const body = plastic(MATERIAL.epoxy)
      g.add(marked(length, 3.3, 6.4, body, look.marking, lift + 1.65))
      // the legs: a shoulder out of the body and a pin down into the socket or board
      const m = metal(MATERIAL.tin)
      for (let i = 0; i < half; i++) {
        const x = -(half - 1) * 1.27 + i * 2.54
        for (const z of [-3.81, 3.81]) {
          g.add(box(0.5, 0.25, 0.8, m, x, lift + 0.9, Math.sign(z) * 3.4))
          g.add(box(0.5, lift + 0.9, 0.25, m, x, (lift + 0.9) / 2, z))
        }
      }
      // the notch at pin 1's end
      const notch = new Mesh(new CircleGeometry(0.7, 20, -Math.PI / 2, Math.PI), plastic("#0d0d0f")) // design-allow: notch in the black epoxy
      notch.rotation.x = -Math.PI / 2
      notch.position.set(-length / 2, lift + 3.31, 0)
      g.add(notch)
      break
    }
    case "can": {
      const base = plastic(MATERIAL.sleeve)
      g.add(box(look.d + 0.3, 0.9, look.d + 0.3, base))
      const can = cylinder(look.d / 2, look.h - 0.9, metal(MATERIAL.aluminium), 40)
      can.position.y = 0.9 + (look.h - 0.9) / 2
      g.add(can)
      // the black stripe marking the negative side, and the pressure vent on top
      const stripe = new Mesh(new CylinderGeometry(look.d / 2 + 0.02, look.d / 2 + 0.02, look.h - 1.2, 40, 1, true, Math.PI * 0.75, Math.PI / 2), plastic(MATERIAL.sleeve))
      stripe.position.y = 0.9 + (look.h - 1.2) / 2 + 0.15
      g.add(stripe)
      const vent = plastic("#8f9398") // design-allow: pressed vent lines in the aluminium
      g.add(box(look.d * 0.7, 0.02, 0.15, vent, 0, look.h + 0.01), box(0.15, 0.02, look.d * 0.7, vent, 0, look.h + 0.01))
      break
    }
    case "header": {
      const pitch = 2.54
      const l = look.pins * pitch
      const w = look.rows * pitch
      const body = plastic(MATERIAL.plastic)
      if (look.female) {
        g.add(box(l, look.height, w, body))
        // the sockets: a dark square opening over every pin
        const hole = plastic("#050505") // design-allow: the opening of a header socket
        for (let i = 0; i < look.pins; i++)
          for (let r = 0; r < look.rows; r++) {
            const sq = new Mesh(new CircleGeometry(0.62, 4, Math.PI / 4), hole)
            sq.rotation.x = -Math.PI / 2
            sq.position.set(-l / 2 + pitch * (i + 0.5), look.height + 0.01, -w / 2 + pitch * (r + 0.5))
            g.add(sq)
          }
      } else {
        g.add(box(l, 2.5, w, body))
        const pin = metal(MATERIAL.gold)
        for (let i = 0; i < look.pins; i++)
          for (let r = 0; r < look.rows; r++) g.add(box(0.64, look.height, 0.64, pin, -l / 2 + pitch * (i + 0.5), look.height / 2, -w / 2 + pitch * (r + 0.5)))
      }
      break
    }
    case "usb-b": {
      // the PN61729 shell: 12 wide, 15.75 deep (package y −10.15 … 5.6), 10.9 tall; it opens at package −y
      const shell = metal(MATERIAL.steel)
      g.add(box(12, 10.9, 15.75, shell, 0, 5.45, -(-10.15 + 5.6) / 2))
      const mouth = plastic("#0b0b0c") // design-allow: inside of the connector
      g.add(box(8.6, 7.6, 0.4, mouth, 0, 5.2, 10.15 + 0.02))
      g.add(box(5.6, 3.1, 0.6, plastic(MATERIAL.white), 0, 5.6, 10.15 - 0.1))
      break
    }
    case "usb-micro": {
      const shell = metal(MATERIAL.steel)
      g.add(box(7.5, 2.6, 5.4, shell, 0, 1.3))
      g.add(box(6.2, 1.6, 0.3, plastic("#0b0b0c"), 0, 1.3, -2.71)) // design-allow: inside of the connector
      break
    }
    case "dc-jack": {
      // 2.1 mm barrel jack: 9 wide, 13.5 deep, 11 tall; the plug goes in at package +y
      const body = plastic(MATERIAL.plastic)
      g.add(box(9, 11, 13.5, body, -0.6, 5.5, -0.4))
      const mouth = cylinder(3.1, 0.4, plastic("#050505"), 32) // design-allow: the barrel opening
      mouth.rotation.x = Math.PI / 2
      mouth.position.set(-0.6, 6.4, -0.4 - 13.5 / 2 - 0.15)
      g.add(mouth)
      const pin = cylinder(1.0, 0.6, metal(MATERIAL.tin), 16)
      pin.rotation.x = Math.PI / 2
      pin.position.set(-0.6, 6.4, -0.4 - 13.5 / 2 - 0.2)
      g.add(pin)
      break
    }
    case "button": {
      g.add(box(look.l, look.h * 0.6, look.w, metal(look.body ?? MATERIAL.steel)))
      const cap = cylinder(look.cap / 2, look.h * 0.4, plastic(look.capColour ?? "#2c2c2e"), 28) // design-allow: tactile switch cap
      cap.position.y = look.h * 0.6 + look.h * 0.2
      g.add(cap)
      break
    }
    case "crystal": {
      // an HC-49 style can: a box with rounded ends
      const m = metal(MATERIAL.steel)
      g.add(box(look.l - look.w, look.h, look.w, m))
      for (const s of [-1, 1]) {
        const end = cylinder(look.w / 2, look.h, m, 24)
        end.position.set((s * (look.l - look.w)) / 2, look.h / 2, 0)
        g.add(end)
      }
      g.add(box(look.l + 0.3, 0.3, look.w + 0.3, plastic(MATERIAL.plastic), 0, 0.15))
      break
    }
    case "resonator":
      g.add(box(look.l, look.h, look.w, plastic(MATERIAL.resonator)))
      break
    case "melf": {
      const glass = cylinder(look.d / 2, look.l * 0.7, plastic(MATERIAL.glass), 20)
      glass.rotation.z = Math.PI / 2
      glass.position.y = look.d / 2
      g.add(glass)
      for (const s of [-1, 1]) {
        const end = cylinder(look.d / 2 + 0.02, look.l * 0.15, metal(MATERIAL.tin), 20)
        end.rotation.z = Math.PI / 2
        end.position.set((s * look.l * 0.425), look.d / 2, 0)
        g.add(end)
      }
      const band = cylinder(look.d / 2 + 0.03, look.l * 0.08, plastic(MATERIAL.sleeve), 20)
      band.rotation.z = Math.PI / 2
      band.position.set(-look.l * 0.25, look.d / 2, 0)
      g.add(band)
      break
    }
    case "diode": {
      g.add(box(look.l * 0.72, look.h, look.w, plastic(MATERIAL.epoxy)))
      g.add(box(look.l * 0.1, 0.02, look.w * 0.9, plastic("#d9d9d4"), -look.l * 0.26, look.h + 0.01)) // design-allow: cathode band print
      const m = metal(MATERIAL.tin)
      g.add(box(look.l * 0.16, 0.25, look.w * 0.6, m, -look.l * 0.42, 0.12), box(look.l * 0.16, 0.25, look.w * 0.6, m, look.l * 0.42, 0.12))
      break
    }
  }
  return outer
}

/** Every material in a part, for dimming and highlighting. */
export function materialsOf(group: Group): (MeshLambertMaterial | MeshPhongMaterial)[] {
  const out = new Set<MeshLambertMaterial | MeshPhongMaterial>()
  group.traverse((o) => {
    if (!(o instanceof Mesh)) return
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m.userData.base) out.add(m)
  })
  return [...out]
}
