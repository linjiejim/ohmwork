import * as React from "react"
import { BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, Vector3 } from "three"
import { useCopy } from "@/i18n/react"
import { trace } from "@/lab/colors"
import { fixed } from "jim-learn/kit/lab"
import { paint, shaded, tube } from "@/lab/three/parts"
import { SolidLabel, SolidView, useScene, useSolid, type SceneKit } from "@/lab/three/solid"
import { mix, themeColor } from "@/lab/three/stage"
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

function positionsOf(geometry: BufferGeometry, values: Float32Array) {
  const attribute = geometry.getAttribute("position") as BufferAttribute
  attribute.set(values)
  attribute.needsUpdate = true
  geometry.computeBoundingSphere()
}

function build({ stage, root, pin, onTheme }: SceneKit, labels: { wire: HTMLElement; cut: HTMLElement }) {
  const skin = shaded()
  skin.side = DoubleSide
  const fill = new MeshBasicMaterial({ side: DoubleSide })
  const edge = new MeshBasicMaterial()
  const metal = new MeshBasicMaterial()
  const guide = new LineBasicMaterial()
  onTheme(() => {
    const orange = themeColor(trace.voltage)
    paint(skin, orange)
    // the cut faces: lighter than the skin, so they read as a solid slice and not as a hole
    fill.color.copy(mix(themeColor("var(--background)"), orange, 0.45))
    edge.color.copy(orange)
    metal.color.copy(themeColor("var(--foreground)"))
    guide.color.copy(themeColor("var(--muted-foreground)"))
  })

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
  root.add(new Mesh(surface, skin), ...caps.map((c) => new Mesh(c.geometry, fill)), outlines)

  // the wire, with the feed gap in the middle
  for (const side of [-1, 1]) {
    const rod = new Mesh(new CylinderGeometry(0.022, 0.022, ROD - FEED_GAP, 16), metal)
    rod.rotation.z = Math.PI / 2
    rod.position.x = (side * (ROD + FEED_GAP)) / 2
    root.add(rod)
  }
  // the reference ring: radius 1, perpendicular to the wire
  const ring = Array.from({ length: 129 }, (_, i) => {
    const a = (i / 128) * 2 * Math.PI
    return new Vector3(0, Math.cos(a), Math.sin(a))
  })
  root.add(new Line(new BufferGeometry().setFromPoints(ring), guide))

  const origin = new Vector3()
  const wireEnd = new Vector3(ROD, 0, 0)
  const cutAt = new Vector3()
  const cutFaces = new Vector3(0, 0, 1)
  // the antenna's name just past the end of the rod, so it never covers it
  pin(labels.wire, () => stage.beyond(origin, wireEnd, labels.wire))
  // the cut's name just past the tip of the vertical cut face's main lobe (a narrow lobe has no room for it
  // inside); from behind, it would float over the back of the solid
  pin(labels.cut, () => (stage.facing(cutAt, cutFaces) ? stage.beyond(origin, cutAt, labels.cut) : null))

  return {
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
        if (points.length > 1) outlines.add(new Mesh(tube(points, 0.014), edge))
      }
      // the tip of the main lobe on the vertical cut: its outline along the strongest direction
      const r = radii[Math.round((peak / Math.PI) * THETA_STEPS)]
      cutAt.set(r * Math.cos(peak), r * Math.sin(peak), 0)
      stage.requestRender()
    },
  }
}

/** The 3D view for DipolePatternLab: the same pattern, as a solid you can turn. */
export default function DipolePattern3D({ length }: { length: number }) {
  const t = useCopy(COPY)
  const solid = useSolid({ orbit: { azimuth: 58, elevation: 22 }, distance: 5.4 })
  const wire = React.useRef<HTMLSpanElement>(null)
  const cut = React.useRef<HTMLSpanElement>(null)
  const scene = useScene(solid.stage, (kit) => build(kit, { wire: wire.current!, cut: cut.current! }))
  const { peakDeg } = React.useMemo(() => analyse(length), [length])

  React.useEffect(() => scene?.update(length), [scene, length])

  return (
    <figure>
      <SolidView solid={solid} label={t.label(fixed(length, 2), Math.round(peakDeg))}>
        <SolidLabel ref={wire} muted>
          {t.wire}
        </SolidLabel>
        <SolidLabel ref={cut}>{t.cut}</SolidLabel>
      </SolidView>
      <figcaption className="mt-1 max-w-[300px] text-center text-caption text-muted-foreground">{t.caption}</figcaption>
    </figure>
  )
}
