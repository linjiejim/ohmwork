/*
 * A three-phase brushless motor driven in six steps. Angles are electrical degrees; one turn of the shaft is as many
 * electrical turns as the rotor has pole pairs. Commutation as in Microchip AN885 (two phases on, the third floating,
 * a new pattern every 60°): https://ww1.microchip.com/downloads/en/AppNotes/00885a.pdf
 * Hall sensors 120° apart, as TI's SLVAEG3 places them: https://www.ti.com/lit/slvaeg3
 */
export const PHASES = ["A", "B", "C"] as const
export type Phase = (typeof PHASES)[number]
/** What the driver does with a phase: to the supply, to ground, or let go. */
export type Leg = 1 | -1 | 0

const turn = (deg: number) => ((deg % 360) + 360) % 360

/** Back-EMF of phase A over a turn, ideal trapezoid: flat for 120° at each polarity, 60° slopes between. */
export function trapezoid(deg: number) {
  const d = turn(deg)
  if (d < 30) return d / 30
  if (d < 150) return 1
  if (d < 210) return (180 - d) / 30
  if (d < 330) return -1
  return (d - 360) / 30
}
export const emf = (deg: number) => [trapezoid(deg), trapezoid(deg - 120), trapezoid(deg - 240)] as const

/** The six patterns, in the order the rotor asks for them. Pattern k holds from 30° + 60°k. */
export const STEPS: readonly (readonly [Leg, Leg, Leg])[] = [
  [1, -1, 0],
  [1, 0, -1],
  [0, 1, -1],
  [-1, 1, 0],
  [-1, 0, 1],
  [0, -1, 1],
]

export const sector = (deg: number) => Math.floor(turn(deg - 30) / 60) % 6

/** Three Hall switches 120° apart, each high for half a turn; their edges are where the pattern changes. */
export const halls = (deg: number) => [turn(deg + 30) < 180, turn(deg - 90) < 180, turn(deg - 210) < 180].map(Number) as [number, number, number]

/** Torque at an angle as a share of the best: current × back-EMF of the two driven phases. `late`: how far behind the commutation is. */
export function torque(deg: number, late = 0) {
  const legs = STEPS[sector(deg - late)]
  return emf(deg).reduce((sum, e, k) => sum + e * legs[k], 0) / 2
}

export function averageTorque(late: number) {
  let sum = 0
  const n = 720
  for (let k = 0; k < n; k++) sum += torque((k * 360) / n + 0.25, late)
  return sum / n
}

/** No-load speed from the KV rating, and how often the driver has to switch. */
export function spin(kv: number, volts: number, pairs: number) {
  const rpm = kv * volts
  const hertz = (rpm / 60) * pairs
  return { rpm, hertz, perSecond: hertz * 6 }
}
/** N·m per ampere: the same constant as KV, seen from the other side. */
export const torquePerAmp = (kv: number) => 60 / (2 * Math.PI * kv)
