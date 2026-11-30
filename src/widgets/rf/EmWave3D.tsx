import * as React from "react"
import { BufferAttribute, BufferGeometry, ConeGeometry, Line, LineBasicMaterial, Mesh, Vector3 } from "three"
import { useCopy } from "@/i18n/react"
import { trace } from "@/lab/colors"
import { Arrows, paint, shaded, tube } from "@/lab/three/parts"
import { SolidLabel, SolidView, useScene, useSolid, type SceneKit } from "@/lab/three/solid"
import { mix, themeColor } from "@/lab/three/stage"
import { C, SPAN, wave } from "./em-wave"

/*
 * EmWaveLab's 3D view: one metre of a travelling wave, the electric field as vertical arrows and the magnetic
 * field as horizontal ones, both standing on the line the wave travels along.
 *
 *   x  direction of travel: position z (0 … 1 m) at world x = (z − 0.5) · 3.2
 *   y  electric field E, up to ±0.75
 *   z  magnetic field B, up to ±0.75 (E × B points along +x, the way the wave goes)
 *
 * It opens looking straight in, where only the electric field shows, like the flat plot, then swings round
 * so the magnetic field comes out of the page.
 */

const LENGTH = 3.2
const AMP = 0.75
/** Arrows per field: enough for six or so a wave at 3 GHz, ten waves to the metre. */
const ARROWS = 64
/** Points on the line through the arrow tips. */
const OUTLINE = 320

const E_COLOR = trace.voltage
const B_COLOR = trace.second

const COPY = {
  zh: {
    e: "电场 E",
    b: "磁场 B",
    travel: "前进方向",
    caption: "拖动旋转。电场竖着振，磁场横着振，它们和前进方向两两垂直。",
    label: (n: string) => `立体图：一米长的电磁波，电场是竖直的箭头，磁场是水平的箭头，同起同落，沿着中间的轴往前传。这一米里有 ${n} 个波。`,
  },
  en: {
    e: "Electric field E",
    b: "Magnetic field B",
    travel: "Direction of travel",
    caption: "Drag to turn it. The electric field swings up and down, the magnetic field side to side, and both are at right angles to the direction of travel.",
    label: (n: string) =>
      `3D view: one metre of an electromagnetic wave, the electric field as vertical arrows and the magnetic field as horizontal ones, rising and falling together as they travel along the axis. ${n} waves fit in this metre.`,
  },
}

const xOf = (z: number) => (z / SPAN - 0.5) * LENGTH

function outline(material: LineBasicMaterial) {
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(new Float32Array((OUTLINE + 1) * 3), 3))
  const line = new Line(geometry, material)
  line.frustumCulled = false
  return line
}

function build({ stage, root, pin, onTheme }: SceneKit, labels: Record<"e" | "b" | "travel", HTMLElement>) {
  const ePaint = shaded()
  const bPaint = shaded()
  const eLine = new LineBasicMaterial()
  const bLine = new LineBasicMaterial()
  const axisPaint = shaded()
  onTheme(() => {
    const background = themeColor("var(--background)")
    const e = themeColor(E_COLOR)
    const b = themeColor(B_COLOR)
    paint(ePaint, e)
    paint(bPaint, b)
    eLine.color.copy(mix(background, e, 0.7))
    bLine.color.copy(mix(background, b, 0.7))
    paint(axisPaint, themeColor("var(--muted-foreground)"), 0.4)
  })

  const eArrows = new Arrows(ARROWS + 1, ePaint, { radius: 0.011, head: 0.07, headRadius: 0.03 })
  const bArrows = new Arrows(ARROWS + 1, bPaint, { radius: 0.011, head: 0.07, headRadius: 0.03 })
  const eOutline = outline(eLine)
  const bOutline = outline(bLine)
  // the line the wave travels along, with an arrowhead at the far end
  const start = new Vector3(-LENGTH / 2 - 0.1, 0, 0)
  const end = new Vector3(LENGTH / 2 + 0.25, 0, 0)
  const head = new Mesh(new ConeGeometry(0.045, 0.14, 16), axisPaint)
  head.rotation.z = -Math.PI / 2
  head.position.set(end.x + 0.07, 0, 0)
  root.add(eArrows.group, bArrows.group, eOutline, bOutline, new Mesh(tube([start, end], 0.014, 8), axisPaint), head)

  const eAt = new Vector3(-LENGTH / 2 - 0.05, AMP + 0.2, 0)
  const bAt = new Vector3(-LENGTH / 2 - 0.05, 0, AMP + 0.25)
  pin(labels.e, () => stage.project(eAt))
  pin(labels.b, () => stage.project(bAt))
  pin(labels.travel, () => stage.beyond(start, end, labels.travel, 14))

  const from = new Vector3()
  const along = new Vector3()
  return {
    update(frequency: number, time: number) {
      for (let i = 0; i <= ARROWS; i++) {
        const z = (SPAN * i) / ARROWS
        const v = wave(z, frequency, time) * AMP
        from.set(xOf(z), 0, 0)
        eArrows.set(i, from, along.set(0, v, 0))
        bArrows.set(i, from, along.set(0, 0, v))
      }
      eArrows.commit()
      bArrows.commit()
      const e = eOutline.geometry.getAttribute("position") as BufferAttribute
      const b = bOutline.geometry.getAttribute("position") as BufferAttribute
      for (let i = 0; i <= OUTLINE; i++) {
        const z = (SPAN * i) / OUTLINE
        const v = wave(z, frequency, time) * AMP
        e.setXYZ(i, xOf(z), v, 0)
        b.setXYZ(i, xOf(z), 0, v)
      }
      e.needsUpdate = true
      b.needsUpdate = true
      stage.requestRender()
    },
  }
}

/** The 3D view for EmWaveLab: electric and magnetic fields at right angles along the direction of travel. */
export default function EmWave3D({ frequency, time }: { frequency: number; time: number }) {
  const t = useCopy(COPY)
  const solid = useSolid({ orbit: { azimuth: 34, elevation: 20 }, distance: 6.6, fov: 28, width: 600, aspect: 0.5 })
  const refs = { e: React.useRef<HTMLSpanElement>(null), b: React.useRef<HTMLSpanElement>(null), travel: React.useRef<HTMLSpanElement>(null) }
  const scene = useScene(solid.stage, (kit) => build(kit, { e: refs.e.current!, b: refs.b.current!, travel: refs.travel.current! }))

  React.useEffect(() => scene?.update(frequency, time), [scene, frequency, time])

  return (
    <figure className="flex flex-col items-center">
      <SolidView solid={solid} label={t.label(((SPAN * frequency) / C).toFixed(1))}>
        <SolidLabel ref={refs.e} color={E_COLOR}>
          {t.e}
        </SolidLabel>
        <SolidLabel ref={refs.b} color={B_COLOR}>
          {t.b}
        </SolidLabel>
        <SolidLabel ref={refs.travel} muted>
          {t.travel}
        </SolidLabel>
      </SolidView>
      <figcaption className="mt-2 max-w-[520px] text-center text-caption text-muted-foreground">{t.caption}</figcaption>
    </figure>
  )
}
