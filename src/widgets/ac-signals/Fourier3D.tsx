import * as React from "react"
import { Group, Mesh, MeshBasicMaterial, Vector3 } from "three"
import { useCopy } from "@/i18n/react"
import { trace } from "@/lab/colors"
import { tube } from "@/lab/three/parts"
import { SolidLabel, SolidView, useScene, useSolid, type SceneKit } from "@/lab/three/solid"
import { mix, themeColor, type Orbit } from "@/lab/three/stage"

/*
 * FourierLab's 3D view: the harmonics laid out one behind another along a frequency axis.
 *
 *   x  time, two periods:  world x = (t − 1) · 1.5   (−1.5 … 1.5)
 *   y  amplitude:          world y = v · 0.75
 *   z  frequency:          the sum in front, then harmonic 1, 2, 3 … going back. The row always spans the
 *                          same depth, so a few harmonics stand well apart and thirty still fit.
 *
 * The axes run along the floor (y = FLOOR) like a chart's baselines: time across the front, frequency
 * along the right-hand side. A parallel camera, so looking straight in the picture is exactly the flat
 * time plot, every harmonic overlaid behind their sum; turned 90° each sine wave collapses to a vertical
 * line as tall as its amplitude, side by side in order of frequency: the spectrum.
 */

const TIME = 1.5
const AMP = 0.75
const FLOOR = -1.05
/** Gap between the sum and the first harmonic, and the depth the harmonics share. */
const GAP = 0.4
const DEPTH = 2.6
const RIGHT = TIME + 0.15

/** The three viewpoints FourierLab's buttons swing to. */
export type FourierView = "time" | "angle" | "frequency"
const VIEWS: Record<FourierView, Orbit> = {
  time: { azimuth: 0, elevation: 0 },
  angle: { azimuth: 50, elevation: 22 },
  frequency: { azimuth: 90, elevation: 0 },
}

const COPY = {
  zh: {
    sum: "合成",
    fundamental: "基波",
    time: "时间",
    frequency: "频率",
    label: (n: number) => `立体图：${n} 个正弦波按频率从前往后排开，最前面是它们的和。正面看是时域波形，侧面看是频谱。`,
  },
  en: {
    sum: "Sum",
    fundamental: "Fundamental",
    time: "Time",
    frequency: "Frequency",
    label: (n: number) =>
      `3D view: ${n === 1 ? "1 sine wave" : `${n} sine waves`} lined up from front to back by frequency, with their sum in front. From the front it's the waveform in time; from the side it's the spectrum.`,
  },
}

/** One sine wave, b·sin(2π n t) over two periods, as points at depth z: about 20 points a cycle. */
function wave(n: number, b: number, z: number) {
  const count = Math.max(80, 40 * n)
  return Array.from({ length: count + 1 }, (_, k) => {
    const t = (2 * k) / count
    return new Vector3((t - 1) * TIME, b * Math.sin(2 * Math.PI * n * t) * AMP, z)
  })
}

type Labels = Record<"sum" | "fundamental" | "time" | "frequency", HTMLElement>

function build({ stage, root, pin, onTheme }: SceneKit, labels: Labels) {
  const sumPaint = new MeshBasicMaterial()
  const partPaint = new MeshBasicMaterial()
  const idealPaint = new MeshBasicMaterial()
  const axisPaint = new MeshBasicMaterial()
  onTheme(() => {
    const orange = themeColor(trace.voltage)
    sumPaint.color.copy(orange)
    // the parts in a lighter shade of the same colour, so the sum stands out in front of them
    partPaint.color.copy(mix(themeColor("var(--background)"), orange, 0.55))
    idealPaint.color.copy(themeColor("var(--faint-foreground)"))
    axisPaint.color.copy(themeColor("var(--muted-foreground)"))
  })
  // everything moves together so the row stays centred on the origin, where the camera looks
  const content = new Group()
  const waves = new Group()
  const axes = new Group()
  content.add(waves, axes)
  root.add(content)

  const at = { sum: new Vector3(), first: null as Vector3 | null, timeEnd: new Vector3(), timeStart: new Vector3(), freqStart: new Vector3(), freqEnd: new Vector3() }
  const world = (v: Vector3) => v.clone().add(content.position)
  const above = (p: Vector3, px = 12) => {
    const s = stage.project(world(p))
    return { x: s.x, y: s.y - px }
  }
  pin(labels.time, () => stage.beyond(world(at.timeStart), world(at.timeEnd), labels.time))
  pin(labels.frequency, () => stage.beyond(world(at.freqStart), world(at.freqEnd), labels.frequency))
  pin(labels.sum, () => stage.beyond(world(at.sum.clone().setX(0)), world(at.sum), labels.sum))
  pin(labels.fundamental, () => (at.first ? above(at.first) : null))

  return {
    update(terms: [number, number][], ideal: [number, number][]) {
      for (const group of [waves, axes]) {
        for (const old of group.children) (old as Mesh).geometry.dispose()
        group.clear()
      }
      const top = terms.reduce((m, [n]) => Math.max(m, n), 1)
      const dz = top > 1 ? DEPTH / (top - 1) : 0
      const zOf = (n: number) => -GAP - dz * (n - 1)
      const back = zOf(top)
      content.position.set(0, 0.12, -back / 2)

      for (const [n, b] of terms) waves.add(new Mesh(tube(wave(n, b, zOf(n)), 0.008, 5), partPaint))
      // the sum, in front: the same terms added up point by point
      const count = 600
      const sum = Array.from({ length: count + 1 }, (_, k) => {
        const t = (2 * k) / count
        const v = terms.reduce((acc, [n, b]) => acc + b * Math.sin(2 * Math.PI * n * t), 0)
        return new Vector3((t - 1) * TIME, v * AMP, 0)
      })
      waves.add(new Mesh(tube(sum, 0.016), sumPaint))
      waves.add(new Mesh(tube(ideal.map(([t, v]) => new Vector3((t - 1) * TIME, v * AMP, -0.02)), 0.006, 4), idealPaint))

      // the floor axes, and a tick on the frequency axis under every harmonic
      at.timeStart.set(-TIME, FLOOR, 0)
      at.timeEnd.set(RIGHT, FLOOR, 0)
      at.freqStart.set(RIGHT, FLOOR, 0)
      at.freqEnd.set(RIGHT, FLOOR, back - 0.25)
      axes.add(new Mesh(tube([at.timeStart, at.timeEnd], 0.005), axisPaint), new Mesh(tube([at.freqStart, at.freqEnd], 0.005), axisPaint))
      for (const [n] of terms) axes.add(new Mesh(tube([new Vector3(RIGHT, FLOOR, zOf(n)), new Vector3(RIGHT, FLOOR + 0.07, zOf(n))], 0.005), axisPaint))
      at.sum.set(-TIME, 0, 0)
      // the fundamental's name over its first crest, which stands above the sum's
      const b1 = terms.find(([n]) => n === 1)?.[1]
      at.first = b1 ? new Vector3(-0.75 * TIME, Math.abs(b1) * AMP, zOf(1)) : null
      stage.requestRender()
    },
    look(view: Orbit) {
      stage.setOrbit(view, true)
    },
  }
}

/**
 * The 3D view for FourierLab: harmonics in a row along frequency, their sum in front. `look` swings the camera
 * to a viewpoint; its `at` changes on every press, so pressing the same button twice swings back after a drag.
 * (The buttons and the caption live in FourierLab, so this lazily loaded chunk needs no UI components.)
 */
export default function Fourier3D({ terms, ideal, look }: { terms: [number, number][]; ideal: [number, number][]; look?: { view: FourierView; at: number } }) {
  const t = useCopy(COPY)
  const solid = useSolid({ orbit: VIEWS.angle, from: VIEWS.time, distance: 12, ortho: 1.6, width: 640, aspect: 0.56 })
  const refs = {
    sum: React.useRef<HTMLSpanElement>(null),
    fundamental: React.useRef<HTMLSpanElement>(null),
    time: React.useRef<HTMLSpanElement>(null),
    frequency: React.useRef<HTMLSpanElement>(null),
  }
  const scene = useScene(solid.stage, (kit) =>
    build(kit, { sum: refs.sum.current!, fundamental: refs.fundamental.current!, time: refs.time.current!, frequency: refs.frequency.current! }),
  )

  React.useEffect(() => scene?.update(terms, ideal), [scene, terms, ideal])
  React.useEffect(() => {
    if (look) scene?.look(VIEWS[look.view])
  }, [scene, look])

  return (
    <SolidView solid={solid} label={t.label(terms.length)} className="mx-auto">
      <SolidLabel ref={refs.sum} color={trace.voltage}>
        {t.sum}
      </SolidLabel>
      <SolidLabel ref={refs.fundamental} muted>
        {t.fundamental}
      </SolidLabel>
      <SolidLabel ref={refs.time} muted>
        {t.time}
      </SolidLabel>
      <SolidLabel ref={refs.frequency} muted>
        {t.frequency}
      </SolidLabel>
    </SolidView>
  )
}
