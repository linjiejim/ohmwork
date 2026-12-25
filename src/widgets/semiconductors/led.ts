import { solveDiodeLoop } from "@/lab"

export type Hue = "red" | "green" | "blue" | "white"

/*
 * Each LED is a Shockley junction plus a little series resistance, pinned so
 * that it drops `vf` at 10 mA. Red then reads 1.76 V at 1 mA and 2.08 V at
 * 20 mA; blue / white 2.75 V and 3.15 V — the spread real parts show.
 */
export const LEDS: Record<Hue, { vf: number; nVt: number; rs: number }> = {
  red: { vf: 2.0, nVt: 0.05, rs: 5 },
  green: { vf: 2.2, nVt: 0.05, rs: 6 },
  blue: { vf: 3.0, nVt: 0.07, rs: 10 },
  white: { vf: 3.0, nVt: 0.07, rs: 10 },
}

/** Vf in the table above is quoted at this current; it is also the current the suggested resistor aims for. */
export const I_NOM = 0.01
/** Rated continuous current of an ordinary indicator LED. */
export const I_MAX = 0.02

export function ledLoop(vs: number, r: number, led: { vf: number; nVt: number; rs: number }) {
  const is = I_NOM / (Math.exp((led.vf - I_NOM * led.rs) / led.nVt) - 1)
  const { vd, id } = solveDiodeLoop(vs, r + led.rs, is, led.nVt)
  return { i: id, v: vd + id * led.rs }
}
