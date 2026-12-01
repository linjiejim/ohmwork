import * as React from "react"
import { Group, Vector3 } from "three"
import { prefersReducedMotion, useWidth } from "jim-learn/kit/lab"
import { FRONT, OrbitStage, disposeTree, type Orbit } from "./stage"

/*
 * The React side of a 3D view. A scene module (loaded lazily, see ../view3d.tsx) does three things:
 *
 *   const solid = useSolid({ orbit, from, distance })      // canvas, camera, drag, failure → flat picture
 *   const scene = useScene(solid.stage, (kit) => build(kit)) // put its objects in kit.root, pin its labels
 *   React.useEffect(() => scene?.update(props), [scene, …])  // and redraw with stage.requestRender()
 *
 * and renders <SolidView solid label> with its <SolidLabel>s inside.
 */

/** The flat-looking first frame stays this long before the camera swings round, ms. */
const HOLD_MS = 500

export interface SolidOptions {
  /** Where the camera settles. */
  orbit: Orbit
  /** Where it starts: the view that looks like the flat picture. It swings from here to `orbit` (straight to `orbit` for readers who asked for less motion). */
  from?: Orbit
  /** Camera distance from the origin, in scene units, and its vertical field of view in degrees. */
  distance: number
  fov?: number
  /** The point the camera orbits and looks at; the origin by default. */
  target?: [number, number, number]
  /** A parallel camera showing this much above and below the origin (scene units), instead of a perspective one. */
  ortho?: number
  /** Widest the view gets, px; its height as a share of its width. */
  width?: number
  aspect?: number
}

export interface Solid {
  stage: OrbitStage | null
  box: React.RefObject<HTMLDivElement | null>
  host: React.RefObject<HTMLDivElement | null>
  maxWidth: number
  height: number
}

/** The canvas and its camera. Throws (for <Solid> to catch) where WebGL can't be had or is lost. */
export function useSolid({ orbit, from = FRONT, distance, fov, ortho, target, width: maxWidth = 300, aspect = 0.92 }: SolidOptions): Solid {
  const [box, width] = useWidth<HTMLDivElement>(maxWidth)
  const height = Math.round(Math.min(width, maxWidth) * aspect)
  const host = React.useRef<HTMLDivElement>(null)
  const [stage, setStage] = React.useState<OrbitStage | null>(null)
  const [failure, setFailure] = React.useState<{ error: unknown }>()
  const first = React.useRef({ orbit, from, distance, fov, ortho, target })

  React.useEffect(() => {
    const { orbit, from, distance, fov, ortho, target } = first.current
    // a fresh canvas each time: React's development double-mount would otherwise reuse a lost context
    const canvas = document.createElement("canvas")
    canvas.className = "block"
    host.current!.appendChild(canvas)
    const swing = !prefersReducedMotion()
    let s: OrbitStage
    try {
      s = new OrbitStage(canvas, { orbit: swing ? from : orbit, distance, fov, ortho, target: target && new Vector3(...target) })
    } catch (error) {
      canvas.remove()
      setFailure({ error })
      return
    }
    s.onLost = () => setFailure({ error: new Error("WebGL context lost") })
    s.enableOrbit(box.current!)
    setStage(s)
    const timer = swing ? window.setTimeout(() => s.setOrbit(orbit, true), HOLD_MS) : 0
    return () => {
      window.clearTimeout(timer)
      setStage(null)
      s.dispose()
      canvas.remove()
    }
  }, [box])

  React.useEffect(() => stage?.setSize(Math.min(width, maxWidth), height), [stage, width, maxWidth, height])

  // drawing failed: let <Solid> put the flat picture back
  if (failure) throw failure.error
  return { stage, box, host, maxWidth, height }
}

export interface SceneKit {
  stage: OrbitStage
  /** Add the scene's objects here; they are removed and freed when the scene goes. */
  root: Group
  /** stage.pin, undone with the scene. */
  pin: OrbitStage["pin"]
  /** stage.pinAll, undone with the scene. */
  pinAll: OrbitStage["pinAll"]
  /** stage.onTheme, undone with the scene. */
  onTheme: (cb: () => void) => void
}

/**
 * Build a scene once per stage and hand back what `build` returns (its update functions), or null until
 * the stage exists. Everything it added goes away cleanly, so React's development double-mount doesn't
 * draw it twice.
 */
export function useScene<T>(stage: OrbitStage | null, build: (kit: SceneKit) => T): T | null {
  const [scene, setScene] = React.useState<{ stage: OrbitStage; value: T } | null>(null)
  const make = React.useRef(build)
  make.current = build
  React.useEffect(() => {
    if (!stage) return
    const root = new Group()
    stage.scene.add(root)
    const undo: (() => void)[] = []
    const kit: SceneKit = {
      stage,
      root,
      pin: (el, where) => {
        const unpin = stage.pin(el, where)
        undo.push(unpin)
        return unpin
      },
      pinAll: (items) => {
        const unpin = stage.pinAll(items)
        undo.push(unpin)
        return unpin
      },
      onTheme: (cb) => {
        undo.push(stage.onTheme(cb))
      },
    }
    setScene({ stage, value: make.current(kit) })
    stage.requestRender()
    return () => {
      undo.forEach((fn) => fn())
      stage.scene.remove(root)
      disposeTree(root)
      setScene(null)
      stage.requestRender()
    }
  }, [stage])
  return scene?.stage === stage ? scene.value : null
}

/** The canvas box: drag or use the arrow keys to turn it. Put the scene's <SolidLabel>s inside. */
export function SolidView({ solid, label, className, children }: { solid: Solid; label: string; className?: string; children?: React.ReactNode }) {
  return (
    <div
      ref={solid.box}
      role="img"
      aria-label={label}
      tabIndex={0}
      // plain strings rather than cn(): keeps tailwind-merge out of the lazily loaded 3D code
      className={`relative max-w-full cursor-grab select-none rounded-md active:cursor-grabbing ${className ?? ""}`}
      // a finger swiping up or down still scrolls the page; sideways it turns the model
      style={{ width: solid.maxWidth, height: solid.height, touchAction: "pan-y" }}
    >
      <div ref={solid.host} className="absolute inset-0" />
      {children}
    </div>
  )
}

/**
 * A text label over the canvas, placed by `kit.pin`. Hidden until the first frame puts it somewhere.
 * `boxed` gives it the page background, for labels that sit over a busy, coloured model.
 */
export function SolidLabel({ ref, color, muted, boxed, children }: { ref: React.Ref<HTMLSpanElement>; color?: string; muted?: boolean; boxed?: boolean; children: React.ReactNode }) {
  return (
    <span
      ref={ref}
      aria-hidden
      className={`pointer-events-none absolute top-0 left-0 text-caption whitespace-nowrap opacity-0 ${muted ? "text-muted-foreground" : "text-foreground"} ${boxed ? "rounded-sm bg-background px-1" : ""}`}
      style={color ? { color } : undefined}
    >
      {children}
    </span>
  )
}
