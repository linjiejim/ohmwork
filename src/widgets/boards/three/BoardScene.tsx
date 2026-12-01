import * as React from "react"
import {
  AdditiveBlending,
  Box3,
  Box3Helper,
  BoxGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  Path,
  QuadraticBezierCurve3,
  Quaternion,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TubeGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
  type MeshPhongMaterial,
} from "three"
import { prefersReducedMotion, useFrame } from "jim-learn/kit/lab"
import { SolidLabel, SolidView, useScene, useSolid, type SceneKit } from "@/lab/three/solid"
import { mix, themeColor } from "@/lab/three/stage"
import { LED_LIGHT, LIT, type BoardFinish, type LedColour } from "./palette"
import { buildPart, materialsOf, type PartLook } from "./parts"
import { drawSurface, surfaceTexture } from "./surface"
import { partsOf, type BoardData, type PlacedPart } from "./types"

/*
 * A teardown board in 3D: the real board (outline, copper, pads and silkscreen from the manufacturer's
 * files) with its parts standing on it, built from boxes and cylinders at their CAD positions.
 *
 * The lesson drives it with a focus: which parts to show (the rest dim), which nets to light, where the
 * current comes in (a pulse runs out along the real copper from there), labels for the key parts, and
 * whether the serial LEDs should flicker. A click on a part reports it back for the lesson to explain.
 *
 * World units are millimetres. The board lies on y = 0 … t, centred on the origin; board x runs along world
 * x and board y along world −z, so the board reads the right way round from the front.
 */

export interface BoardLook {
  finish: BoardFinish
  /** How each package looks, by package name; a function for packages whose look depends on the part. */
  parts: Record<string, PartLook | ((part: PlacedPart) => PartLook)>
  /** Lit LEDs, by reference: always on, blinking a second on and a second off (the Blink sketch), or flickering with serial traffic. */
  leds: Record<string, { colour: LedColour; on: "always" | "blink" | "serial" }>
}

export interface BoardFocus {
  parts: string[]
  /**
   * Nets to light: power rails in the voltage colour, signals in the second-signal colour. `from` names the
   * parts that drive the net: a pulse runs out along its copper from their pads (none: it just glows).
   */
  nets: { net: string; tone: "power" | "signal"; from?: string[] }[]
  /**
   * Where the board's copper isn't known (a board whose layout files carry no nets), the path power or a
   * signal takes, part to part, drawn as glowing arcs above the board: clearly not the copper itself.
   * A pulse runs along each arc from `from` to `to`.
   */
  links?: { from: string; to: string; tone: "power" | "signal" }[]
  /** Short labels over parts, by reference. */
  labels?: Record<string, string>
  /** Make the serial LEDs flicker. */
  serial?: boolean
}

export interface BoardSceneProps {
  focus: BoardFocus | null
  /** The part picked for a closer look; null for none. */
  selected: string | null
  onPick: (ref: string | null) => void
  /** Part names, by reference: shown next to the reference when the mouse rests on a part. */
  names?: Record<string, string>
  /** Accessible description of the view. */
  label: string
}

const OVERVIEW = { azimuth: -18, elevation: 46 }
/** Far enough to take in the whole board: by its length, and by its width for a squat one. */
const overviewDistance = (data: BoardData) => Math.max(data.size.w, data.size.h * 1.3) * 1.7
const TOP = { azimuth: 0, elevation: 88 }
/** Pulse speed along the copper, mm/s, and how far apart the pulses run, mm. */
const PULSE_SPEED = 40
const PULSE_GAP = 60

function glowTexture() {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext("2d")
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, "rgba(255,255,255,1)") // design-allow: alpha ramp of a glow sprite, tinted by the LED colour
    g.addColorStop(0.25, "rgba(255,255,255,0.55)") // design-allow: alpha ramp of a glow sprite
    g.addColorStop(1, "rgba(255,255,255,0)") // design-allow: alpha ramp of a glow sprite
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  }
  return new CanvasTexture(canvas)
}

/** Distance along a net's copper from the pads of the parts the current comes in through, per trace segment. */
function distances(data: BoardData, net: number, sources: Set<string>, partOf: (x: number, y: number, net: number) => string | undefined) {
  const segs = data.traces.filter((t) => t[0] === net)
  const pads = data.pads.filter((p) => p[8] === net)
  // nodes: segment ends, snapped onto a pad when they land inside one (vias and pads join the layers)
  const key = (x: number, y: number) => {
    for (let i = 0; i < pads.length; i++) {
      const [px, py, w, h] = pads[i]
      if (Math.abs(x - px) <= Math.max(w, h) / 2 && Math.abs(y - py) <= Math.max(w, h) / 2) return `p${i}`
    }
    return `${Math.round(x * 20)},${Math.round(y * 20)}`
  }
  const edges = new Map<string, { to: string; len: number }[]>()
  const ends = segs.map(([, , , x1, y1, x2, y2]) => {
    const a = key(x1, y1)
    const b = key(x2, y2)
    const len = Math.hypot(x2 - x1, y2 - y1)
    ;(edges.get(a) ?? edges.set(a, []).get(a)!).push({ to: b, len })
    ;(edges.get(b) ?? edges.set(b, []).get(b)!).push({ to: a, len })
    return [a, b, len] as const
  })
  const dist = new Map<string, number>()
  const queue: [string, number][] = []
  pads.forEach(([x, y], i) => {
    const ref = partOf(x, y, net)
    if (ref && sources.has(ref)) {
      dist.set(`p${i}`, 0)
      queue.push([`p${i}`, 0])
    }
  })
  // Dijkstra with a plain array: nets have at most a few hundred segments
  while (queue.length) {
    queue.sort((a, b) => a[1] - b[1])
    const [node, d] = queue.shift()!
    if (d > (dist.get(node) ?? Infinity)) continue
    for (const { to, len } of edges.get(node) ?? []) {
      const nd = d + len
      if (nd < (dist.get(to) ?? Infinity)) {
        dist.set(to, nd)
        queue.push([to, nd])
      }
    }
  }
  return {
    segs,
    pads,
    segDistance: ends.map(([a, b, len]) => Math.min(dist.get(a) ?? Infinity, dist.get(b) ?? Infinity) + len / 2),
    padDistance: pads.map((_, i) => dist.get(`p${i}`) ?? Infinity),
  }
}

/** A part's extent from its own meshes: an LED's glow sprite is light, not part of the part. */
function partBox(g: Object3D) {
  const box = new Box3()
  g.traverse((o) => {
    if (o instanceof Mesh) box.expandByObject(o)
  })
  return box
}

function build({ stage, root, onTheme }: SceneKit, data: BoardData, look: BoardLook) {
  const { w, h, t } = data.size
  const [ox, oy] = data.origin
  const pcb = new Group()
  // board coordinates → world: (x, y) on the top face is (x, t, −y), shifted so the board's centre is the origin
  pcb.position.set(-(ox + w / 2), 0, oy + h / 2)
  root.add(pcb)
  const at = (x: number, y: number, z: number) => new Vector3(x, z, -y)

  // ── the board: an extruded outline with its mounting holes, both faces painted from the CAD data ──
  const shape = new Shape()
  data.outline.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
  shape.closePath()
  for (const hole of data.holes) {
    const p = new Path()
    p.absarc(hole.x, hole.y, hole.d / 2, 0, Math.PI * 2, true)
    shape.holes.push(p)
  }
  const edge = new MeshLambertMaterial({ color: new Color(look.finish.edge) })
  const slab = new Mesh(new ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 24 }), [new MeshLambertMaterial({ color: new Color(look.finish.mask) }), edge])
  slab.rotation.x = -Math.PI / 2
  const faces = new ShapeGeometry(shape, 24)
  const top = new Mesh(faces, new MeshLambertMaterial({ map: surfaceTexture(data, drawSurface(data, look.finish, 0)) }))
  top.rotation.x = -Math.PI / 2
  top.position.y = t + 0.02
  const bottom = new Mesh(faces, new MeshLambertMaterial({ map: surfaceTexture(data, drawSurface(data, look.finish, 1)), side: DoubleSide }))
  bottom.rotation.x = -Math.PI / 2
  bottom.position.y = -0.02
  pcb.add(slab, top, bottom)

  // ── the parts ──
  const placed = partsOf(data)
  const groups = new Map<string, Group>()
  const glow = glowTexture()
  const leds = new Map<string, { dome: Mesh; sprite: Sprite; colour: Color; on: "always" | "blink" | "serial" }>()
  for (const part of placed) {
    const spec = look.parts[part.pkg]
    if (!spec) continue
    const partLook = typeof spec === "function" ? spec(part) : spec
    if (partLook.kind === "none") continue
    const g = buildPart(partLook)
    g.userData.ref = part.ref
    g.position.copy(at(part.x, part.y, part.side === 1 ? 0 : t))
    g.rotation.y = (part.rot * Math.PI) / 180
    if (part.side === 1) g.scale.y = -1
    pcb.add(g)
    groups.set(part.ref, g)
    const led = look.leds[part.ref]
    if (led) {
      g.traverse((o) => {
        if (!(o instanceof Mesh) || !o.userData.led) return
        const colour = new Color(LED_LIGHT[led.colour])
        const sprite = new Sprite(new SpriteMaterial({ map: glow, color: colour, blending: AdditiveBlending, depthWrite: false, transparent: true }))
        sprite.scale.set(6, 6, 1)
        // the glow can't be clicked: a click near an LED should reach whatever is under it
        sprite.raycast = () => {}
        sprite.position.copy(o.position).y += 0.6
        g.add(sprite)
        leds.set(part.ref, { dome: o, sprite, colour, on: led.on })
      })
    }
  }
  const partMaterials = new Map([...groups].map(([ref, g]) => [ref, materialsOf(g)]))
  const setLed = (ref: string, on: boolean) => {
    const led = leds.get(ref)
    if (!led) return
    const m = led.dome.material as MeshPhongMaterial
    m.emissive.copy(on ? led.colour : new Color(0, 0, 0))
    m.color.copy(on ? mix(led.colour, new Color(1, 1, 1), 0.4) : (m.userData.base as Color))
    led.sprite.visible = on
  }
  leds.forEach((l, ref) => setLed(ref, l.on === "always" || l.on === "blink"))

  // which part a pad belongs to: the nearest part whose outline holds it
  const partOf = (x: number, y: number) => {
    let best: string | undefined
    let bestD = Infinity
    for (const [ref, , , px, py, rot, , box] of data.parts) {
      const a = (-rot * Math.PI) / 180
      const lx = (x - px) * Math.cos(a) - (y - py) * Math.sin(a)
      const ly = (x - px) * Math.sin(a) + (y - py) * Math.cos(a)
      if (lx < box[0] - 0.6 || lx > box[2] + 0.6 || ly < box[1] - 0.6 || ly > box[3] + 0.6) continue
      const d = Math.hypot(x - px, y - py)
      if (d < bestD) {
        bestD = d
        best = ref
      }
    }
    return best
  }

  // ── lit nets: thin glowing strips over the real copper, a pulse running out from the source ──
  const litGroup = new Group()
  pcb.add(litGroup)
  // arcs between parts (focus.links), in world coordinates, with pulses travelling along them
  const linkGroup = new Group()
  root.add(linkGroup)
  let links: { curve: QuadraticBezierCurve3; dots: InstancedMesh }[] = []
  let lit: { mesh: InstancedMesh; distance: number[]; colour: Color }[] = []
  const selectPaint = new LineBasicMaterial()
  const selectBox = new Box3Helper(new Box3(), new Color())
  selectBox.material = selectPaint
  selectBox.visible = false
  root.add(selectBox)
  let colours = { power: new Color(), signal: new Color(), background: new Color() }
  onTheme(() => {
    // what glows on the board is the same in both themes, like the board itself (palette.ts, LIT)
    colours = { power: new Color(LIT.power), signal: new Color(LIT.signal), background: themeColor("var(--sunken)") }
    selectPaint.color.copy(themeColor("var(--foreground)"))
    for (const l of lit) l.colour.copy(l.mesh.userData.tone === "power" ? colours.power : colours.signal)
  })

  const unit = new BoxGeometry(1, 1, 1)
  const m4 = new Matrix4()
  const q = new Quaternion()
  const up = new Vector3(0, 1, 0)
  const tmpColour = new Color()
  let animate = false
  let serial = false

  const api = {
    groups,
    overview() {
      return { orbit: OVERVIEW, target: new Vector3(0, 2, 0), distance: overviewDistance(data) }
    },
    setFocus(focus: BoardFocus | null) {
      // fade everything not under discussion to a ghost (darkening black parts would change nothing)
      for (const [ref, mats] of partMaterials) {
        const ghost = focus !== null && !focus.parts.includes(ref)
        for (const m of mats) {
          if (m.userData.ghost === ghost) continue
          m.userData.ghost = ghost
          m.transparent = ghost || m.userData.baseOpacity !== undefined
          m.opacity = ghost ? 0.18 : ((m.userData.baseOpacity as number | undefined) ?? 1)
          m.depthWrite = !ghost
          m.needsUpdate = true
        }
      }
      leds.forEach((l, ref) => setLed(ref, l.on === "always" || l.on === "blink"))
      // light the nets
      for (const l of lit) l.mesh.dispose()
      litGroup.clear()
      lit = []
      serial = !!focus?.serial
      for (const { net: name, tone, from } of focus?.nets ?? []) {
        const net = data.nets.indexOf(name)
        if (net < 0) continue
        const { segs, pads, segDistance, padDistance } = distances(data, net, new Set(from ?? []), partOf)
        const pours = data.pours.filter((p) => p.net === net)
        const mesh = new InstancedMesh(unit, new MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false }), segs.length + pads.length)
        mesh.userData.tone = tone
        segs.forEach(([, side, width, x1, y1, x2, y2], i) => {
          const a = at(x1, y1, side === 1 ? -0.08 : t + 0.08)
          const b = at(x2, y2, side === 1 ? -0.08 : t + 0.08)
          const len = a.distanceTo(b)
          q.setFromAxisAngle(up, -Math.atan2(b.z - a.z, b.x - a.x))
          // a little wider than the copper itself, so a 0.3 mm trace still shows from a board's length away
          const shown = Math.max(width * 1.6, 0.8)
          m4.compose(a.clone().add(b).multiplyScalar(0.5), q, new Vector3(len + shown, 0.06, shown))
          mesh.setMatrixAt(i, m4)
        })
        pads.forEach(([x, y, pw, ph, rot, , side], i) => {
          q.setFromAxisAngle(up, (rot * Math.PI) / 180)
          m4.compose(at(x, y, side === 1 ? -0.08 : t + 0.08), q, new Vector3(pw, 0.06, ph))
          mesh.setMatrixAt(segs.length + i, m4)
        })
        mesh.frustumCulled = false
        litGroup.add(mesh)
        for (const pour of pours) {
          const s = new Shape()
          pour.pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
          const fill = new Mesh(new ShapeGeometry(s), new MeshBasicMaterial({ transparent: true, opacity: 0.16, depthWrite: false, color: tone === "power" ? colours.power : colours.signal }))
          fill.rotation.x = -Math.PI / 2
          fill.position.y = pour.side === 1 ? -0.07 : t + 0.07
          if (pour.side === 1) fill.material.side = DoubleSide
          litGroup.add(fill)
        }
        lit.push({ mesh, distance: [...segDistance, ...padDistance], colour: (tone === "power" ? colours.power : colours.signal).clone() })
      }
      // arcs from part to part, where the copper isn't known
      for (const l of links) l.dots.dispose()
      linkGroup.traverse((o) => {
        if (o instanceof Mesh) o.geometry.dispose()
      })
      linkGroup.clear()
      links = []
      pcb.updateWorldMatrix(true, true)
      const topOf = (ref: string) => {
        const g = groups.get(ref)
        if (!g) return null
        const box = partBox(g)
        return new Vector3((box.min.x + box.max.x) / 2, box.max.y + 0.3, (box.min.z + box.max.z) / 2)
      }
      for (const { from, to, tone } of focus?.links ?? []) {
        const a = topOf(from)
        const b = topOf(to)
        if (!a || !b) continue
        const mid = a.clone().add(b).multiplyScalar(0.5)
        mid.y += Math.max(6, a.distanceTo(b) * 0.35)
        const curve = new QuadraticBezierCurve3(a, mid, b)
        const colour = tone === "power" ? colours.power : colours.signal
        const arc = new Mesh(new TubeGeometry(curve, 48, 0.32, 6, false), new MeshBasicMaterial({ color: colour.clone().multiplyScalar(0.7), transparent: true, opacity: 0.85, depthWrite: false }))
        const dots = new InstancedMesh(new SphereGeometry(0.75, 12, 8), new MeshBasicMaterial({ color: colour }), 3)
        dots.frustumCulled = false
        linkGroup.add(arc, dots)
        links.push({ curve, dots })
      }
      this.moveDots(0)
      animate = !prefersReducedMotion() && (links.length > 0 || lit.some((l) => l.distance.some(Number.isFinite)))
      this.paintNets(0)
      stage.requestRender()
    },
    paintNets(now: number) {
      for (const l of lit) {
        l.distance.forEach((d, i) => {
          // steady glow, plus a bright band travelling outward from the source
          let k = 0.55
          if (animate && Number.isFinite(d)) {
            const phase = (((d - now * PULSE_SPEED) % PULSE_GAP) + PULSE_GAP) % PULSE_GAP
            k = 0.45 + 0.55 * Math.exp(-((Math.min(phase, PULSE_GAP - phase) / 5) ** 2))
          }
          l.mesh.setColorAt(i, tmpColour.copy(l.colour).multiplyScalar(k))
        })
        if (l.mesh.instanceColor) l.mesh.instanceColor.needsUpdate = true
      }
    },
    moveDots(now: number) {
      const still = prefersReducedMotion()
      for (const { curve, dots } of links) {
        for (let i = 0; i < 3; i++) {
          // three pulses a link, spread along it; without motion they sit still a third of the way apart
          const k = still ? (i + 0.5) / 3 : (((now * 0.45 + i / 3) % 1) + 1) % 1
          m4.makeTranslation(curve.getPoint(k))
          dots.setMatrixAt(i, m4)
        }
        dots.instanceMatrix.needsUpdate = true
      }
    },
    select(ref: string | null) {
      const g = ref ? groups.get(ref) : undefined
      pcb.updateWorldMatrix(true, true)
      selectBox.visible = !!g
      if (g) selectBox.box.copy(partBox(g).expandByScalar(0.3))
      stage.requestRender()
    },
    /** Where to look to see some parts: the middle of their boxes, and a distance that fits them. */
    frame(refs: string[]) {
      // measure from fresh matrices: no frame may have been drawn yet (a background tab draws none)
      pcb.updateWorldMatrix(true, true)
      const box = new Box3()
      for (const ref of refs) {
        const g = groups.get(ref)
        if (g) box.union(partBox(g))
      }
      if (box.isEmpty()) return null
      const size = box.getSize(new Vector3())
      // far enough to take in the parts' spread, never further out than the overview
      return { target: box.getCenter(new Vector3()), distance: Math.min(Math.max(w, h) * 2.0, Math.max(50, Math.hypot(size.x, size.z) * 1.55)) }
    },
    tick(now: number) {
      let changed = false
      const still = prefersReducedMotion()
      leds.forEach((l, ref) => {
        if (l.on === "blink") {
          const on = still || Math.floor(now) % 2 === 0
          if (l.sprite.visible !== on) {
            setLed(ref, on)
            changed = true
          }
        } else if (l.on === "serial") {
          const on = serial && !still && Math.sin(now * 31 + ref.length * 2) + Math.sin(now * 47) > 0.4
          if (l.sprite.visible !== on) {
            setLed(ref, on)
            changed = true
          }
        }
      })
      if (animate) {
        this.paintNets(now)
        this.moveDots(now)
        changed = true
      }
      if (changed) stage.requestRender()
    },
    pickable: [...groups.values()],
  }
  return api
}

/** One teardown board in 3D, driven by the lesson's focus and reporting the part clicked. */
export function BoardScene({ data, look, focus, selected, onPick, names, label }: BoardSceneProps & { data: BoardData; look: BoardLook }) {
  const solid = useSolid({ orbit: OVERVIEW, from: TOP, target: [0, 2, 0], distance: overviewDistance(data), fov: 30, width: 640, aspect: 0.66 })
  const labelRefs = React.useRef(new Map<string, HTMLSpanElement>())
  const scene = useScene(solid.stage, (kit) => {
    const api = build(kit, data, look)
    return { ...api, kit }
  })

  // a click: the part under the pointer, or nothing
  React.useEffect(() => {
    if (!scene || !solid.box.current) return
    return scene.kit.stage.onTap(solid.box.current, (x, y) => {
      let o: Object3D | null = scene.kit.stage.pick(x, y, scene.pickable)
      while (o && !o.userData.ref) o = o.parent
      onPick((o?.userData.ref as string | undefined) ?? null)
    })
  }, [scene, solid.box, onPick])

  // the focus: dim, light, fly there
  React.useEffect(() => {
    if (!scene) return
    scene.setFocus(focus)
    const view = focus ? scene.frame(focus.parts) : null
    scene.kit.stage.setView(view ? { ...view, orbit: { azimuth: -12, elevation: 52 } } : scene.overview(), true)
  }, [scene, focus])

  React.useEffect(() => scene?.select(selected), [scene, selected])

  // labels over the focused parts and the selected one
  const labels = { ...(focus?.labels ?? {}) }
  React.useEffect(() => {
    if (!scene) return
    scene.kit.root.updateWorldMatrix(true, true)
    const items = [...labelRefs.current].flatMap(([ref, el]) => {
      const g = scene.groups.get(ref)
      if (!g) return []
      const box = partBox(g)
      const top = new Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2)
      return [{ el, where: () => ({ ...scene.kit.stage.project(top), y: scene.kit.stage.project(top).y - 12 }) }]
    })
    // parts sit close together: lay the labels out as a set so none covers another
    const unpin = scene.kit.pinAll(items)
    scene.kit.stage.requestRender()
    return unpin
  }, [scene, focus])

  // the mouse resting on a part: a pointer and the part's name, so it's clear parts can be clicked
  const [hover, setHover] = React.useState<string | null>(null)
  const hoverLabel = React.useRef<HTMLSpanElement>(null)
  React.useEffect(() => {
    const el = solid.box.current
    if (!scene || !el) return
    let pending = 0
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.buttons || pending) return
      const box = el.getBoundingClientRect()
      const x = e.clientX - box.left
      const y = e.clientY - box.top
      pending = requestAnimationFrame(() => {
        pending = 0
        let o: Object3D | null = scene.kit.stage.pick(x, y, scene.pickable)
        while (o && !o.userData.ref) o = o.parent
        const ref = (o?.userData.ref as string | undefined) ?? null
        setHover(ref)
        el.style.cursor = ref ? "pointer" : ""
      })
    }
    const leave = () => {
      setHover(null)
      el.style.cursor = ""
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerleave", leave)
    return () => {
      cancelAnimationFrame(pending)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerleave", leave)
    }
  }, [scene, solid.box])
  const showHover = hover !== null && hover !== selected && !(focus?.labels && hover in focus.labels)
  React.useEffect(() => {
    const g = showHover && hover ? scene?.groups.get(hover) : undefined
    if (!scene || !g || !hoverLabel.current) return
    scene.kit.root.updateWorldMatrix(true, true)
    const box = partBox(g)
    const top = new Vector3((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2)
    return scene.kit.pin(hoverLabel.current, () => {
      const p = scene.kit.stage.project(top)
      return { x: p.x, y: p.y - 12 }
    })
  }, [scene, hover, showHover])

  useFrame((_, now) => scene?.tick(now), !!scene)

  return (
    <SolidView solid={solid} label={label} className="mx-auto">
      {Object.entries(labels).map(([ref, text]) => (
        <SolidLabel
          key={ref}
          boxed
          ref={(el) => {
            if (el) labelRefs.current.set(ref, el)
            else labelRefs.current.delete(ref)
          }}
        >
          {text}
        </SolidLabel>
      ))}
      {showHover && hover && (
        <SolidLabel key={`hover-${hover}`} ref={hoverLabel} boxed muted>
          {names?.[hover] ? `${hover} · ${names[hover]}` : hover}
        </SolidLabel>
      )}
    </SolidView>
  )
}
