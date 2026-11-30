/*
 * A thin centre-fed dipole, length in wavelengths: its far field and the shapes the flat and 3D
 * pattern views draw from it. Plain numbers, no drawing library, so the lesson's flat view and the
 * lazily loaded 3D view share the same model.
 */

/**
 * Far field of a thin centre-fed dipole with a sinusoidal current, θ measured
 * from the wire: |cos(kL/2·cos θ) − cos(kL/2)| / sin θ, with kL/2 = π·L/λ.
 * On the axis (sin θ → 0) the limit is 0.
 */
export function field(length: number, theta: number) {
  const s = Math.sin(theta)
  if (Math.abs(s) < 1e-6) return 0
  const a = Math.PI * length
  return Math.abs((Math.cos(a * Math.cos(theta)) - Math.cos(a)) / s)
}

/** Peak direction, −3 dB width of the main lobe, and directivity by integrating the pattern over the sphere. */
export function analyse(length: number) {
  const n = 1440
  const step = Math.PI / n
  let max = 0
  let peak = Math.PI / 2
  let integral = 0
  for (let i = 0; i <= n; i++) {
    const theta = i * step
    const f = field(length, theta)
    // the pattern is mirror-symmetric about 90°, so look for the peak in the first half only
    if (i <= n / 2 && f > max + 1e-9) {
      max = f
      peak = theta
    }
    integral += (i === 0 || i === n ? 0.5 : 1) * f * f * Math.sin(theta) * step
  }
  const half = max * Math.SQRT1_2
  let lo = peak
  let hi = peak
  while (lo > 0 && field(length, lo) >= half) lo -= step
  while (hi < Math.PI && field(length, hi) >= half) hi += step
  const directivity = integral > 0 ? (2 * max * max) / integral : 1
  return { max: max || 1, peak, peakDeg: (peak * 180) / Math.PI, widthDeg: ((hi - lo) * 180) / Math.PI, dbi: 10 * Math.log10(directivity) }
}

/*
 * The 3D pattern. The wire lies along x; θ is measured from it, φ turns round it from +y towards +z.
 * A point of the pattern is r(θ) · (cos θ, sin θ cos φ, sin θ sin φ), with r scaled so the peak is 1.
 */

/** Rows from one end of the wire to the other: 1.5° apart, fine enough for the narrow lobes at 1.5 λ. */
export const THETA_STEPS = 120
/** Columns round the wire. */
export const PHI_STEPS = 54

/** r(θ) for every row, the peak scaled to 1. */
export function patternRadii(length: number, max = analyse(length).max) {
  return Array.from({ length: THETA_STEPS + 1 }, (_, i) => field(length, (Math.PI * i) / THETA_STEPS) / max)
}

function put(out: Float32Array, at: number, r: number, theta: number, phi: number) {
  out[at] = r * Math.cos(theta)
  out[at + 1] = r * Math.sin(theta) * Math.cos(phi)
  out[at + 2] = r * Math.sin(theta) * Math.sin(phi)
}

/** Vertex positions of the pattern's surface between two angles φ (a grid of THETA_STEPS + 1 rows × PHI_STEPS + 1 columns). */
export function surfacePositions(radii: number[], phiFrom: number, phiTo: number) {
  const out = new Float32Array((THETA_STEPS + 1) * (PHI_STEPS + 1) * 3)
  for (let i = 0; i <= THETA_STEPS; i++) {
    const theta = (Math.PI * i) / THETA_STEPS
    for (let j = 0; j <= PHI_STEPS; j++) put(out, (i * (PHI_STEPS + 1) + j) * 3, radii[i], theta, phiFrom + ((phiTo - phiFrom) * j) / PHI_STEPS)
  }
  return out
}

/** Triangles of that grid. The same for every length, so the geometry is built once and only its positions change. */
export function surfaceIndex() {
  const out = new Uint32Array(THETA_STEPS * PHI_STEPS * 6)
  let k = 0
  for (let i = 0; i < THETA_STEPS; i++) {
    for (let j = 0; j < PHI_STEPS; j++) {
      const a = i * (PHI_STEPS + 1) + j
      const b = a + PHI_STEPS + 1
      out.set([a, b, a + 1, b, b + 1, a + 1], k)
      k += 6
    }
  }
  return out
}

/**
 * The pattern cut by the half-plane at angle φ: the origin, then the outline from one end of the wire
 * to the other. The region is star-shaped round the origin, so a fan from vertex 0 fills it.
 */
export function capPositions(radii: number[], phi: number) {
  const out = new Float32Array((THETA_STEPS + 2) * 3)
  for (let i = 0; i <= THETA_STEPS; i++) put(out, (i + 1) * 3, radii[i], (Math.PI * i) / THETA_STEPS, phi)
  return out
}

/** The fan over capPositions. */
export function capIndex() {
  const out = new Uint32Array(THETA_STEPS * 3)
  for (let i = 0; i < THETA_STEPS; i++) out.set([0, i + 1, i + 2], i * 3)
  return out
}

/** The outline of the cut at angle φ as [x, y, z] points, repeats (where r stays 0 near the wire) dropped. */
export function sliceOutline(radii: number[], phi: number): [number, number, number][] {
  const points: [number, number, number][] = []
  const p = new Float32Array(3)
  for (let i = 0; i <= THETA_STEPS; i++) {
    put(p, 0, radii[i], (Math.PI * i) / THETA_STEPS, phi)
    const last = points[points.length - 1]
    if (last && Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) < 1e-4) continue
    points.push([p[0], p[1], p[2]])
  }
  return points
}
