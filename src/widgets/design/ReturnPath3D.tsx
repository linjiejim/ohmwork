import * as React from "react"
import { BoxGeometry, BufferGeometry, ConeGeometry, DoubleSide, ExtrudeGeometry, Group, Line, LineBasicMaterial, LineDashedMaterial, LineLoop, Mesh, MeshBasicMaterial, Shape, ShapeGeometry, Vector3, type Material } from "three"
import { useCopy } from "@/i18n/react"
import { trace } from "@/lab/colors"
import type { Pt } from "@/lab"
import { paint, shaded, tube } from "@/lab/three/parts"
import { SolidLabel, SolidView, useScene, useSolid, type SceneKit } from "@/lab/three/solid"
import { mix, themeColor, type Orbit } from "@/lab/three/stage"
import { catVar } from "@/lib/categorical"
import { A, ARCS, AROUND_SLOT, B, EXTRA_LOOP, PLANE_BOX, SLOT_BOX, TRACE, UNDER_TRACE } from "./return-path"

/*
 * ReturnPathLab's 3D view: the top layer lifted off the ground plane, so the return current can be seen
 * running in the plane under the trace (or not).
 *
 * The flat picture's top view, 320 × 220 px, maps onto the plane y = 0 at 100 px per unit:
 *   world x = (px − 160) / 100,  world z = (py − 110) / 100
 * The top layer floats at y = LIFT; on a real board the two are a fraction of a millimetre apart. The
 * chips at A and B reach down to the plane: that is where the current leaves the trace and comes back.
 * It opens looking straight down, like the flat picture, then tilts to show the gap between the layers.
 */

const LIFT = 0.55
const PLANE_THICKNESS = 0.03
const BAND = 0.12
const TOP: Orbit = { azimuth: 0, elevation: 88 }

const COPY = {
  zh: {
    trace: "信号线（顶层）",
    plane: "地平面",
    slot: "槽",
    bigger: "回路变大",
    caption: "拖动旋转。两层之间的距离放大了。频率高时，地平面里的回流正好落在信号线的正下方。",
    label: (share: number, slot: boolean) =>
      `立体图：顶层的信号线从 A 绕到 B，下面一层是地平面，回流电流在地平面里从 B 流回 A。约 ${share}% 的回流贴在信号线正下方${slot ? "，地平面上有一条槽挡在信号线下面" : ""}。`,
  },
  en: {
    trace: "Top-layer trace",
    plane: "Ground plane",
    slot: "Slot",
    bigger: "Bigger loop",
    caption: "Drag to turn it. The gap between the layers is exaggerated. At high frequency the return current in the plane runs right under the signal trace.",
    label: (share: number, slot: boolean) =>
      `3D view: the signal trace on the top layer runs from A around to B, the ground plane is the layer below, and the return current flows in the plane from B back to A. About ${share}% of it runs right under the trace${slot ? ", and a slot in the plane cuts across under the trace" : ""}.`,
  },
}

const wx = (px: number) => (px - 160) / 100
const wz = (py: number) => (py - 110) / 100
const at = ([px, py]: Pt, y: number) => new Vector3(wx(px), y, wz(py))

/** A flat outline in the flat picture's coordinates, as a three.js shape lying on the plane (shape y = −world z). */
function shapeOf(points: Pt[]) {
  const shape = new Shape()
  points.forEach(([px, py], i) => (i ? shape.lineTo(wx(px), -wz(py)) : shape.moveTo(wx(px), -wz(py))))
  shape.closePath()
  return shape
}

/** The plane's outline, with the slot cut in from its far edge when there is one. */
function planeOutline(slot: boolean): Pt[] {
  const { x0, y0, x1, y1 } = PLANE_BOX
  if (!slot) return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
  const s = SLOT_BOX
  return [[x0, y0], [s.x0, y0], [s.x0, s.y1], [s.x1, s.y1], [s.x1, y0], [x1, y0], [x1, y1], [x0, y1]]
}

/** A flat strip of boxes along a path, `width` wide, lying at height y. Corners overlap, so the material must be opaque. */
function strip(points: Pt[], width: number, y: number, height: number, material: Material) {
  const group = new Group()
  for (let i = 0; i < points.length - 1; i++) {
    const a = at(points[i], y)
    const b = at(points[i + 1], y)
    const length = a.distanceTo(b)
    const box = new Mesh(new BoxGeometry(length + width, height, width), material)
    box.position.copy(a).add(b).multiplyScalar(0.5)
    box.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
    group.add(box)
  }
  return group
}

type Labels = Record<"trace" | "plane" | "slot" | "bigger" | "a" | "b", HTMLElement>

function build({ stage, root, pin, onTheme }: SceneKit, labels: Labels) {
  const planePaint = shaded()
  const arcPaints = ARCS.map(() => new MeshBasicMaterial())
  const bandPaint = new MeshBasicMaterial()
  const loopPaint = new MeshBasicMaterial({ side: DoubleSide })
  const tracePaint = shaded()
  const chipPaint = shaded()
  const legPaint = shaded()
  const flowPaint = shaded()
  const layerPaint = new MeshBasicMaterial({ transparent: true, opacity: 0.08, depthWrite: false, side: DoubleSide })
  const layerEdge = new LineBasicMaterial()
  const dropPaint = new LineDashedMaterial({ dashSize: 0.04, gapSize: 0.04 })
  let share = 0
  let colors = { plane: themeColor(catVar("amber", true)), current: themeColor(trace.current), loop: themeColor("var(--destructive)") }
  const shade = () => {
    // fills are opaque mixes over the plane's colour, the way the flat picture lays translucent strokes over it
    for (const [i, a] of ARCS.entries()) arcPaints[i].color.copy(mix(colors.plane, colors.current, 0.2 + 0.8 * (1 - share) * a.weight))
    bandPaint.color.copy(mix(colors.plane, colors.current, 0.12 + 0.6 * share))
    loopPaint.color.copy(mix(colors.plane, colors.loop, 0.35 * share))
  }
  onTheme(() => {
    const background = themeColor("var(--background)")
    const foreground = themeColor("var(--foreground)")
    colors = { plane: mix(background, themeColor(catVar("amber")), 0.32), current: themeColor(trace.current), loop: themeColor("var(--destructive)") }
    paint(planePaint, colors.plane, 0.15)
    paint(tracePaint, foreground, 0.3)
    paint(chipPaint, mix(background, foreground, 0.85), 0.3)
    paint(legPaint, themeColor("var(--muted-foreground)"), 0.4)
    paint(flowPaint, colors.current)
    layerPaint.color.copy(foreground)
    layerEdge.color.copy(themeColor("var(--border)"))
    dropPaint.color.copy(themeColor("var(--muted-foreground)"))
    shade()
  })

  // the ground plane: a slab whose top face is y = 0, rebuilt when the slot comes or goes
  const plane = new Mesh(new BufferGeometry(), planePaint)
  plane.rotation.x = -Math.PI / 2
  plane.position.y = -PLANE_THICKNESS
  const returns = new Group()
  const arcs = new Group()
  ARCS.forEach((a, i) => arcs.add(new Mesh(tube(a.points.map((p) => at(p, 0.006)), 0.009, 5), arcPaints[i])))
  const band = new Group()
  const loop = new Mesh(new BufferGeometry(), loopPaint)
  loop.rotation.x = -Math.PI / 2
  loop.position.y = 0.002
  returns.add(arcs, band, loop)

  // the top layer: a faint sheet with an outline, the trace on it, the two chips, and their legs down to the plane
  const { x0, y0, x1, y1 } = PLANE_BOX
  const sheetOutline: Pt[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
  const sheet = new Mesh(new ShapeGeometry(shapeOf(sheetOutline)), layerPaint)
  sheet.rotation.x = -Math.PI / 2
  sheet.position.y = LIFT - 0.012
  const edge = new LineLoop(new BufferGeometry().setFromPoints(sheetOutline.map((p) => at(p, LIFT - 0.012))), layerEdge)
  const traceStrip = strip(TRACE, 0.028, LIFT, 0.014, tracePaint)
  const chips = [A, B].map((p) => {
    const chip = new Mesh(new BoxGeometry(0.24, 0.07, 0.24), chipPaint)
    chip.position.copy(at(p, LIFT + 0.02))
    return chip
  })
  const legs = [A, B].map((p) => new Mesh(tube([at(p, LIFT - 0.02), at(p, 0)], 0.012), legPaint))
  // which way the current goes along the trace: A → B
  const flow = new Group()
  for (const [from, to, k] of [[TRACE[1], TRACE[2], 0.3], [TRACE[1], TRACE[2], 0.7], [TRACE[0], TRACE[1], 0.5], [TRACE[2], TRACE[3], 0.5]] as const) {
    const a = at(from, LIFT + 0.03)
    const b = at(to, LIFT + 0.03)
    const cone = new Mesh(new ConeGeometry(0.035, 0.09, 12), flowPaint)
    cone.position.lerpVectors(a, b, k)
    cone.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize())
    flow.add(cone)
  }
  // dashed plumb lines from the trace's two corners down to the plane: "right under the trace" is right here
  const drops = [TRACE[1], TRACE[2]].map((p) => {
    const line = new Line(new BufferGeometry().setFromPoints([at(p, LIFT - 0.01), at(p, 0.004)]), dropPaint)
    line.computeLineDistances()
    return line
  })
  root.add(plane, returns, sheet, edge, traceStrip, ...chips, ...legs, flow, ...drops)

  const traceAt = at([105, 60], LIFT)
  const planeAt = at([300, 210], 0)
  const slotAt = at([160, 40], 0)
  const biggerAt = at([160, 124], 0)
  let slotShown = false
  let biggerShown = false
  /** Projected point nudged up (positive px) or down (negative). */
  const above = (p: Vector3, px: number) => {
    const s = stage.project(p)
    return { x: s.x, y: s.y - px }
  }
  pin(labels.trace, () => above(traceAt, 14))
  // under the plane's front edge, on the page's background rather than on the amber
  pin(labels.plane, () => above(planeAt, -14))
  pin(labels.a, () => above(chips[0].position, 18))
  pin(labels.b, () => above(chips[1].position, 18))
  pin(labels.slot, () => (slotShown ? above(slotAt, 12) : null))
  // below the tip of the detour, off the shaded loop
  pin(labels.bigger, () => (biggerShown ? above(biggerAt, -16) : null))

  let lastSlot: boolean | undefined
  return {
    update(s: number, slot: boolean) {
      share = s
      if (slot !== lastSlot) {
        lastSlot = slot
        plane.geometry.dispose()
        plane.geometry = new ExtrudeGeometry(shapeOf(planeOutline(slot)), { depth: PLANE_THICKNESS, bevelEnabled: false })
        for (const old of band.children) (old as Mesh).geometry.dispose()
        band.clear()
        band.add(...strip(slot ? AROUND_SLOT : UNDER_TRACE, BAND, 0.003, 0.004, bandPaint).children)
        loop.geometry.dispose()
        loop.geometry = slot ? new ShapeGeometry(shapeOf(EXTRA_LOOP)) : new BufferGeometry()
      }
      arcs.visible = 1 - s > 0.02
      band.visible = s > 0.02
      loop.visible = slot && s > 0.02
      slotShown = slot
      biggerShown = slot && s > 0.5
      shade()
      stage.requestRender()
    },
  }
}

/** The 3D view for ReturnPathLab: the top layer and the ground plane, pulled apart. */
export default function ReturnPath3D({ share, slot }: { share: number; slot: boolean }) {
  const t = useCopy(COPY)
  const solid = useSolid({ orbit: { azimuth: 18, elevation: 36 }, from: TOP, distance: 5.6, fov: 30, width: 420, aspect: 0.78 })
  const refs = {
    trace: React.useRef<HTMLSpanElement>(null),
    plane: React.useRef<HTMLSpanElement>(null),
    slot: React.useRef<HTMLSpanElement>(null),
    bigger: React.useRef<HTMLSpanElement>(null),
    a: React.useRef<HTMLSpanElement>(null),
    b: React.useRef<HTMLSpanElement>(null),
  }
  const scene = useScene(solid.stage, (kit) =>
    build(kit, {
      trace: refs.trace.current!,
      plane: refs.plane.current!,
      slot: refs.slot.current!,
      bigger: refs.bigger.current!,
      a: refs.a.current!,
      b: refs.b.current!,
    }),
  )

  React.useEffect(() => scene?.update(share, slot), [scene, share, slot])

  return (
    <figure className="flex flex-col items-center">
      <SolidView solid={solid} label={t.label(Math.round(share * 100), slot)}>
        <SolidLabel ref={refs.trace}>{t.trace}</SolidLabel>
        <SolidLabel ref={refs.plane} muted>
          {t.plane}
        </SolidLabel>
        <SolidLabel ref={refs.slot} muted>
          {t.slot}
        </SolidLabel>
        <SolidLabel ref={refs.bigger} color="var(--destructive)">
          {t.bigger}
        </SolidLabel>
        <SolidLabel ref={refs.a}>A</SolidLabel>
        <SolidLabel ref={refs.b}>B</SolidLabel>
      </SolidView>
      <figcaption className="mt-2 max-w-[400px] text-center text-caption text-muted-foreground">{t.caption}</figcaption>
    </figure>
  )
}
