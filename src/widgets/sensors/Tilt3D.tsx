import * as React from "react"
import { BoxGeometry, BufferAttribute, BufferGeometry, EdgesGeometry, Group, Line, LineBasicMaterial, LineDashedMaterial, LineSegments, Mesh, Vector3 } from "three"
import { useCopy } from "@/i18n/react"
import { trace } from "@/lab/colors"
import { Arrows, paint, shaded, tube } from "@/lab/three/parts"
import { SolidLabel, SolidView, useScene, useSolid, type SceneKit } from "@/lab/three/solid"
import { mix, themeColor } from "@/lab/three/stage"

/*
 * TiltLab's 3D view: the board itself, turning on its Y axis, with gravity split along its X and Z axes.
 *
 * World axes: y up, the camera starts on +z. The board's Y axis is the axle it turns on, along world −z
 * through the origin; a positive tilt θ lifts the +X end (a turn of θ about world +z). The vectors stand on
 * the axle just in front of the board (ANCHOR), in the plane the flat picture is drawn in, so the opening
 * view, straight in, is that picture: the board edge-on, gravity and its two shares.
 *
 * Gravity, 1 g, is G long. Each share is drawn as the part of gravity along that axis (−aₓ along X, −a_z along
 * Z), the sensor's readings with the sign flipped, as in the flat picture.
 */

const G = 1
const BOARD = { length: 2, thickness: 0.06, width: 1.4 }
const ANCHOR = new Vector3(0, 0, BOARD.width / 2 + 0.15)
/** The board's X and Z axes, drawn on its top face beside the chip as breakout boards print them (board coordinates); its Y axis is the axle. */
const TRIAD = { at: new Vector3(-0.66, BOARD.thickness / 2 + 0.004, 0.38), length: 0.42 }
const AX_COLOR = trace.second
const AZ_COLOR = trace.third

const COPY = {
  zh: {
    x: "X",
    z: "Z",
    axle: "Y（转轴）",
    gravity: "重力 1 g",
    caption: "拖动旋转。板子绕自己的 Y 轴（转轴）倾斜，重力只分到 X、Z 两根轴上，所以 Y 轴读数一直是 0。",
    label: (theta: number) => `立体图：一块绕 Y 轴倾斜 ${theta} 度的电路板，重力被分解到板子的 X 轴和 Z 轴上。`,
  },
  en: {
    x: "X",
    z: "Z",
    axle: "Y (axle)",
    gravity: "Gravity 1 g",
    caption: "Drag to turn it. The board tilts about its own Y axis (the axle), so gravity only splits between X and Z, and the Y axis keeps reading 0.",
    label: (theta: number) => `3D view: a circuit board tilted ${theta} degrees about its Y axis, with gravity split along the board's X and Z axes.`,
  },
}

function build({ stage, root, pin, onTheme }: SceneKit, labels: Record<"x" | "z" | "axle" | "gravity", HTMLElement>) {
  const boardPaint = shaded()
  const chipPaint = shaded()
  const edgePaint = new LineBasicMaterial()
  const guidePaint = shaded()
  const gravityPaint = shaded()
  const axPaint = shaded()
  const azPaint = shaded()
  const level = new LineDashedMaterial({ dashSize: 0.06, gapSize: 0.06 })
  const helper = new LineDashedMaterial({ dashSize: 0.04, gapSize: 0.04 })
  onTheme(() => {
    const background = themeColor("var(--background)")
    const foreground = themeColor("var(--foreground)")
    paint(boardPaint, mix(background, foreground, 0.12), 0.5)
    paint(chipPaint, mix(background, foreground, 0.85), 0.3)
    edgePaint.color.copy(themeColor("var(--muted-foreground)"))
    paint(guidePaint, themeColor("var(--muted-foreground)"), 0.4)
    paint(gravityPaint, themeColor("var(--faint-foreground)"), 0.4)
    paint(axPaint, themeColor(AX_COLOR))
    paint(azPaint, themeColor(AZ_COLOR))
    level.color.copy(themeColor("var(--border)"))
    helper.color.copy(themeColor("var(--faint-foreground)"))
  })

  // the board and its chip turn together about the axle
  const board = new Group()
  const slab = new BoxGeometry(BOARD.length, BOARD.thickness, BOARD.width)
  const chip = new Mesh(new BoxGeometry(0.3, 0.05, 0.3), chipPaint)
  chip.position.y = BOARD.thickness / 2 + 0.025
  board.add(new Mesh(slab, boardPaint), new LineSegments(new EdgesGeometry(slab), edgePaint), chip)
  // the axle: the board's Y axis, along world −z
  const axleBack = new Vector3(0, 0, -BOARD.width / 2 - 0.45)
  const axle = new Mesh(tube([ANCHOR, axleBack], 0.012), guidePaint)
  // level reference through the anchor, like the dashed horizon in the flat picture
  const horizon = new Line(new BufferGeometry().setFromPoints([new Vector3(-1.5, 0, ANCHOR.z), new Vector3(1.5, 0, ANCHOR.z)]), level)
  horizon.computeLineDistances()
  // the board's X and Z: they turn with the board
  const triad = new Arrows(2, guidePaint, { radius: 0.009, head: 0.08, headRadius: 0.032 })
  const axes = [new Vector3(1, 0, 0), new Vector3(0, 1, 0)]
  axes.forEach((d, i) => triad.set(i, TRIAD.at, d.clone().multiplyScalar(TRIAD.length)))
  triad.commit()
  board.add(triad.group)
  const gravity = new Arrows(1, gravityPaint, { radius: 0.03, head: 0.13, headRadius: 0.07 })
  const ax = new Arrows(1, axPaint, { radius: 0.018, head: 0.1, headRadius: 0.045 })
  const az = new Arrows(1, azPaint, { radius: 0.018, head: 0.1, headRadius: 0.045 })
  const parallelogram = new Line(new BufferGeometry(), helper)
  parallelogram.geometry.setAttribute("position", new BufferAttribute(new Float32Array(9), 3))
  parallelogram.frustumCulled = false
  root.add(board, axle, horizon, gravity.group, ax.group, az.group, parallelogram)
  gravity.set(0, ANCHOR, new Vector3(0, -G, 0))
  gravity.commit()

  const xHat = new Vector3()
  const zHat = new Vector3()
  const gravityTip = ANCHOR.clone().add(new Vector3(0, -G, 0))
  // axis names just past the tips of the triad's arrows, wherever the board has turned them
  const onBoard = (v: Vector3) => board.localToWorld(v.clone())
  const triadName = (i: number, el: HTMLElement) => () => {
    board.updateMatrixWorld()
    return stage.beyond(onBoard(TRIAD.at), onBoard(TRIAD.at.clone().addScaledVector(axes[i], TRIAD.length)), el, 3)
  }
  pin(labels.x, triadName(0, labels.x))
  pin(labels.z, triadName(1, labels.z))
  pin(labels.axle, () => stage.beyond(ANCHOR, axleBack, labels.axle))
  pin(labels.gravity, () => {
    const p = stage.project(gravityTip)
    return { x: p.x, y: p.y + 16 }
  })

  return {
    update(theta: number, aX: number, aZ: number) {
      const r = (theta * Math.PI) / 180
      board.rotation.z = r
      xHat.set(Math.cos(r), Math.sin(r), 0)
      zHat.set(-Math.sin(r), Math.cos(r), 0)
      // gravity's share along each axis
      const xShare = xHat.clone().multiplyScalar(-G * aX)
      const zShare = zHat.clone().multiplyScalar(-G * aZ)
      ax.set(0, ANCHOR, xShare)
      az.set(0, ANCHOR, zShare)
      ax.commit()
      az.commit()
      const xTip = ANCHOR.clone().add(xShare)
      const zTip = ANCHOR.clone().add(zShare)
      const sumTip = xTip.clone().add(zShare)
      const p = parallelogram.geometry.getAttribute("position") as BufferAttribute
      p.setXYZ(0, xTip.x, xTip.y, xTip.z)
      p.setXYZ(1, sumTip.x, sumTip.y, sumTip.z)
      p.setXYZ(2, zTip.x, zTip.y, zTip.z)
      p.needsUpdate = true
      parallelogram.computeLineDistances()
      stage.requestRender()
    },
  }
}

/** The 3D view for TiltLab: the tilted board, its axes, and gravity split along them. */
export default function Tilt3D({ theta, ax, az }: { theta: number; ax: number; az: number }) {
  const t = useCopy(COPY)
  // the camera looks a little below the axle: the gravity arrow hangs a whole 1 g below it
  const solid = useSolid({ orbit: { azimuth: -28, elevation: 30 }, target: [0, -0.3, 0], distance: 5.6, fov: 30, width: 280, aspect: 0.9 })
  const refs = {
    x: React.useRef<HTMLSpanElement>(null),
    z: React.useRef<HTMLSpanElement>(null),
    axle: React.useRef<HTMLSpanElement>(null),
    gravity: React.useRef<HTMLSpanElement>(null),
  }
  const scene = useScene(solid.stage, (kit) =>
    build(kit, { x: refs.x.current!, z: refs.z.current!, axle: refs.axle.current!, gravity: refs.gravity.current! }),
  )

  React.useEffect(() => scene?.update(theta, ax, az), [scene, theta, ax, az])

  return (
    <figure className="flex flex-col items-center">
      <SolidView solid={solid} label={t.label(theta)}>
        <SolidLabel ref={refs.x} muted>
          {t.x}
        </SolidLabel>
        <SolidLabel ref={refs.z} muted>
          {t.z}
        </SolidLabel>
        <SolidLabel ref={refs.axle} muted>
          {t.axle}
        </SolidLabel>
        <SolidLabel ref={refs.gravity} muted>
          {t.gravity}
        </SolidLabel>
      </SolidView>
      <figcaption className="mt-1 max-w-[280px] text-center text-caption text-muted-foreground">{t.caption}</figcaption>
    </figure>
  )
}
