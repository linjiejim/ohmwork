export type Kind = "logic" | "standard"

/*
 * Simplified MOSFET: the textbook square-law channel (transconductance K,
 * threshold Vth) in series with a fixed resistance for the silicon and the
 * package. Fully on, Rds = rs + 1 / (K·(Vgs − Vth)):
 *   logic-level  33 mΩ at 3.3 V, 26 mΩ at 4.5 V, 19 mΩ at 10 V  (AO3400 / IRLZ44N territory)
 *   standard     off at 3 V,      37 mΩ at 4.5 V, 20 mΩ at 10 V  (IRFZ44N territory)
 * Close to real parts, but not any one part's datasheet.
 */
export interface Fet {
  vth: number
  k: number
  rs: number
}

export const FETS: Record<Kind, Fet> = {
  logic: { vth: 1.5, k: 30, rs: 0.015 },
  standard: { vth: 3, k: 30, rs: 0.015 },
}

export const VDD = 12

export type State = "off" | "half" | "on"

/** N-MOS low-side switch with a resistive load to `vdd`. "half" = the channel is pinched off and limits the current itself. */
export function operate(vgs: number, fet: Fet, rl: number, vdd = VDD): { id: number; vds: number; state: State } {
  const vov = vgs - fet.vth
  if (vov <= 0) return { id: 0, vds: vdd, state: "off" }
  const rTot = rl + fet.rs
  const idSat = (fet.k / 2) * vov * vov
  // saturation: even carrying idSat, the channel still has more than Vov across it
  if (vdd - idSat * rTot >= vov) return { id: idSat, vds: vdd - idSat * rl, state: "half" }
  // triode: find the channel voltage where channel current equals what the load passes (monotonic, so bisect)
  let lo = 0
  let hi = Math.min(vov, vdd)
  for (let n = 0; n < 50; n++) {
    const mid = (lo + hi) / 2
    if (fet.k * (vov * mid - (mid * mid) / 2) < (vdd - mid) / rTot) lo = mid
    else hi = mid
  }
  const id = (vdd - (lo + hi) / 2) / rTot
  return { id, vds: vdd - id * rl, state: "on" }
}
