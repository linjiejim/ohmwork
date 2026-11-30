/*
 * A plane electromagnetic wave travelling forward, as EmWaveLab and its 3D view draw it: the electric field
 * vertical, the magnetic field horizontal, both at right angles to the direction of travel and in step with
 * each other. (In free space B = E / c; both are drawn at the same height so they can be compared.)
 *
 * Time is slowed down a lot: the wave crawls forward at SPEED metres per animation second instead of 3 × 10⁸,
 * the same for every frequency, so the picture keeps the one thing that matters: higher frequency, shorter
 * waves, same speed.
 */

/** Speed of light, m/s. */
export const C = 299_792_458
/** How far the wave moves per second of animation, m/s. */
export const SPEED = 0.25
/** The stretch of space shown, m. */
export const SPAN = 1

/** Field strength (−1 … 1) at position z (m) and animation time t (s), for a frequency f (Hz). */
export function wave(z: number, f: number, t: number) {
  const lambda = C / f
  return Math.cos((2 * Math.PI * (z - SPEED * t)) / lambda)
}
