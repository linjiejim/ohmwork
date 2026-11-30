/*
 * The colours of real boards and parts. The 3D teardown boards show physical objects, and their colours are
 * part of what is taught (a blue Uno, a green Pico, gold pins), so these are literal colours, the same
 * exception as the resistor colour bands (docs/DESIGN.md). Everything around the board still uses the theme.
 */

export interface BoardFinish {
  /** Solder mask over bare laminate, and over copper (traces and pours show through slightly lighter). */
  mask: string
  maskOverCopper: string
  silk: string
  /** Exposed copper: HASL (tin, silvery) or ENIG (gold). */
  pad: string
  /** The board's cut edge. */
  edge: string
}

export const FINISH = {
  /** Arduino UNO Rev3: the familiar teal-blue mask, white print, tin-plated pads. */
  uno: { mask: "#0e6e8c", maskOverCopper: "#1a87a6", silk: "#f3f3ee", pad: "#c9cdd0", edge: "#3f6f78" }, // design-allow: real board colours
  /** Raspberry Pi Pico: green mask, gold (ENIG) pads and castellations. */
  pico: { mask: "#1d6b35", maskOverCopper: "#2a8243", silk: "#f3f3ee", pad: "#d8b25c", edge: "#4c6b48" }, // design-allow: real board colours
  /** ESP32-DevKitC V4: black mask, gold pads. */
  esp32: { mask: "#151617", maskOverCopper: "#232526", silk: "#f3f3ee", pad: "#d8b25c", edge: "#2e2f30" }, // design-allow: real board colours
} satisfies Record<string, BoardFinish>

/** Part materials. */
export const MATERIAL = {
  epoxy: "#1c1c1f", // design-allow: black IC packages
  marking: "#9b9b98", // design-allow: laser-etched marking on black epoxy
  tin: "#c7cbcf", // design-allow: tinned leads and terminations
  gold: "#d6b04a", // design-allow: gold-plated pins
  steel: "#b4b9be", // design-allow: connector shells, crystal cans
  ceramic: "#b9926a", // design-allow: MLCC body
  resistor: "#202022", // design-allow: thick-film chip resistor body
  plastic: "#18181a", // design-allow: black connector and socket plastic
  white: "#ecebe4", // design-allow: white plastic (LED housings, Pico's BOOTSEL)
  glass: "#d7682b", // design-allow: MELF diode glass
  aluminium: "#c8ccd1", // design-allow: electrolytic capacitor can
  sleeve: "#1d1d20", // design-allow: capacitor base and polarity print
  fuse: "#c9a54b", // design-allow: polyfuse body
  resonator: "#cfb487", // design-allow: ceramic resonator body
  inductor: "#2a2a2c", // design-allow: ferrite parts
  module: "#141516", // design-allow: module PCB under the shield
} as const

/** What a lit LED of each colour gives off. */
export const LED_LIGHT = {
  green: "#3dff7a", // design-allow: LED emission colours
  yellow: "#ffcc33", // design-allow: LED emission colours
  red: "#ff3b2f", // design-allow: LED emission colours
  blue: "#3d8bff", // design-allow: LED emission colours
  white: "#fff8e8", // design-allow: LED emission colours
} as const

export type LedColour = keyof typeof LED_LIGHT

/**
 * Lit copper and the arcs between parts. A board looks the same in both themes, so what glows on it does
 * too: the dark theme's orange (voltage) and purple (second signal), bright enough on a blue, green or
 * black mask. Same meanings as everywhere else, only fixed in one shade.
 */
export const LIT = {
  power: "#ffa25c", // design-allow: the dark theme's --cat-orange, used on the board in both themes
  signal: "#c79bff", // design-allow: the dark theme's --cat-purple, used on the board in both themes
} as const
