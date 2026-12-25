import * as React from "react"
import { prefersReducedMotion } from "jim-learn/kit/lab"
import type { Box } from "./route"

const MIN = 0.4
const MAX = 4
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

interface View {
  x: number
  y: number
  k: number
}

/**
 * Pan and zoom for an SVG that fills its box: drag, two fingers, the wheel, a trackpad, the keyboard. The transform is
 * written straight to the <g>, so moving about never re-renders the drawing.
 *
 * A mouse wheel zooms; a trackpad's two-finger scroll pans and its pinch (reported as ctrl + wheel) zooms.
 */
export function usePanZoom(width: number, height: number) {
  const svg = React.useRef<SVGSVGElement>(null)
  const group = React.useRef<SVGGElement>(null)
  const view = React.useRef<View>({ x: 0, y: 0, k: 1 })
  /** The reader has moved it: a resize then keeps their view instead of fitting again. */
  const moved = React.useRef(false)
  const frame = React.useRef(0)
  /** The last press turned into a drag, so the click that ends it picks nothing. */
  const dragged = React.useRef(false)

  const write = React.useCallback((v: View) => {
    view.current = v
    group.current?.setAttribute("transform", `translate(${v.x.toFixed(2)} ${v.y.toFixed(2)}) scale(${v.k.toFixed(4)})`)
  }, [])

  const glide = React.useCallback(
    (to: View) => {
      cancelAnimationFrame(frame.current)
      const from = view.current
      if (prefersReducedMotion() || typeof requestAnimationFrame === "undefined") return write(to)
      let start = 0
      const tick = (now: number) => {
        start ||= now
        const t = clamp((now - start) / 240, 0, 1)
        const e = 1 - (1 - t) ** 3
        write({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, k: from.k + (to.k - from.k) * e })
        if (t < 1) frame.current = requestAnimationFrame(tick)
      }
      frame.current = requestAnimationFrame(tick)
    },
    [write],
  )

  const size = () => {
    const r = svg.current?.getBoundingClientRect()
    return { w: r?.width || 800, h: r?.height || 500 }
  }
  /** The view that shows this part of the drawing, centred. */
  const showing = React.useCallback((box: Box, max: number, pad = 0): View => {
    const { w, h } = size()
    const k = clamp(Math.min(w / (box[2] + 2 * pad), h / (box[3] + 2 * pad)), 0.1, max)
    return { k, x: w / 2 - (box[0] + box[2] / 2) * k, y: h / 2 - (box[1] + box[3] / 2) * k }
  }, [])

  const fit = React.useCallback(
    (smooth = true) => {
      moved.current = false
      const to = showing([0, 0, width, height], 1.5)
      smooth ? glide(to) : write(to)
    },
    [glide, write, showing, width, height],
  )
  const focus = React.useCallback(
    (box: Box) => {
      moved.current = true
      glide(showing(box, 1.5, 24))
    },
    [glide, showing],
  )
  const zoomAt = React.useCallback(
    (factor: number, cx?: number, cy?: number, smooth = false) => {
      cancelAnimationFrame(frame.current)
      moved.current = true
      const { w, h } = size()
      const v = view.current
      // a big sheet may fit at less than MIN: zooming out never jumps closer
      const k = clamp(v.k * factor, Math.min(MIN, showing([0, 0, width, height], 1.5).k), MAX)
      const [px, py] = [cx ?? w / 2, cy ?? h / 2]
      const to = { k, x: px - ((px - v.x) * k) / v.k, y: py - ((py - v.y) * k) / v.k }
      smooth ? glide(to) : write(to)
    },
    [glide, write, showing, width, height],
  )
  const panBy = React.useCallback(
    (dx: number, dy: number) => {
      cancelAnimationFrame(frame.current)
      moved.current = true
      write({ ...view.current, x: view.current.x + dx, y: view.current.y + dy })
    },
    [write],
  )

  React.useLayoutEffect(() => fit(false), [fit])
  React.useEffect(() => {
    const el = svg.current
    if (!el) return
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => !moved.current && fit(false))
    ro?.observe(el)

    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      const notch = e.deltaMode !== 0 || (e.deltaX === 0 && Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY))
      if (e.ctrlKey || e.metaKey || notch) zoomAt(Math.exp(-clamp(e.deltaMode ? e.deltaY * 20 : e.deltaY, -60, 60) * (e.ctrlKey && !notch ? 0.01 : 0.004)), e.clientX - r.left, e.clientY - r.top)
      else panBy(-e.deltaX, -e.deltaY)
    }
    // React's wheel listeners are passive: they can't keep the page from scrolling
    el.addEventListener("wheel", wheel, { passive: false })

    const fingers = new Map<number, { x: number; y: number }>()
    let from = { x: 0, y: 0 }
    const down = (e: PointerEvent) => {
      if (e.button > 0) return
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (fingers.size === 1) {
        from = { x: e.clientX, y: e.clientY }
        dragged.current = false
      } else dragged.current = true
    }
    const move = (e: PointerEvent) => {
      const last = fingers.get(e.pointerId)
      if (!last) return
      const now = { x: e.clientX, y: e.clientY }
      if (fingers.size === 1) {
        if (!dragged.current && Math.hypot(now.x - from.x, now.y - from.y) < 5) return
        if (!dragged.current) {
          dragged.current = true
          el.setPointerCapture?.(e.pointerId)
        }
        panBy(now.x - last.x, now.y - last.y)
      } else if (fingers.size === 2) {
        const [other] = [...fingers].filter(([id]) => id !== e.pointerId).map(([, p]) => p)
        const r = el.getBoundingClientRect()
        const mid = (p: { x: number; y: number }) => ({ x: (p.x + other.x) / 2, y: (p.y + other.y) / 2 })
        const [a, b] = [mid(last), mid(now)]
        panBy(b.x - a.x, b.y - a.y)
        zoomAt(Math.hypot(now.x - other.x, now.y - other.y) / Math.max(1, Math.hypot(last.x - other.x, last.y - other.y)), b.x - r.left, b.y - r.top)
      }
      fingers.set(e.pointerId, now)
    }
    const up = (e: PointerEvent) => void fingers.delete(e.pointerId)
    el.addEventListener("pointerdown", down)
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", up)
    return () => {
      ro?.disconnect()
      cancelAnimationFrame(frame.current)
      el.removeEventListener("wheel", wheel)
      el.removeEventListener("pointerdown", down)
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", up)
    }
  }, [fit, zoomAt, panBy])

  const onKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      const act: Record<string, () => void> = {
        "+": () => zoomAt(1.25, undefined, undefined, true),
        "=": () => zoomAt(1.25, undefined, undefined, true),
        "-": () => zoomAt(0.8, undefined, undefined, true),
        "0": () => fit(),
        ArrowLeft: () => panBy(40, 0),
        ArrowRight: () => panBy(-40, 0),
        ArrowUp: () => panBy(0, 40),
        ArrowDown: () => panBy(0, -40),
      }
      if (e.ctrlKey || e.metaKey || e.altKey || !act[e.key]) return
      e.preventDefault()
      act[e.key]()
    },
    [fit, zoomAt, panBy],
  )

  return { svg, group, fit, focus, zoomAt, onKeyDown, dragged }
}
