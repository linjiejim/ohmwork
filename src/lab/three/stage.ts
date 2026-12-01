import { Color, DirectionalLight, HemisphereLight, OrthographicCamera, PerspectiveCamera, Raycaster, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, type Material, type Object3D } from "three"
import { prefersReducedMotion } from "jim-learn/kit/lab"

/*
 * A small three.js stage for the labs' 3D views: one scene and a camera that orbits a point (the origin unless
 * a `target` is given). It draws
 * only when something changed (a drag, a slider, the theme), so an idle 3D view costs nothing.
 * Colours are the theme's CSS variables, read at runtime, so the view follows light and dark like the
 * SVG pictures. Only lazily loaded 3D scenes import this file, because it pulls in three.js.
 */

/** Where the camera looks from, in degrees: azimuth round the vertical axis (0 is straight in front), elevation above the horizon. */
export interface Orbit {
  azimuth: number
  elevation: number
}

/** Straight in front, level: where most scenes start, because from there they look like their flat picture. */
export const FRONT: Orbit = { azimuth: 0, elevation: 0 }

const RAD = Math.PI / 180
/** How long the camera takes to swing to a new view, ms. */
const SWING_MS = 1400
/** Elevation stops just short of the poles, where "up" stops meaning anything. */
const MAX_ELEVATION = 88
/** Degrees of turn per pixel dragged, and per arrow-key press. */
const DRAG_RATE = 0.4
const KEY_STEP = 10

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const clampElevation = (e: number) => Math.max(-MAX_ELEVATION, Math.min(MAX_ELEVATION, e))

export class OrbitStage {
  readonly renderer: WebGLRenderer
  readonly scene = new Scene()
  readonly camera: PerspectiveCamera | OrthographicCamera
  /** Called if the browser takes the WebGL context away (too many open, GPU reset). */
  onLost?: () => void
  private orbit: Orbit
  private distance: number
  private target: Vector3
  private width = 1
  private height = 1
  private frame = 0
  private swing = 0
  private pins = new Set<() => void>()
  private undo: (() => void)[] = []

  /**
   * `ortho` (half the visible height, in scene units) swaps the perspective camera for a parallel one:
   * no foreshortening, so a view straight along an axis is exactly a flat chart.
   */
  constructor(
    canvas: HTMLCanvasElement,
    { orbit, distance, fov = 30, ortho, target = new Vector3() }: { orbit: Orbit; distance: number; fov?: number; ortho?: number; target?: Vector3 },
  ) {
    // throws where no WebGL context can be had; <Solid> catches that and shows the flat picture
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setClearColor(new Color(), 0)
    this.camera = ortho ? new OrthographicCamera(-ortho, ortho, ortho, -ortho, 0.1, 200) : new PerspectiveCamera(fov, 1, 0.1, 200)
    this.distance = distance
    this.target = target.clone()
    this.orbit = { azimuth: orbit.azimuth, elevation: clampElevation(orbit.elevation) }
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

  get size() {
    return { width: this.width, height: this.height }
  }

  setSize(width: number, height: number) {
    this.width = width
    this.height = height
    this.renderer.setSize(width, height)
    if (this.camera instanceof OrthographicCamera) {
      const half = this.camera.top
      this.camera.left = (-half * width) / height
      this.camera.right = (half * width) / height
    } else {
      this.camera.aspect = width / height
    }
    this.camera.updateProjectionMatrix()
    this.requestRender()
  }

  /** Move the camera; `swing` eases it there unless the reader asked for less motion. */
  setOrbit(to: Orbit, swing = false) {
    this.setView({ orbit: to }, swing)
  }

  /** Where the camera looks from, what it looks at and how far away it is. */
  get view() {
    return { orbit: { ...this.orbit }, target: this.target.clone(), distance: this.distance }
  }

  /**
   * Move the camera to a new viewpoint, point to look at and distance (any of the three; the rest stay),
   * eased over SWING_MS when `swing` is set and the reader hasn't asked for less motion.
   */
  setView(to: { orbit?: Orbit; target?: Vector3; distance?: number }, swing = false) {
    cancelAnimationFrame(this.swing)
    this.swing = 0
    const orbit = to.orbit ? { azimuth: to.orbit.azimuth, elevation: clampElevation(to.orbit.elevation) } : { ...this.orbit }
    const target = to.target?.clone() ?? this.target.clone()
    const distance = to.distance ?? this.distance
    if (!swing || prefersReducedMotion()) {
      this.orbit = orbit
      this.target.copy(target)
      this.distance = distance
      this.place()
      return
    }
    // the short way round: from 350° to 10° is a 20° turn, not 340°
    const from = { orbit: { ...this.orbit }, target: this.target.clone(), distance: this.distance }
    const turn = ((((orbit.azimuth - from.orbit.azimuth) % 360) + 540) % 360) - 180
    const start = performance.now()
    const step = (now: number) => {
      const k = easeInOut(Math.min(1, (now - start) / SWING_MS))
      this.orbit = { azimuth: from.orbit.azimuth + turn * k, elevation: from.orbit.elevation + (orbit.elevation - from.orbit.elevation) * k }
      this.target.lerpVectors(from.target, target, k)
      this.distance = from.distance + (distance - from.distance) * k
      this.place()
      this.swing = k < 1 ? requestAnimationFrame(step) : 0
    }
    this.swing = requestAnimationFrame(step)
  }

  /**
   * Call `cb` with the pixel position of a click on `el` (a press and release that barely moved: not the end
   * of a drag). Returns the unsubscribe.
   */
  onTap(el: HTMLElement, cb: (x: number, y: number) => void) {
    let down: { x: number; y: number } | undefined
    const press = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY }
    }
    const release = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return
      const box = el.getBoundingClientRect()
      cb(e.clientX - box.left, e.clientY - box.top)
      down = undefined
    }
    el.addEventListener("pointerdown", press)
    el.addEventListener("pointerup", release)
    const stop = () => {
      el.removeEventListener("pointerdown", press)
      el.removeEventListener("pointerup", release)
    }
    this.undo.push(stop)
    return stop
  }

  /** The nearest of `objects` under a pixel of the canvas, with the object hit. */
  pick(x: number, y: number, objects: Object3D[]) {
    this.raycaster.setFromCamera(new Vector2((x / this.width) * 2 - 1, -(y / this.height) * 2 + 1), this.camera)
    return this.raycaster.intersectObjects(objects, true)[0]?.object ?? null
  }

  private raycaster = new Raycaster()

  private place() {
    const d = this.distance
    const a = this.orbit.azimuth * RAD
    const e = this.orbit.elevation * RAD
    this.camera.position.set(d * Math.cos(e) * Math.sin(a), d * Math.sin(e), d * Math.cos(e) * Math.cos(a)).add(this.target)
    this.camera.lookAt(this.target)
    this.requestRender()
  }

  /** Draw on the next frame (once, however often it is asked). */
  requestRender() {
    if (this.frame) return
    this.frame = requestAnimationFrame(() => {
      this.frame = 0
      this.renderer.render(this.scene, this.camera)
      this.pins.forEach((pin) => pin())
    })
  }

  /** A point of the scene in CSS pixels from the canvas's top left. */
  project(point: Vector3) {
    const p = point.clone().project(this.camera)
    return { x: ((p.x + 1) / 2) * this.width, y: ((1 - p.y) / 2) * this.height }
  }

  /**
   * Keep an HTML label on the scene. After every frame `where` gives the label's centre in canvas pixels
   * (work it out with `project`), or null to hide it; the label is kept inside the canvas. Returns the unpin.
   */
  pin(el: HTMLElement, where: () => { x: number; y: number } | null) {
    const place = () => {
      const at = where()
      el.style.opacity = at ? "1" : "0"
      if (!at) return
      const w = el.offsetWidth
      const h = el.offsetHeight
      const left = Math.max(0, Math.min(this.width - w, at.x - w / 2))
      const top = Math.max(0, Math.min(this.height - h, at.y - h / 2))
      el.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`
    }
    this.pins.add(place)
    this.requestRender()
    return () => {
      this.pins.delete(place)
    }
  }

  /**
   * Like `pin`, for a set of labels that mustn't cover each other (parts packed close together): every frame
   * they are placed from the bottom of the canvas up, and one that would overlap a label already placed moves
   * up out of its way. Returns the unpin.
   */
  pinAll(items: { el: HTMLElement; where: () => { x: number; y: number } | null }[]) {
    const place = () => {
      const wanted = items.map(({ el, where }) => ({ el, at: where() }))
      wanted.sort((a, b) => (b.at?.y ?? 0) - (a.at?.y ?? 0))
      const placed: { l: number; t: number; r: number; b: number }[] = []
      for (const { el, at } of wanted) {
        el.style.opacity = at ? "1" : "0"
        if (!at) continue
        const w = el.offsetWidth
        const h = el.offsetHeight
        const left = Math.max(0, Math.min(this.width - w, at.x - w / 2))
        let top = at.y - h / 2
        for (let tries = 0; tries < placed.length; tries++) {
          const hit = placed.find((p) => left < p.r && left + w > p.l && top < p.b && top + h > p.t)
          if (!hit) break
          top = hit.t - h - 2
        }
        top = Math.max(0, Math.min(this.height - h, top))
        placed.push({ l: left, t: top, r: left + w, b: top + h })
        el.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`
      }
    }
    this.pins.add(place)
    this.requestRender()
    return () => {
      this.pins.delete(place)
    }
  }

  /**
   * Where a label goes just past the end of a line from `from` to `to`, on screen, so it never covers the line.
   * Null (hide it) when the line points almost straight at the camera and has no "past the end" to speak of.
   */
  beyond(from: Vector3, to: Vector3, el: HTMLElement, gap = 6) {
    const a = this.project(from)
    const b = this.project(to)
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    if (len < 16) return null
    const d = gap + Math.max(el.offsetWidth, el.offsetHeight) / 2
    return { x: b.x + ((b.x - a.x) / len) * d, y: b.y + ((b.y - a.y) / len) * d }
  }

  /** Whether a point faces the camera from the side `normal` points to (a face seen from the front). */
  facing(point: Vector3, normal: Vector3) {
    return this.camera.position.clone().sub(point).dot(normal) > 0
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

  /** Call `cb` now, and again (then redraw) whenever the page switches between light and dark. Returns the unsubscribe. */
  onTheme(cb: () => void) {
    cb()
    const mo = new MutationObserver(() => {
      cb()
      this.requestRender()
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] })
    const stop = () => mo.disconnect()
    this.undo.push(stop)
    return stop
  }

  /** Free the GPU: geometries, materials, the context itself. */
  dispose() {
    cancelAnimationFrame(this.frame)
    cancelAnimationFrame(this.swing)
    this.pins.clear()
    this.undo.forEach((fn) => fn())
    disposeTree(this.scene)
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}

/** Free the geometries and materials of everything under `root`. */
export function disposeTree(root: Object3D) {
  root.traverse((o: Object3D) => {
    if ("geometry" in o) {
      const { geometry, material } = o as unknown as { geometry?: { dispose(): void }; material?: Material | Material[] }
      geometry?.dispose()
      ;(Array.isArray(material) ? material : material ? [material] : []).forEach((m) => m.dispose())
    }
  })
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

/** `k` of the way from colour `a` to colour `b`: a lighter or fainter shade of a data colour, without transparency. */
export function mix(a: Color, b: Color, k: number) {
  return new Color().lerpColors(a, b, k)
}
