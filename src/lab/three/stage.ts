import { Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer, type Material, type Object3D } from "three"
import { prefersReducedMotion } from "../hooks"

/*
 * A small three.js stage for the labs' 3D views: one scene and a camera that orbits the origin. It draws
 * only when something changed (a drag, a slider, the theme), so an idle 3D view costs nothing.
 * Colours are the theme's CSS variables, read at runtime, so the view follows light and dark like the
 * SVG pictures. Only lazily loaded 3D scenes import this file, because it pulls in three.js.
 */

/** Where the camera looks from, in degrees: azimuth round the vertical axis (0 is straight in front), elevation above the horizon. */
export interface Orbit {
  azimuth: number
  elevation: number
}

const RAD = Math.PI / 180
/** How long the camera takes to swing to a new view, ms. */
const SWING_MS = 1400
/** Elevation stops short of the poles, where "up" stops meaning anything. */
const MAX_ELEVATION = 80
/** Degrees of turn per pixel dragged, and per arrow-key press. */
const DRAG_RATE = 0.4
const KEY_STEP = 10

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const clampElevation = (e: number) => Math.max(-MAX_ELEVATION, Math.min(MAX_ELEVATION, e))

export class OrbitStage {
  readonly renderer: WebGLRenderer
  readonly scene = new Scene()
  readonly camera: PerspectiveCamera
  /** Called after every drawn frame: the place to move HTML labels to their projected points. */
  afterRender?: () => void
  private orbit: Orbit
  private width = 1
  private height = 1
  private frame = 0
  private swing = 0
  private undo: (() => void)[] = []

  constructor(canvas: HTMLCanvasElement, { orbit, distance, fov = 30 }: { orbit: Orbit; distance: number; fov?: number }) {
    // throws where no WebGL context can be had; <Solid> catches that and shows the flat picture
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setClearColor(new Color(), 0)
    this.camera = new PerspectiveCamera(fov, 1, 0.1, 100)
    this.camera.position.set(0, 0, distance)
    this.orbit = { ...orbit }
    // the key light rides with the camera, so turning the model never leaves the side you look at in the dark
    const key = new DirectionalLight(new Color(1, 1, 1), 1.5)
    key.position.set(-1.5, 2, 1)
    this.camera.add(key)
    this.scene.add(this.camera, new HemisphereLight(new Color(1, 1, 1), new Color(0.45, 0.45, 0.45), 1.6))
    this.place()

    const lost = (e: Event) => {
      e.preventDefault()
      this.onLost?.()
    }
    canvas.addEventListener("webglcontextlost", lost)
    this.undo.push(() => canvas.removeEventListener("webglcontextlost", lost))
  }

  /** Called if the browser takes the WebGL context away (too many open, GPU reset). */
  onLost?: () => void

  setSize(width: number, height: number) {
    this.width = width
    this.height = height
    this.renderer.setSize(width, height)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.requestRender()
  }

  /** Move the camera; `swing` eases it there unless the reader asked for less motion. */
  setOrbit(to: Orbit, swing = false) {
    cancelAnimationFrame(this.swing)
    this.swing = 0
    if (!swing || prefersReducedMotion()) {
      this.orbit = { azimuth: to.azimuth, elevation: clampElevation(to.elevation) }
      this.place()
      return
    }
    const from = { ...this.orbit }
    const start = performance.now()
    const step = (now: number) => {
      const k = easeInOut(Math.min(1, (now - start) / SWING_MS))
      this.orbit = { azimuth: from.azimuth + (to.azimuth - from.azimuth) * k, elevation: from.elevation + (to.elevation - from.elevation) * k }
      this.place()
      this.swing = k < 1 ? requestAnimationFrame(step) : 0
    }
    this.swing = requestAnimationFrame(step)
  }

  private place() {
    const distance = this.camera.position.length()
    const a = this.orbit.azimuth * RAD
    const e = this.orbit.elevation * RAD
    this.camera.position.set(distance * Math.cos(e) * Math.sin(a), distance * Math.sin(e), distance * Math.cos(e) * Math.cos(a))
    this.camera.lookAt(0, 0, 0)
    this.requestRender()
  }

  /** Draw on the next frame (once, however often it is asked). */
  requestRender() {
    if (this.frame) return
    this.frame = requestAnimationFrame(() => {
      this.frame = 0
      this.renderer.render(this.scene, this.camera)
      this.afterRender?.()
    })
  }

  /** A point of the scene in CSS pixels from the canvas's top left. */
  project(point: Vector3) {
    const p = point.clone().project(this.camera)
    return { x: ((p.x + 1) / 2) * this.width, y: ((1 - p.y) / 2) * this.height }
  }

  /**
   * Turn the view by dragging on `el`, or with the arrow keys when it has focus. A finger only turns it
   * sideways, so swiping up and down still scrolls the page (give `el` touch-action: pan-y).
   */
  enableOrbit(el: HTMLElement) {
    let drag: { id: number; x: number; y: number; touch: boolean } | undefined
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType === "touch" }
      el.setPointerCapture(e.pointerId)
      cancelAnimationFrame(this.swing)
      this.swing = 0
    }
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      drag.x = e.clientX
      drag.y = e.clientY
      this.setOrbit({ azimuth: this.orbit.azimuth - dx * DRAG_RATE, elevation: drag.touch ? this.orbit.elevation : this.orbit.elevation + dy * DRAG_RATE })
    }
    const up = (e: PointerEvent) => {
      if (drag?.id === e.pointerId) drag = undefined
    }
    const key = (e: KeyboardEvent) => {
      const turn = { ArrowLeft: [KEY_STEP, 0], ArrowRight: [-KEY_STEP, 0], ArrowUp: [0, KEY_STEP], ArrowDown: [0, -KEY_STEP] }[e.key]
      if (!turn) return
      e.preventDefault()
      this.setOrbit({ azimuth: this.orbit.azimuth + turn[0], elevation: this.orbit.elevation + turn[1] })
    }
    el.addEventListener("pointerdown", down)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)
    el.addEventListener("keydown", key)
    this.undo.push(() => {
      el.removeEventListener("pointerdown", down)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up)
      el.removeEventListener("pointercancel", up)
      el.removeEventListener("keydown", key)
    })
  }

  /** Call `cb` (and redraw) whenever the page switches between light and dark. */
  onTheme(cb: () => void) {
    const mo = new MutationObserver(() => {
      cb()
      this.requestRender()
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] })
    this.undo.push(() => mo.disconnect())
  }

  /** Free the GPU: geometries, materials, the context itself. */
  dispose() {
    cancelAnimationFrame(this.frame)
    cancelAnimationFrame(this.swing)
    this.undo.forEach((fn) => fn())
    this.scene.traverse((o: Object3D) => {
      if ("geometry" in o) {
        const { geometry, material } = o as unknown as { geometry?: { dispose(): void }; material?: Material | Material[] }
        geometry?.dispose()
        ;(Array.isArray(material) ? material : material ? [material] : []).forEach((m) => m.dispose())
      }
    })
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}

let probe: CanvasRenderingContext2D | null | undefined

/**
 * A CSS colour (a theme variable such as `var(--cat-orange)`) as a three.js colour. The browser resolves the
 * variable; a 1 × 1 canvas turns whatever notation it comes back in (hex, oklch, color-mix) into sRGB.
 */
export function themeColor(value: string): Color {
  const el = document.createElement("span")
  el.style.color = value
  document.body.appendChild(el)
  const css = getComputedStyle(el).color
  el.remove()
  if (probe === undefined) {
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = 1
    probe = canvas.getContext("2d", { willReadFrequently: true })
  }
  if (!probe) return new Color(0.5, 0.5, 0.5)
  probe.clearRect(0, 0, 1, 1)
  probe.fillStyle = css
  probe.fillRect(0, 0, 1, 1)
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data
  return new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace)
}
