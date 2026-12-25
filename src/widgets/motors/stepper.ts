const { PI, SQRT2, asin, cos, hypot, max, min, sin, sqrt } = Math

/*
 * The stepper of this lesson: SongYang SY42STH38-1684A, a 42 mm, 200-step hybrid motor.
 * https://www.pololu.com/file/0J714/SY42STH38-1684A.pdf: 1.68 A, 1.65 Ω, 3.2 mH a phase, 36 N·cm holding torque
 * (both phases on), and a pull-out curve at 24 V, half-stepping, 1.68 A.
 */
export const RATED_A = 1.68
export const R = 1.65
export const L = 3.2e-3
/** N·cm, both phases at full current. */
export const HOLDING = 36
export const STEPS = 200
/** Pole pairs: four full steps are one electrical turn. */
export const PAIRS = STEPS / 4

/** N·m per ampere of one phase: with two phases on, their pulls add as vectors, √2 of one. */
const KT = HOLDING / 100 / (SQRT2 * RATED_A)

/** The datasheet's curve read off the drawing: [r/min, N·cm]. Half-stepping, so 400 pulses make a turn. */
export const DATASHEET: [number, number][] = (
  [
    [200, 26],
    [500, 29],
    [700, 30],
    [900, 28],
    [1200, 24],
    [1800, 24],
    [2400, 22.5],
    [3000, 22],
    [4000, 19.5],
    [5000, 18.5],
  ] as const
).map(([pps, t]) => [(pps * 60) / (2 * STEPS), t])

/**
 * How much current the driver can still push through a phase at this speed, and the torque it makes.
 * Sinusoidal currents in step with the back-EMF: V² = (E + iR)² + (ωL·i)², and the driver's limit caps i.
 */
export function pullOut(v: number, rpm: number) {
  const w = (rpm * 2 * PI) / 60
  const x = PAIRS * w * L
  const e = KT * w
  const a = R * R + x * x
  const b = 2 * e * R
  const d = b * b - 4 * a * (e * e - v * v)
  const i = d > 0 ? max(0, (sqrt(d) - b) / (2 * a)) : 0
  const amps = min(RATED_A, i)
  return { amps, torque: KT * amps * 100, limited: i < RATED_A }
}

// ── one step at a time ──────────────────────────────────────────────────────

/** The finest step the lab knows: a sixteenth of a full step. */
export const FINE = 16
const RAD = PI / 180
/** Electrical degrees of the field after `n` sixteenths. Full steps land between two poles, both phases on. */
export const fieldAngle = (n: number) => 45 + (n * 90) / FINE
/** Phase currents as a share of the limit. */
export const phases = (n: number) => ({ a: cos(fieldAngle(n) * RAD), b: sin(fieldAngle(n) * RAD) })

const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180

/**
 * Where the rotor comes to rest (electrical degrees) when the field moves to `field` and dry friction holds it back:
 * the pull is sin(lag) of the holding torque, and nothing moves until that beats `friction` (a share of it too).
 */
export function settle(rotor: number, field: number, friction: number) {
  const lag = wrap(field - rotor)
  if (Math.abs(sin(lag * RAD)) <= friction + 1e-9 && Math.abs(lag) <= 90) return rotor
  if (friction >= 1) return rotor
  const rest = (Math.sign(lag) * asin(friction)) / RAD
  return rotor + lag - rest
}

/** Torque one microstep adds, as a share of the holding torque: sin(90° / microsteps per step). */
export const increment = (micro: number) => sin((90 / micro) * RAD)

export const vector = (deg: number, r: number) => [r * cos(deg * RAD), -r * sin(deg * RAD)] as const
export const magnitude = (n: number) => hypot(phases(n).a, phases(n).b)
