import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from "three"
import type { BoardData, Side } from "./types"
import type { BoardFinish } from "./palette"

/*
 * One face of the board painted the way the fab made it, as a texture: solder mask, the copper showing
 * through it (traces, pours with their isolation gaps, tented vias), the exposed pads, and the silkscreen.
 * Drawn once per board in board coordinates, so the face geometry's UVs (shape x, y in mm) line up with it.
 */

const HOLE = "#141414" // design-allow: a drilled hole seen from outside

/** Pixels per millimetre, kept under the texture size every device handles. */
export function textureScale(data: BoardData) {
  return Math.min(24, 2048 / Math.max(data.size.w, data.size.h))
}

export function drawSurface(data: BoardData, finish: BoardFinish, side: 0 | 1, s = textureScale(data)) {
  const { w, h } = data.size
  const [ox, oy] = data.origin
  const canvas = document.createElement("canvas")
  canvas.width = Math.ceil(w * s)
  canvas.height = Math.ceil(h * s)
  const ctx = canvas.getContext("2d")
  if (!ctx) return canvas
  // board millimetres → canvas pixels (canvas y grows downwards)
  ctx.setTransform(s, 0, 0, -s, -ox * s, (h + oy) * s)
  const on = (item: Side) => item === side || item === 2

  ctx.fillStyle = finish.mask
  ctx.fillRect(ox, oy, w, h)

  // copper pours, with clearance cut around everything on another net
  for (const pour of data.pours.filter((p) => p.side === side)) {
    ctx.save()
    ctx.beginPath()
    pour.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.closePath()
    ctx.fillStyle = finish.maskOverCopper
    ctx.fill()
    ctx.clip()
    ctx.strokeStyle = finish.mask
    ctx.fillStyle = finish.mask
    ctx.lineCap = "round"
    for (const [net, layer, width, x1, y1, x2, y2] of data.traces) {
      if (net === pour.net || layer !== side) continue
      ctx.lineWidth = width + 2 * pour.isolate
      line(ctx, x1, y1, x2, y2)
    }
    for (const [x, y, d, , net] of data.vias) if (net !== pour.net) dot(ctx, x, y, d / 2 + pour.isolate)
    for (const pad of data.pads) if (pad[8] !== pour.net && on(pad[6])) padShape(ctx, pad, pour.isolate)
    ctx.restore()
  }

  // traces under the mask
  ctx.strokeStyle = finish.maskOverCopper
  ctx.lineCap = "round"
  for (const [, layer, width, x1, y1, x2, y2] of data.traces) {
    if (layer !== side) continue
    ctx.lineWidth = width
    line(ctx, x1, y1, x2, y2)
  }
  // tented vias: a copper ring under the mask, the drill showing as a dimple
  for (const [x, y, d, drill] of data.vias) {
    ctx.fillStyle = finish.maskOverCopper
    dot(ctx, x, y, d / 2)
    ctx.fillStyle = finish.mask
    dot(ctx, x, y, drill / 2)
  }
  // exposed pads, and the holes through the through-hole ones
  ctx.fillStyle = finish.pad
  for (const pad of data.pads) if (on(pad[6])) padShape(ctx, pad, 0)
  ctx.fillStyle = HOLE
  for (const pad of data.pads) if (pad[7] > 0) dot(ctx, pad[0], pad[1], pad[7] / 2)

  // silkscreen
  ctx.strokeStyle = finish.silk
  ctx.fillStyle = finish.silk
  for (const [x1, y1, x2, y2, width] of data.silk.lines[side] ?? []) {
    ctx.lineWidth = Math.max(width, 0.12)
    line(ctx, x1, y1, x2, y2)
  }
  for (const [x, y, r, width] of data.silk.circles[side] ?? []) {
    ctx.lineWidth = Math.max(width, 0.12)
    ctx.beginPath()
    if (width === 0) {
      ctx.arc(x, y, r, 0, 2 * Math.PI)
      ctx.fill()
    } else {
      ctx.arc(x, y, r, 0, 2 * Math.PI)
      ctx.stroke()
    }
  }
  for (const t of data.silk.texts) {
    if (t.side !== side) continue
    ctx.save()
    ctx.translate(t.x, t.y)
    ctx.rotate((t.rot * Math.PI) / 180)
    // the canvas transform flips y; flip text back so it is upright (and mirror it on the bottom, as printed)
    ctx.scale(side === 1 ? -1 : 1, -1)
    ctx.font = `600 ${t.size * 1.25}px Arial, Helvetica, sans-serif`
    ctx.textAlign = t.align.includes("right") ? "right" : t.align.includes("center") || t.align === "center" ? "center" : "left"
    ctx.textBaseline = t.align.startsWith("top") ? "top" : t.align.startsWith("center") || t.align === "center" ? "middle" : "alphabetic"
    // EAGLE's vector font shows "#" as the PWM tilde on the Uno's silkscreen
    ctx.fillText(t.text.replace(/#/g, "~"), 0, 0)
    ctx.restore()
  }
  return canvas
}

/** The canvas as a texture mapped onto shape coordinates in millimetres. */
export function surfaceTexture(data: BoardData, canvas: HTMLCanvasElement) {
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearMipmapLinearFilter
  texture.anisotropy = 8
  texture.repeat.set(1 / data.size.w, 1 / data.size.h)
  texture.offset.set(-data.origin[0] / data.size.w, -data.origin[1] / data.size.h)
  return texture
}

function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 2 * Math.PI)
  ctx.fill()
}

/** A pad's outline, grown by `grow` on every side (for the clearance cut into a pour). */
function padShape(ctx: CanvasRenderingContext2D, [x, y, w, h, rot, shape]: BoardData["pads"][number], grow: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate((rot * Math.PI) / 180)
  const W = w + 2 * grow
  const H = h + 2 * grow
  ctx.beginPath()
  if (shape === "oct") {
    const a = W / 2
    const c = a * 0.414
    ctx.moveTo(-c, -a)
    for (const [px, py] of [[c, -a], [a, -c], [a, c], [c, a], [-c, a], [-a, c], [-a, -c], [-c, -a]]) ctx.lineTo(px, py)
  } else if (shape === "rect") {
    ctx.rect(-W / 2, -H / 2, W, H)
  } else {
    // round SMD lands and long / round through-hole pads: a rounded rectangle, fully rounded on the short side
    const r = Math.min(W, H) / 2
    ctx.roundRect(-W / 2, -H / 2, W, H, shape === "round" && W !== H ? r * 0.8 : r)
  }
  ctx.fill()
  ctx.restore()
}

/** A small texture with text etched on a part's top face (IC markings). `lines` print top to bottom. */
export function markingTexture(lines: string[], w: number, h: number, colour: string, background: string) {
  const s = 64
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(8, Math.round(w * s))
  canvas.height = Math.max(8, Math.round(h * s))
  const ctx = canvas.getContext("2d")
  if (ctx) {
    ctx.fillStyle = background
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = colour
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    const size = Math.min((canvas.height / (lines.length + 1)) * 0.95, (canvas.width / Math.max(...lines.map((l) => l.length), 1)) * 1.55)
    ctx.font = `600 ${size}px Arial, Helvetica, sans-serif`
    lines.forEach((l, i) => ctx.fillText(l, canvas.width / 2, (canvas.height * (i + 1)) / (lines.length + 1)))
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
