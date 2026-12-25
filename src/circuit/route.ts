/*
 * Wires on a 10-unit grid: the cheapest path from a pin to what its net already has, where a bend, a crossing and
 * running close to a part or a label all cost something. It never runs along another net's wire, never touches its
 * corners or ends, and never goes through a part, so what the drawing connects is exactly what the description does.
 */

export const G = 10
export type Pt = [number, number]
/** x, y, width, height. */
export type Box = [number, number, number, number]

export interface Wire {
  net: string
  /** The short line from a part to its own supply or ground symbol: it belongs to the part, not to a wire. */
  lead?: boolean
  a: Pt
  b: Pt
}

const DX = [1, 0, -1, 0]
const DY = [0, 1, 0, -1]
const BEND = 4
const CROSS = 14
const NEAR = 2

export const onWire = (w: { a: Pt; b: Pt }, x: number, y: number) =>
  w.a[0] === w.b[0] ? x === w.a[0] && y >= Math.min(w.a[1], w.b[1]) && y <= Math.max(w.a[1], w.b[1]) : y === w.a[1] && x >= Math.min(w.a[0], w.b[0]) && x <= Math.max(w.a[0], w.b[0])

export const touches = (u: { a: Pt; b: Pt }, v: { a: Pt; b: Pt }) => onWire(u, ...v.a) || onWire(u, ...v.b) || onWire(v, ...u.a) || onWire(v, ...u.b)

export class Grid {
  readonly wires: Wire[] = []
  crossings = 0
  bends = 0
  length = 0
  private readonly cols: number
  private readonly rows: number
  /** 1: inside a part. */
  private readonly solid: Uint8Array
  /** Cells beside parts and under labels: allowed, not liked. */
  private readonly near: Uint8Array
  /** The net on a cell (index + 1), and how it runs there: 1 across, 2 down, 4 an end or a corner. */
  private readonly owner: Uint16Array
  private readonly runs: Uint8Array
  private readonly nets = new Map<string, number>()
  private readonly x0: number
  private readonly y0: number

  constructor(area: Box) {
    this.x0 = Math.floor(area[0] / G) * G
    this.y0 = Math.floor(area[1] / G) * G
    this.cols = Math.ceil(area[2] / G) + 2
    this.rows = Math.ceil(area[3] / G) + 2
    const n = this.cols * this.rows
    this.solid = new Uint8Array(n)
    this.near = new Uint8Array(n)
    this.owner = new Uint16Array(n)
    this.runs = new Uint8Array(n)
  }

  private at(x: number, y: number) {
    const c = Math.round((x - this.x0) / G)
    const r = Math.round((y - this.y0) / G)
    return c < 0 || r < 0 || c >= this.cols || r >= this.rows ? -1 : r * this.cols + c
  }

  private id(net: string) {
    let id = this.nets.get(net)
    if (!id) this.nets.set(net, (id = this.nets.size + 1))
    return id
  }

  private cover(box: Box, into: Uint8Array, pad: number) {
    for (let x = Math.ceil((box[0] - pad) / G) * G; x <= box[0] + box[2] + pad; x += G)
      for (let y = Math.ceil((box[1] - pad) / G) * G; y <= box[1] + box[3] + pad; y += G) {
        const i = this.at(x, y)
        if (i >= 0) into[i] = 1
      }
  }

  block(box: Box) {
    this.cover(box, this.solid, 0)
    this.cover(box, this.near, G)
  }

  avoid(box: Box) {
    this.cover(box, this.near, 2)
  }

  /** A place where a net has a pin: nobody else may come near it, and a part's body doesn't cover it. */
  pin(net: string, [x, y]: Pt) {
    const i = this.at(x, y)
    if (i < 0) return
    this.solid[i] = 0
    this.owner[i] = this.id(net)
    this.runs[i] |= 4
  }

  /** Lay a straight wire. Returns nothing: overlaps are the caller's to avoid. */
  lay(net: string, a: Pt, b: Pt) {
    if (a[0] === b[0] && a[1] === b[1]) return
    this.wires.push({ net, a, b })
    const id = this.id(net)
    const across = a[1] === b[1]
    const n = Math.max(1, Math.round((Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])) / G))
    for (let k = 0; k <= n; k++) {
      const i = this.at(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n)
      if (i < 0) continue
      if (this.owner[i] && this.owner[i] !== id) {
        this.runs[i] |= 4
        continue
      }
      this.owner[i] = id
      this.runs[i] |= (across ? 1 : 2) | (k === 0 || k === n ? 4 : 0)
    }
  }

  /** Is this cell free for a stub or a label's lead? */
  free(x: number, y: number) {
    const i = this.at(x, y)
    return i >= 0 && !this.solid[i] && !this.owner[i]
  }

  /** The wires of `net` that hang together with `from`. */
  private piece(net: string, from: Pt) {
    const mine = this.wires.filter((w) => w.net === net)
    const got = new Set(mine.filter((w) => onWire(w, ...from)))
    for (let grew = true; grew; ) {
      grew = false
      for (const w of mine)
        if (!got.has(w) && [...got].some((g) => touches(g, w))) {
          got.add(w)
          grew = true
        }
    }
    return got
  }

  joined(net: string, a: Pt, b: Pt) {
    return (a[0] === b[0] && a[1] === b[1]) || [...this.piece(net, a)].some((w) => onWire(w, ...b))
  }

  /** Join every point into one tree, nearest first. Points that can't be reached, or only at a cost over `limit`, come back. */
  connect(net: string, points: Pt[], limit = Infinity): [Pt, Pt][] {
    if (points.length < 2) return []
    const failed: [Pt, Pt][] = []
    const tree: Pt[] = [points[0]]
    const rest = points.slice(1)
    const gap = (p: Pt) => Math.min(...tree.map((t) => Math.abs(t[0] - p[0]) + Math.abs(t[1] - p[1])))
    while (rest.length) {
      let k = 0
      for (let i = 1; i < rest.length; i++) if (gap(rest[i]) < gap(rest[k])) k = i
      const [p] = rest.splice(k, 1)
      if (this.joined(net, tree[0], p)) {
        tree.push(p)
        continue
      }
      const path = this.path(net, p, tree, limit)
      if (!path) {
        failed.push([tree[0], p])
        continue
      }
      for (let i = 1; i < path.points.length; i++) this.lay(net, path.points[i - 1], path.points[i])
      this.crossings += path.crossings
      this.bends += Math.max(0, path.points.length - 2)
      this.length += path.steps
      tree.push(p)
    }
    return failed
  }

  private path(net: string, from: Pt, tree: Pt[], limit: number) {
    const id = this.id(net)
    const goal = new Uint8Array(this.cols * this.rows)
    // the search leans toward the box around everything it may end on
    let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity]
    const add = (x: number, y: number) => {
      const i = this.at(x, y)
      if (i < 0) return
      goal[i] = 1
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
    const ahead = (x: number, y: number) => (Math.max(left - x, x - right, 0) + Math.max(top - y, y - bottom, 0)) / G
    for (const t of tree) {
      add(...t)
      for (const w of this.piece(net, t)) {
        const n = Math.max(1, (Math.abs(w.a[0] - w.b[0]) + Math.abs(w.a[1] - w.b[1])) / G)
        for (let k = 0; k <= n; k++) add(w.a[0] + ((w.b[0] - w.a[0]) * k) / n, w.a[1] + ((w.b[1] - w.a[1]) * k) / n)
      }
    }
    const start = this.at(...from)
    if (start < 0 || goal[start]) return null
    const size = this.cols * this.rows
    const seen = new Uint8Array(size * 5)
    const heap = new Heap()
    // state: cell × direction (4: none yet); the trail is kept in arrays indexed by push order
    const cell: number[] = [start]
    const dir: number[] = [4]
    const prev: number[] = [-1]
    const crossed: number[] = [0]
    const cost: number[] = [0]
    heap.push(0, 0)
    while (heap.size) {
      const k = heap.pop()
      const here = cell[k]
      const d = dir[k]
      if (seen[here * 5 + d]) continue
      seen[here * 5 + d] = 1
      if (goal[here]) return this.trail(k, cell, dir, prev, crossed[k], cost[k])
      const foreign = this.owner[here] !== 0 && this.owner[here] !== id
      const c = here % this.cols
      const r = (here - c) / this.cols
      for (let n = 0; n < 4; n++) {
        if (d < 4 && (n + 2) % 4 === d) continue
        // straight over another net's wire: no turning on it
        if (foreign && n !== d) continue
        const nc = c + DX[n]
        const nr = r + DY[n]
        if (nc < 0 || nr < 0 || nc >= this.cols || nr >= this.rows) continue
        const next = nr * this.cols + nc
        if (seen[next * 5 + n]) continue
        if (this.solid[next] && !goal[next]) continue
        let price = 1 + (d < 4 && d !== n ? BEND : 0) + (this.near[next] ? NEAR : 0)
        let over = 0
        if (this.owner[next] && this.owner[next] !== id) {
          if (this.runs[next] & 4 || this.runs[next] & (DX[n] ? 1 : 2)) continue
          price += CROSS
          over = 1
        }
        const total = cost[k] + price + ahead(this.x0 + nc * G, this.y0 + nr * G)
        if (total > limit) continue
        cell.push(next)
        dir.push(n)
        prev.push(k)
        crossed.push(crossed[k] + over)
        cost.push(cost[k] + price)
        heap.push(total, cell.length - 1)
      }
      if (cell.length > 60_000) return null
    }
    return null
  }

  private trail(k: number, cell: number[], dir: number[], prev: number[], crossings: number, cost: number) {
    const points: Pt[] = []
    let steps = 0
    const xy = (i: number): Pt => [this.x0 + (i % this.cols) * G, this.y0 + Math.floor(i / this.cols) * G]
    points.push(xy(cell[k]))
    for (let n = k; prev[n] >= 0; n = prev[n]) {
      steps++
      const p = prev[n]
      if (prev[p] < 0 || dir[p] !== dir[n]) points.push(xy(cell[p]))
    }
    return { points: points.reverse(), crossings, cost, steps }
  }
}

/** A binary heap of (priority, value); equal priorities come out in the order they went in, so a layout never varies. */
class Heap {
  private readonly key: number[] = []
  private readonly val: number[] = []
  get size() {
    return this.key.length
  }
  private less(a: number, b: number) {
    return this.key[a] < this.key[b] || (this.key[a] === this.key[b] && this.val[a] < this.val[b])
  }
  private swap(a: number, b: number) {
    ;[this.key[a], this.key[b]] = [this.key[b], this.key[a]]
    ;[this.val[a], this.val[b]] = [this.val[b], this.val[a]]
  }
  push(key: number, val: number) {
    let i = this.key.push(key) - 1
    this.val.push(val)
    while (i > 0) {
      const up = (i - 1) >> 1
      if (!this.less(i, up)) break
      this.swap(i, up)
      i = up
    }
  }
  pop() {
    const out = this.val[0]
    const key = this.key.pop()!
    const val = this.val.pop()!
    if (this.key.length) {
      this.key[0] = key
      this.val[0] = val
      for (let i = 0; ; ) {
        const l = 2 * i + 1
        const r = l + 1
        let m = i
        if (l < this.key.length && this.less(l, m)) m = l
        if (r < this.key.length && this.less(r, m)) m = r
        if (m === i) break
        this.swap(i, m)
        i = m
      }
    }
    return out
  }
}
