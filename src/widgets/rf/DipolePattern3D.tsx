import * as React from "react"
import { BufferAttribute, BufferGeometry, Curve, CylinderGeometry, DoubleSide, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, MeshLambertMaterial, TubeGeometry, Vector3 } from "three"
import { useCopy } from "@/i18n/react"
import { trace } from "@/lab/colors"
import { fixed } from "@/lab/format"
import { prefersReducedMotion, useWidth } from "@/lab/hooks"
import { OrbitStage, themeColor } from "@/lab/three/stage"
import { PHI_STEPS, THETA_STEPS, analyse, capIndex, capPositions, patternRadii, sliceOutline, surfaceIndex, surfacePositions } from "./dipole"

/*
 * The dipole's radiation pattern as a solid. Loaded only when the reader picks 立体 in DipolePatternLab,
 * so three.js never weighs on the lesson itself.
 *
 * The wire lies along x, as in the flat view. The quarter between +y and +z is cut away, so the two cut
 * faces show the very outline of the flat polar plot. The view opens looking straight at the vertical cut,
 * where it reads like the flat picture, then swings round to show the doughnut.
 *
 * Units: the pattern's peak is 1. The wire is a rod from −1.25 to 1.25, not to scale (seen from the far
 * field the antenna is a point); it marks the axis the doughnut is threaded on. The ring is radius 1 in the
 * plane perpendicular to the wire: the peak of a half-wave dipole, the reference the longer ones fall short of.
 */

/** φ of the two cut faces: the vertical one (+y half-plane) and the horizontal one (+z half-plane). */
const CUT_VERTICAL = 0
const CUT_HORIZONTAL = Math.PI / 2
const ROD = 1.25
const FEED_GAP = 0.03
const FRONT = { azimuth: 0, elevation: 0 }
const VIEW = { azimuth: 58, elevation: 22 }
const DISTANCE = 5.4
/** The flat-looking first frame stays this long before the camera swings round, ms. */
const HOLD_MS = 500

const COPY = {
  zh: {
    wire: "天线",
    cut: "切面",
    caption: "拖动旋转。切开的这一面，就是平面图上的那条线。",
    label: (l: string, peak: number) => `立体方向图：长 ${l} 个波长的偶极子，最强方向与天线成 ${peak} 度。切掉了四分之一，切面上就是平面方向图。`,
  },
  en: {
    wire: "Antenna",
    cut: "Cut",
    caption: "Drag to turn it. The cut face is the curve from the 2D view.",
    label: (l: string, peak: number) =>
      `3D radiation pattern of a dipole ${l} wavelengths long; the strongest direction is at ${peak} degrees to the antenna. A quarter is cut away, and the cut face shows the 2D pattern.`,
  },
}

/** A polyline as a three.js curve, for a tube that follows it point by point. */
class Polyline extends Curve<Vector3> {
  points: Vector3[]
  constructor(points: Vector3[]) {
    super()
    this.points = points
  }
  getPoint(t: number, target = new Vector3()) {
    const f = t * (this.points.length - 1)
    const i = Math.min(this.points.length - 2, Math.floor(f))
    return target.lerpVectors(this.points[i], this.points[i + 1], f - i)
  }
}

function positionsOf(geometry: BufferGeometry, values: Float32Array) {
  const attribute = geometry.getAttribute("position") as BufferAttribute
  attribute.set(values)
  attribute.needsUpdate = true
  geometry.computeBoundingSphere()
}

/** Build the scene on a fresh canvas in `host`. Throws where WebGL can't be had. */
function build(host: HTMLElement, labels: { wire: HTMLElement; cut: HTMLElement }) {
  const canvas = document.createElement("canvas")
  canvas.className = "block"
  host.appendChild(canvas)
  let stage: OrbitStage
  try {
    stage = new OrbitStage(canvas, { orbit: prefersReducedMotion() ? VIEW : FRONT, distance: DISTANCE })
  } catch (error) {
    canvas.remove()
    throw error
  }

  const skin = new MeshLambertMaterial({ side: DoubleSide })
  const fill = new MeshBasicMaterial({ side: DoubleSide })
  const edge = new MeshBasicMaterial()
  const metal = new MeshBasicMaterial()
  const guide = new LineBasicMaterial()
  const recolor = () => {
    skin.color.copy(themeColor(trace.voltage))
    // a little self-light keeps the dark orange of the light theme from going muddy in the shade
    skin.emissive.copy(skin.color).multiplyScalar(0.25)
    // the cut faces: lighter than the skin, so they read as a solid slice and not as a hole
    fill.color.lerpColors(themeColor("var(--background)"), skin.color, 0.45)
    edge.color.copy(themeColor(trace.voltage))
    metal.color.copy(themeColor("var(--foreground)"))
    guide.color.copy(themeColor("var(--muted-foreground)"))
  }
  recolor()
  stage.onTheme(recolor)

  // the pattern: three quarters of the surface, the two cut faces, and their outlines
  const surface = new BufferGeometry()
  surface.setAttribute("position", new BufferAttribute(new Float32Array((THETA_STEPS + 1) * (PHI_STEPS + 1) * 3), 3))
  surface.setIndex(new BufferAttribute(surfaceIndex(), 1))
  const caps = [CUT_VERTICAL, CUT_HORIZONTAL].map((phi) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute("position", new BufferAttribute(new Float32Array((THETA_STEPS + 2) * 3), 3))
    geometry.setIndex(new BufferAttribute(capIndex(), 1))
    return { phi, geometry }
  })
  const outlines = new Group()
  stage.scene.add(new Mesh(surface, skin), ...caps.map((c) => new Mesh(c.geometry, fill)), outlines)

  // the wire, with the feed gap in the middle
  for (const side of [-1, 1]) {
    const rod = new Mesh(new CylinderGeometry(0.022, 0.022, ROD - FEED_GAP, 16), metal)
    rod.rotation.z = Math.PI / 2
    rod.position.x = (side * (ROD + FEED_GAP)) / 2
    stage.scene.add(rod)
  }
  // the reference ring: radius 1, perpendicular to the wire
  const ring = Array.from({ length: 129 }, (_, i) => {
    const a = (i / 128) * 2 * Math.PI
    return new Vector3(0, Math.cos(a), Math.sin(a))
  })
  stage.scene.add(new Line(new BufferGeometry().setFromPoints(ring), guide))

  const wireEnd = new Vector3(ROD, 0, 0)
  const cutAt = new Vector3()
  let size = { width: 1, height: 1 }
  const origin = new Vector3()
  /** Put a label's centre at (x, y) in canvas pixels, kept inside the canvas. */
  const put = (el: HTMLElement, x: number, y: number) => {
    const w = el.offsetWidth
    const h = el.offsetHeight
    const left = Math.max(0, Math.min(size.width - w, x - w / 2))
    const top = Math.max(0, Math.min(size.height - h, y - h / 2))
    el.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`
  }
  stage.afterRender = () => {
    // the antenna's name sits just past the end of the rod, on the line the rod points along, so it never covers it
    const end = stage.project(wireEnd)
    const mid = stage.project(origin)
    const len = Math.hypot(end.x - mid.x, end.y - mid.y) || 1
    const gap = 6 + Math.max(labels.wire.offsetWidth, labels.wire.offsetHeight) / 2
    put(labels.wire, end.x + ((end.x - mid.x) / len) * gap, end.y + ((end.y - mid.y) / len) * gap)
    const at = stage.project(cutAt)
    put(labels.cut, at.x, at.y)
    // the vertical cut faces +z: from behind, its label would float over the back of the solid
    labels.cut.style.opacity = stage.camera.position.z > 0.3 ? "1" : "0"
  }

  return {
    stage,
    resize(width: number, height: number) {
      size = { width, height }
      stage.setSize(width, height)
    },
    update(length: number) {
      const { max, peak } = analyse(length)
      const radii = patternRadii(length, max)
      positionsOf(surface, surfacePositions(radii, CUT_HORIZONTAL, CUT_VERTICAL + 2 * Math.PI))
      surface.computeVertexNormals()
      for (const cap of caps) positionsOf(cap.geometry, capPositions(radii, cap.phi))
      for (const old of outlines.children) (old as Mesh).geometry.dispose()
      outlines.clear()
      for (const phi of [CUT_VERTICAL, CUT_HORIZONTAL]) {
        const points = sliceOutline(radii, phi).map(([x, y, z]) => new Vector3(x, y, z))
        if (points.length > 1) outlines.add(new Mesh(new TubeGeometry(new Polyline(points), points.length * 2, 0.014, 6, false), edge))
      }
      // the cut's label sits inside the vertical cut face, halfway out along the strongest direction
      const r = radii[Math.round((peak / Math.PI) * THETA_STEPS)]
      cutAt.set(0.5 * r * Math.cos(peak), 0.5 * r * Math.sin(peak), 0)
      stage.requestRender()
    },
    dispose() {
      stage.dispose()
      canvas.remove()
    },
  }
}

/** The 3D view for DipolePatternLab: the same pattern, as a solid you can turn. */
export default function DipolePattern3D({ length }: { length: number }) {
  const t = useCopy(COPY)
  const [box, width] = useWidth<HTMLDivElement>(300)
  const height = Math.round(width * 0.92)
  const host = React.useRef<HTMLDivElement>(null)
  const wire = React.useRef<HTMLSpanElement>(null)
  const cut = React.useRef<HTMLSpanElement>(null)
  const scene = React.useRef<ReturnType<typeof build>>(null)
  const [failure, setFailure] = React.useState<{ error: unknown }>()
  const { peakDeg } = React.useMemo(() => analyse(length), [length])
  const latest = React.useRef({ length, width, height })
  latest.current = { length, width, height }

  React.useEffect(() => {
    let built: ReturnType<typeof build>
    try {
      built = build(host.current!, { wire: wire.current!, cut: cut.current! })
    } catch (error) {
      setFailure({ error })
      return
    }
    built.stage.onLost = () => setFailure({ error: new Error("WebGL context lost") })
    built.stage.enableOrbit(box.current!)
    built.resize(latest.current.width, latest.current.height)
    built.update(latest.current.length)
    scene.current = built
    const swing = prefersReducedMotion() ? 0 : window.setTimeout(() => built.stage.setOrbit(VIEW, true), HOLD_MS)
    return () => {
      window.clearTimeout(swing)
      scene.current = null
      built.dispose()
    }
  }, [box])

  React.useEffect(() => scene.current?.update(length), [length])
  React.useEffect(() => scene.current?.resize(width, height), [width, height])

  // drawing failed: let <Solid> put the flat picture back
  if (failure) throw failure.error

  return (
    <figure>
      <div
        ref={box}
        role="img"
        aria-label={t.label(fixed(length, 2), Math.round(peakDeg))}
        tabIndex={0}
        className="relative w-[300px] max-w-full cursor-grab select-none rounded-md active:cursor-grabbing"
        // a finger swiping up or down still scrolls the page; sideways it turns the model
        style={{ height, touchAction: "pan-y" }}
      >
        <div ref={host} className="absolute inset-0" />
        <span ref={wire} aria-hidden className="pointer-events-none absolute top-0 left-0 text-caption whitespace-nowrap text-muted-foreground">
          {t.wire}
        </span>
        <span ref={cut} aria-hidden className="pointer-events-none absolute top-0 left-0 text-caption whitespace-nowrap text-foreground">
          {t.cut}
        </span>
      </div>
      <figcaption className="mt-1 max-w-[300px] text-center text-caption text-muted-foreground">{t.caption}</figcaption>
    </figure>
  )
}
