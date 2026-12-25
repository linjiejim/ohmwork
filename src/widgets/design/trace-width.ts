/*
 * IPC-2221 trace sizing:
 *   I = k · ΔT^0.44 · A^0.725      A in mil², k = 0.048 (outer layer) or 0.024 (inner layer)
 *   A = (I / (k · ΔT^0.44))^(1 / 0.725),   width = A / thickness,   1 oz copper = 1.378 mil ≈ 35 μm
 * Resistance of the trace: R = ρ · L / (w · t), ρ(copper) = 1.72e-8 Ω·m.
 */
export const MIL_PER_OZ = 1.378
export const M_PER_OZ = 35e-6
export const MM_PER_MIL = 0.0254
export const RHO_CU = 1.72e-8

export type Layer = "outer" | "inner"

export function widthMm(i: number, dT: number, oz: number, layer: Layer) {
  const k = layer === "inner" ? 0.024 : 0.048
  const area = (i / (k * dT ** 0.44)) ** (1 / 0.725)
  return (area / (oz * MIL_PER_OZ)) * MM_PER_MIL
}

/** The same formula turned round: how much a trace of `w` mm warms at `i` amps. */
export function riseC(i: number, w: number, oz: number, layer: Layer) {
  const k = layer === "inner" ? 0.024 : 0.048
  const area = (w / MM_PER_MIL) * oz * MIL_PER_OZ
  return (i / (k * area ** 0.725)) ** (1 / 0.44)
}
