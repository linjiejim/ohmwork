/*
 * The chapter's running example, a real brushed motor: Mabuchi RS-385PH-2465, ferrite magnets, 82 g.
 * https://product.mabuchi-motor.com/detail.html?id=255, at 12 V:
 *   no load          8000 r/min  0.15 A
 *   best efficiency  6840 r/min  0.86 A   9.64 mN·m  6.91 W
 *   stall                 0      5.08 A  66.5  mN·m
 * The model takes only the no-load and stall rows; the best-efficiency row comes out of it to three digits
 * (src/tests/motors.test.ts).
 */
const TAU = 2 * Math.PI

export const RATED_V = 12
export const NO_LOAD_RPM = 8000
export const NO_LOAD_A = 0.15
export const STALL_A = 5.08
export const STALL_NM = 66.5e-3

export const rpm = (w: number) => (w * 60) / TAU
export const radps = (n: number) => (n * TAU) / 60

/** Winding (and brush) resistance: a motor held still is only this. */
export const R = RATED_V / STALL_A
/** Back-EMF per rad/s. */
export const KE = (RATED_V - NO_LOAD_A * R) / radps(NO_LOAD_RPM)
/** Torque per ampere. KE and KT are one number in theory; the catalogue's two rows put them 3% apart. */
export const KT = STALL_NM / (STALL_A - NO_LOAD_A)

export interface OperatingPoint {
  /** Shaft speed, rad/s. */
  w: number
  i: number
  /** Back-EMF. */
  e: number
  /** Heat in the winding, I²R. */
  heat: number
  /** Mechanical power out. */
  out: number
  efficiency: number
  stalled: boolean
}

/** Steady running at `v` volts against `load` N·m. Heavier than the motor can turn: it stands still, and only R limits the current. */
export function steady(v: number, load: number): OperatingPoint {
  const i = NO_LOAD_A + load / KT
  const w = (v - i * R) / KE
  if (w <= 0) {
    const stall = v / R
    return { w: 0, i: stall, e: 0, heat: stall * stall * R, out: 0, efficiency: 0, stalled: true }
  }
  return { w, i, e: KE * w, heat: i * i * R, out: load * w, efficiency: (load * w) / (v * i), stalled: false }
}

/**
 * Inertia of the rotor, estimated (the catalogue gives none): 25 g at an 8.5 mm radius, m·r²/2.
 * What the motor drives comes on top.
 */
export const ROTOR_J = 0.9e-6

/** Copper in the winding, estimated at 10 g of the motor's 82 g, 0.385 J/(g·K). */
export const WINDING_C = 10 * 0.385
/** Copper's resistance grows by 0.39% per kelvin. */
export const COPPER_ALPHA = 0.0039

/** Winding temperature of a stalled motor, all the heat staying in the copper: [seconds, °C][] and the current beside it. */
export function stallHeating(v: number, seconds: number, steps = 240, limit = 400) {
  const temp: [number, number][] = [[0, 25]]
  const current: [number, number][] = [[0, v / R]]
  const dt = seconds / steps
  let t25 = 25
  for (let k = 1; k <= steps; k++) {
    const r = R * (1 + COPPER_ALPHA * (t25 - 25))
    t25 = Math.min(limit, t25 + (((v * v) / r) * dt) / WINDING_C)
    temp.push([k * dt, t25])
    current.push([k * dt, v / (R * (1 + COPPER_ALPHA * (t25 - 25)))])
  }
  return { temp, current }
}

/**
 * Starting from rest with a flywheel of inertia `j` on the shaft, the supply ramping up over `ramp` seconds.
 * The winding's inductance is left out: its time constant is a fraction of a millisecond.
 */
export function startUp(v: number, j: number, ramp: number, seconds: number, steps = 1500) {
  const dt = seconds / steps
  const current: [number, number][] = []
  const speed: [number, number][] = []
  let w = 0
  let peak = 0
  for (let k = 0; k <= steps; k++) {
    const t = k * dt
    const u = ramp > 0 ? v * Math.min(1, t / ramp) : v
    const i = (u - KE * w) / R
    peak = Math.max(peak, i)
    if (k % 5 === 0) {
      current.push([t, i])
      speed.push([t, rpm(w)])
    }
    // friction takes the no-load current's torque; it can hold the rotor, never push it back
    const torque = KT * i - KT * NO_LOAD_A
    // exact step of the first-order lag, so a tiny rotor can't make the integration ring
    const tau = ((ROTOR_J + j) * R) / (KE * KT)
    const target = (u - NO_LOAD_A * R) / KE
    if (w <= 0 && torque <= 0) w = 0
    else w = Math.max(0, target + (w - target) * Math.exp(-dt / tau))
  }
  return { current, speed, peak }
}
