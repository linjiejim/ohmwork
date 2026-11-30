import * as React from "react"
import { useCopy } from "@/i18n/react"
import { BoardScene, type BoardLook, type BoardSceneProps } from "../three/BoardScene"
import { BoardTour, type TourProps } from "../three/BoardTour"
import { ESP32_SOLID_COPY, esp32Focus } from "./solid-copy"
import { FINISH } from "../three/palette"
import type { BoardData } from "../three/types"
import data from "./board3d.json"
import { maleHeader, microUsb, sot223, sot23, tact3x4, wroom32e } from "./parts3d"

/*
 * The ESP32-DevKitC V4 in 3D, loaded only when the reader picks 立体 on the board map.
 *
 * board3d.json comes from Espressif's PCB layout print, esp32_devkitc_v4_pcb_layout.pdf, scaled to their
 * dimension drawing, through scripts/boards/esp32-pdf-board3d.py: the outline, every pad, trace, via, pour and
 * silkscreen label are theirs. The board is turned so the USB end is on the left, as on the lesson's map.
 * The parts are drawn from datasheets at the positions in that layout. Sizes in millimetres: l along the
 * footprint's x, w along its y, h tall.
 */

const ESP32_LOOK: BoardLook = {
  finish: FINISH.esp32,
  parts: {
    "ESP32-WROOM-32E": { kind: "custom", build: wroom32e },
    QFN28: { kind: "ic", l: 5, w: 5, h: 0.85, leads: "none", perSide: [0, 0, 0, 0], pitch: 0.5 },
    SOT223: { kind: "custom", build: sot223(["AMS1117", "3.3"]) },
    SOT23: { kind: "custom", build: sot23 },
    SOD323: { kind: "diode", l: 2.5, w: 1.25, h: 0.9 },
    SOD523: { kind: "diode", l: 1.6, w: 0.8, h: 0.6 },
    LED0603: { kind: "led", l: 1.6, w: 0.8, h: 0.6, colour: "red" },
    C0603: { kind: "chip", l: 1.6, w: 0.8, h: 0.8, body: "ceramic" },
    // C15 is on the layout but not fitted on today's boards (the schematic marks it NC): its pads stay bare
    C0402: (p) => (p.ref === "C15" ? { kind: "none" } : { kind: "chip", l: 1.0, w: 0.5, h: 0.5, body: "ceramic" }),
    R0402: { kind: "chip", l: 1.0, w: 0.5, h: 0.35, body: "resistor" },
    "SW-3X4": { kind: "custom", build: tact3x4 },
    "MICRO-USB": { kind: "custom", build: microUsb },
    "HDR-1X19": { kind: "custom", build: () => maleHeader(19, data.size.t) },
  },
  leds: {
    D1: { colour: "red", on: "always" },
  },
}

/** The scene with this board's data and look. */
function Scene(props: BoardSceneProps) {
  return <BoardScene data={data as unknown as BoardData} look={ESP32_LOOK} {...props} />
}

/** The 3D board and its tour, for the board map's 立体 view (loaded only then, words included). */
export default function Esp32Solid(props: TourProps) {
  const s = useCopy(ESP32_SOLID_COPY)
  const tour = React.useMemo(() => ({ focus: esp32Focus(s.labels), about: s.about, parts: s.parts, overview: s.overview, label: s.label }), [s])
  return <BoardTour Scene={Scene} tour={tour} {...props} />
}
