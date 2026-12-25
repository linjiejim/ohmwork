/*
 * Is a drawing new, or an old answer opened again? The panel draws a finished block afresh, and the code that draws
 * it may still be downloading when the answer ends, so the block itself can't tell. The small part that is always
 * there (tutor-block.tsx) notes when it last saw a block still being written.
 */
const WINDOW = 15_000
let last = 0

export const sawArriving = () => void (last = Date.now())

/** True once per block that was being written a moment ago. */
export function justArrived() {
  const fresh = Date.now() - last < WINDOW
  last = 0
  return fresh
}
