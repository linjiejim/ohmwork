import { clamp } from "jim-learn/kit/lab"

/*
 * Circuit maths for this course's widgets and tools. The general helpers (clamp, lerp, linspace, rk4, dB,
 * the E-series) are jim-learn/kit's and come through "@/lab" as well.
 */

/** Two resistances (or impedances) in parallel. */
export function parallel(...r: number[]) {
  const g = r.reduce((sum, x) => sum + 1 / x, 0)
  return g === 0 ? Infinity : 1 / g
}

/** Shockley diode current. Is ≈ 1e-12 A and n·Vt ≈ 0.05 V suit a small silicon diode. */
export function diodeCurrent(v: number, is = 1e-12, nVt = 0.05) {
  return is * (Math.exp(clamp(v / nVt, -60, 60)) - 1)
}

/**
 * Solve "a source behind a resistor feeds a diode" for the operating point:
 * find Vd where (vs − Vd) / r = Id(Vd). Bisection, always converges.
 */
export function solveDiodeLoop(vs: number, r: number, is = 1e-12, nVt = 0.05): { vd: number; id: number } {
  if (vs <= 0) return { vd: vs, id: diodeCurrent(vs, is, nVt) }
  let lo = 0
  let hi = vs
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if ((vs - mid) / r > diodeCurrent(mid, is, nVt)) lo = mid
    else hi = mid
  }
  const vd = (lo + hi) / 2
  return { vd, id: (vs - vd) / r }
}
