/*
 * The words beside a part. Widths are estimated, not measured: a layout has to come out the same in every
 * browser, in tests and in Node.
 */
import type { Part } from "./parse.ts"

/** Roughly how wide a line of text is at 13 px (Inter; a Chinese character is as wide as it is tall). */
export function textWidth(text: string, size = 13): number {
  let w = 0
  for (const ch of text) w += ch.charCodeAt(0) > 0x2e80 ? 1 : /[MW@%Ω]/.test(ch) ? 0.86 : /[A-Z0-9+_−-]/.test(ch) ? 0.64 : /[ijl.,:;' |]/.test(ch) ? 0.3 : 0.56
  return w * size
}

const UNIT = /^([+-]?\d+(?:\.\d+)?)\s*([pnuµμmkKM]?)(Ω|ohms?|F|H|Hz|V|A|W|mAh|Ah)?$/i

/** 「10kΩ」 → 10 kΩ, "100nF" → 100 nF, "4.7k" on a resistor → 4.7 kΩ. Part numbers stay as they are. */
export function showValue(part: Pick<Part, "kind" | "value">): string {
  return part.value
    .split(" ")
    .map((word) => {
      const m = word.match(UNIT)
      if (!m || (!m[2] && !m[3])) return word
      const ohmic = part.kind === "resistor" || part.kind === "pot" || part.kind === "ldr" || part.kind === "thermistor"
      if (!m[3] && !ohmic) return word
      const unit = !m[3] || /^ohm/i.test(m[3]) ? "Ω" : m[3]
      const prefix = m[2] === "u" || m[2] === "μ" ? "µ" : m[2] === "K" ? "k" : m[2]
      return `${m[1]} ${prefix}${unit}`
    })
    .join(" ")
}

/** Name, then value; what the part is for goes beside the name. */
export function labelLines(part: Part): string[] {
  const value = showValue(part)
  const name = part.note ? `${part.id} ${part.note}` : part.id
  return value ? [name, value] : [name]
}
