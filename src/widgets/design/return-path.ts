import type { Pt } from "@/lab"

/*
 * Where does the return current flow in a ground plane? A qualitative sketch, not a field solver, shared by
 * ReturnPathLab's flat top view and its 3D view. The share that hugs the trace follows the usual
 * "inductive part of an impedance" curve,
 *
 *   s = x / √(1 + x²),   x = f / f_c,   f_c ≈ 30 kHz
 *
 * so the plane is resistive (straight-line return) at 1 kHz and inductive (return under the trace) by 1 MHz,
 * which is the order of magnitude seen on real boards.
 *
 * Coordinates are the flat picture's, 320 × 220, seen from above:
 *   plane 10..310 × 10..210
 *   driver A box 48..72 × 158..182 (centre 60, 170); receiver B box 248..272 × 158..182 (centre 260, 170)
 *   signal trace (top layer): (60, 158) → (60, 60) → (260, 60) → (260, 158)
 *   low-frequency return: seven arcs from B to A, bulging to y = 170 ± 10, ± 20, ± 30 at mid-span (140..200)
 *   high-frequency return: the trace's path backwards, drawn as a 12 px band under it
 *   slot in the plane: x 156..164, y 10..106; the band then dips around its end through (160, 124)
 */

export const FC = 30e3

/** Share of the return current that runs under the trace (0 … 1) at frequency f. */
export function underShare(f: number) {
  const x = f / FC
  return x / Math.sqrt(1 + x * x)
}

export const PLANE_BOX = { x0: 10, y0: 10, x1: 310, y1: 210 }
export const SLOT_BOX = { x0: 156, y0: 10, x1: 164, y1: 106 }
export const A: Pt = [60, 170]
export const B: Pt = [260, 170]
export const TRACE: Pt[] = [
  [60, 158],
  [60, 60],
  [260, 60],
  [260, 158],
]

/** Low-frequency return: quadratic Béziers from B to A, control point (160, 170 + 20k), k = −3 … 3. */
export const ARCS = [-3, -2, -1, 0, 1, 2, 3].map((k) => ({
  k,
  /** Arcs further from the straight line carry less of the current. */
  weight: 1 - 0.18 * Math.abs(k),
  points: Array.from({ length: 21 }, (_, n): Pt => {
    const t = n / 20
    return [260 - 200 * t, 170 + 40 * k * t * (1 - t)]
  }),
}))

/** High-frequency return, from B back to A: right under the trace, or around the end of the slot. */
export const UNDER_TRACE: Pt[] = [
  [260, 158],
  [260, 60],
  [60, 60],
  [60, 158],
]
export const AROUND_SLOT: Pt[] = [
  [260, 158],
  [260, 60],
  [208, 60],
  [172, 112],
  [160, 124],
  [148, 112],
  [112, 60],
  [60, 60],
  [60, 158],
]
/** The extra loop the detour adds. */
export const EXTRA_LOOP: Pt[] = [
  [208, 60],
  [172, 112],
  [160, 124],
  [148, 112],
  [112, 60],
]

/** Points as an SVG path: "M x y L x y …", closed with Z when asked. */
export function pathOf(points: Pt[], close = false) {
  return points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("") + (close ? "Z" : "")
}
