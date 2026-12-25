import { KE, KT, NO_LOAD_A, R, RATED_V, ROTOR_J, rpm, steady } from "./dc"

/*
 * An H-bridge as four switches, and what the chapter's motor does under each setting.
 *
 *        +V ──┬───────┬──
 *            Q1      Q3
 *             ├─ M ───┤
 *            Q2      Q4
 *       GND ──┴───────┴──
 */

export interface Gates {
  /** Left leg, high side and low side. */
  q1: boolean
  q2: boolean
  /** Right leg, high side and low side. */
  q3: boolean
  q4: boolean
}

export type Drive = "forward" | "reverse" | "brake" | "coast" | "short"

export const PRESETS: Record<Exclude<Drive, "short">, Gates> = {
  forward: { q1: true, q2: false, q3: false, q4: true },
  reverse: { q1: false, q2: true, q3: true, q4: false },
  brake: { q1: false, q2: true, q3: false, q4: true },
  coast: { q1: false, q2: false, q3: false, q4: false },
}

/** What the four switches add up to. Both terminals on one rail is a brake; a terminal left hanging, a coast. */
export function drive({ q1, q2, q3, q4 }: Gates): Drive {
  if ((q1 && q2) || (q3 && q4)) return "short"
  if (q1 && q4) return "forward"
  if (q2 && q3) return "reverse"
  if ((q1 && q3) || (q2 && q4)) return "brake"
  return "coast"
}

/** A small wheel on the shaft, 1 × 10⁻⁵ kg·m², on top of the rotor. */
const J = ROTOR_J + 1e-5
const FRICTION = KT * NO_LOAD_A
const FULL = steady(RATED_V, 0)

export interface Run {
  speed: [number, number][]
  current: [number, number][]
  /** The current of largest size after the change, with its sign. */
  peak: number
  /** Seconds from the change until the shaft first stands still. */
  stop: number | null
}

/** The motor runs forward at full speed; at `at` the bridge changes to `mode`. The winding's inductance is left out. */
export function change(mode: Drive, at = 0.1, seconds = 1, steps = 2000): Run {
  const dt = seconds / steps
  const speed: [number, number][] = []
  const current: [number, number][] = []
  let w = FULL.w
  let peak = 0
  let stop: number | null = null
  // a shoot-through takes the supply down with it: the motor gets nothing
  const open = mode === "coast" || mode === "short"
  const u = mode === "forward" ? RATED_V : mode === "reverse" ? -RATED_V : 0
  for (let k = 0; k <= steps; k++) {
    const t = k * dt
    const after = t >= at
    const i = after ? (open ? 0 : (u - KE * w) / R) : FULL.i
    if (after && Math.abs(i) > Math.abs(peak)) peak = i
    if (k % 8 === 0) {
      speed.push([t, rpm(w)])
      current.push([t, i])
    }
    if (!after) continue
    const push = KT * i
    const drag = w !== 0 ? Math.sign(w) * FRICTION : Math.max(-FRICTION, Math.min(FRICTION, push))
    const next = w + ((push - drag) / J) * dt
    // friction stops a shaft, it never turns it round
    const crossed = w !== 0 && Math.sign(next) !== Math.sign(w)
    if (crossed && stop == null) stop = t - at
    w = crossed && Math.abs(push) <= FRICTION * 1.02 ? 0 : next
  }
  return { speed, current, peak, stop }
}

/** Coasting, friction alone brings it down: a straight line, so the time is speed × J / torque. */
export const COAST_STOP = (FULL.w * J) / FRICTION

// ── both switches of a leg on at once ───────────────────────────────────────

/** The bridge in the dead-time lab: 12 V, two 30 mΩ MOSFETs in series, 20 nH of loop, 2 A into the motor. */
export const LEG = { v: 12, r: 0.06, l: 20e-9, i: 2, vf: 0.8, tOn: 20e-9 }

export interface Edge {
  /** How long both conduct. */
  overlap: number
  /** Peak of the shoot-through current: it climbs at V/L until the two on-resistances stop it. */
  peak: number
  /** Extra watts from shoot-through, and from the body diode carrying the motor current while both are off. */
  shoot: number
  diode: number
}

/** One switching edge, twice a period: the one going off takes `tOff` to stop conducting, the other is told to go on `dead` later. */
export function edge(dead: number, tOff: number, f: number): Edge {
  const overlap = Math.max(0, tOff - dead - LEG.tOn)
  const tau = LEG.l / LEG.r
  const max = LEG.v / LEG.r
  const peak = max * -Math.expm1(-overlap / tau)
  const energy = LEG.v * max * (overlap + tau * Math.expm1(-overlap / tau))
  const idle = Math.max(0, dead + LEG.tOn - tOff)
  return { overlap, peak, shoot: 2 * f * energy, diode: 2 * f * LEG.vf * LEG.i * idle }
}
