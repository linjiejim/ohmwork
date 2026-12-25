/*
 * A small analog servo of the SG90 kind: 0.1 s for 60° (4.8 V, no load), 1.8 kg·cm of stall torque, a 10 µs dead band
 * (the datasheet: https://www.friendlywire.com/projects/ne555-servo-safe/SG90-datasheet.pdf) and 360 mA stalled
 * (measured: https://protosupplies.com/product/servo-motor-micro-sg90/).
 *
 * Inside, a one-shot timed by the potentiometer on the output shaft makes a pulse of its own; the difference between
 * the two pulses is the error, its sign turns the H-bridge, its width sets how hard the motor pushes.
 */
export const SPEED = 600
export const STALL_KGCM = 1.8
export const STALL_A = 0.36
export const DEAD_US = 10
/** Degrees per millisecond of pulse: 0.5 ms is 0°, 2.5 ms is 180°. */
export const PER_MS = 90
export const FRAME = 0.02

export const angleOf = (ms: number) => (ms - 0.5) * PER_MS
export const pulseOf = (deg: number) => 0.5 + deg / PER_MS

/** Seconds the bare motor and gears take to pick up speed (estimated; the datasheet gives none). */
const TAU = 0.012
/** Gears that rub: this share of the stall torque goes before anything moves (estimated). */
const RUB = 0.04

/** What the loop asks of the motor, −1 to 1: nothing inside the dead band, full power once the error reaches `full` degrees. */
export function effort(error: number, full: number) {
  return Math.abs(error) <= (DEAD_US / 1000) * PER_MS ? 0 : Math.max(-1, Math.min(1, error / full))
}

export interface Response {
  points: [number, number][]
  /** Degrees past the target at the furthest. */
  over: number
  /** Where it ends up on average, and how much it still swings, over the last fifth. */
  rest: number
  swing: number
  /** Seconds until it stays within 3° of where it ends up; null while it keeps swinging. */
  settled: number | null
  /** Share of the stall torque it holds with at the end. */
  hold: number
}

/**
 * From `from` to `target` degrees. `full`: the error that calls for full power; `inertia`: times the bare servo's own;
 * `load`: a steady push back, kg·cm. The error is read once a frame, when a pulse arrives.
 */
export function respond({ from, target, full, inertia, load, seconds = 1 }: { from: number; target: number; full: number; inertia: number; load: number; seconds?: number }): Response {
  const dt = 1e-4
  const steps = Math.round(seconds / dt)
  const frame = Math.round(FRAME / dt)
  const push = load / STALL_KGCM
  const gain = SPEED / (TAU * inertia)
  const points: [number, number][] = []
  let x = from
  let w = 0
  let u = 0
  let far = -Infinity
  let used = 0
  const dir = Math.sign(target - from) || 1
  for (let k = 0; k <= steps; k++) {
    if (k % frame === 0) u = effort(target - x, full)
    if (k % 20 === 0) points.push([k * dt, x])
    far = Math.max(far, dir * (x - target))
    // gravity always pulls towards 0°; friction holds a standing shaft and slows a moving one
    const pull = u - w / SPEED - push
    if (Math.abs(w) < 0.5 && Math.abs(pull) <= RUB) w = 0
    else w += (pull - RUB * (Math.abs(w) < 0.5 ? Math.sign(pull) : Math.sign(w))) * gain * dt
    x += w * dt
    // the stops at both ends of the travel
    if (x < -5) [x, w] = [-5, 0]
    if (x > 185) [x, w] = [185, 0]
    if (k > steps * 0.8) used += Math.abs(u)
  }
  const tail = points.filter(([t]) => t >= seconds * 0.8).map(([, a]) => a)
  const rest = tail.reduce((s, a) => s + a, 0) / tail.length
  const swing = Math.max(...tail) - Math.min(...tail)
  let settled: number | null = null
  if (swing < 3) for (let i = points.length - 1; i >= 0 && Math.abs(points[i][1] - rest) <= 3; i--) settled = points[i][0]
  return { points, over: Math.max(0, far), rest, swing, settled, hold: used / (steps * 0.2) }
}
