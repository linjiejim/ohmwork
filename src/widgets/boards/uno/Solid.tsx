import * as React from "react"
import { useCopy } from "@/i18n/react"
import { BoardScene, type BoardLook, type BoardSceneProps } from "../three/BoardScene"
import { BoardTour, type TourProps } from "../three/BoardTour"
import { UNO_SOLID_COPY, unoFocus } from "./solid-copy"
import { FINISH } from "../three/palette"
import type { BoardData } from "../three/types"
import data from "./board3d.json"

/*
 * The Arduino UNO Rev3 in 3D, loaded only when the reader picks 立体 on the board map.
 *
 * board3d.json comes from Arduino's own board file, UNO-TH_Rev3e.brd (CC BY-SA 4.0), through
 * scripts/boards/eagle-board3d.py: the outline, every pad, trace, via, pour and silkscreen line are theirs.
 * The parts are drawn from their footprints and datasheets, at the positions in that file.
 * Sizes in millimetres: l along the footprint's x, w along its y, h tall.
 */

const UNO_LOOK: BoardLook = {
  finish: FINISH.uno,
  parts: {
    "DIL28-3": { kind: "dip", pins: 28, socket: true, marking: ["ATMEGA328P-PU"] },
    MLF32: { kind: "ic", l: 5, w: 5, h: 0.9, leads: "none", perSide: [0, 0, 0, 0], pitch: 0.5, marking: ["ATMEGA16U2", "MU"] },
    SOT223: { kind: "sot", l: 6.5, w: 3.5, h: 1.65, bottom: 3, top: 0, tab: true, marking: ["NCP1117", "50"] },
    "SOT-23": { kind: "sot", l: 2.9, w: 1.3, h: 1.0, bottom: 2, top: 1 },
    "SOT23-DBV": { kind: "sot", l: 2.9, w: 1.6, h: 1.1, bottom: 3, top: 2 },
    MSOP08: { kind: "ic", l: 3, w: 3, h: 1.05, leads: "gull", perSide: [0, 4, 0, 4], pitch: 0.65 },
    "C0603-ROUND": { kind: "chip", l: 1.6, w: 0.8, h: 0.8, body: "ceramic" },
    "R0603-ROUND": { kind: "chip", l: 1.6, w: 0.8, h: 0.45, body: "resistor" },
    "CT/CN0603": { kind: "chip", l: 1.6, w: 0.8, h: 0.6, body: "varistor" },
    "0805": (p) => ({ kind: "chip", l: 2.0, w: 1.25, h: p.ref === "L1" ? 0.85 : 1.0, body: "ferrite" }),
    "CHIP-LED0805": (p) => ({ kind: "led", l: 2.0, w: 1.25, h: 0.8, colour: p.value === "GREEN" ? "green" : "yellow", turn: 90 }),
    CAY16: { kind: "array", l: 3.2, w: 1.6, h: 0.5, terminals: 8 },
    PANASONIC_D: { kind: "can", d: 6.3, h: 5.8 },
    SMB: { kind: "diode", l: 5.4, w: 3.6, h: 2.2 },
    MINIMELF: { kind: "melf", l: 3.5, d: 1.4 },
    L1812: { kind: "chip", l: 4.5, w: 3.2, h: 0.85, body: "fuse" },
    "POWERSUPPLY_DC-21MM": { kind: "dc-jack" },
    PN61729: { kind: "usb-b" },
    "1X06": { kind: "header", pins: 6, rows: 1, female: true, height: 8.5 },
    "1X08": { kind: "header", pins: 8, rows: 1, female: true, height: 8.5 },
    "1X10": { kind: "header", pins: 10, rows: 1, female: true, height: 8.5 },
    "2X03": { kind: "header", pins: 3, rows: 2, female: false, height: 8.5 },
    TS42: { kind: "button", l: 5.4, w: 3.8, h: 2.5, cap: 1.9 },
    RESONATOR: { kind: "resonator", l: 3.2, w: 1.3, h: 1.0 },
    QS: { kind: "crystal", l: 6.8, w: 4.4, h: 3.5 },
  },
  leds: {
    ON: { colour: "green", on: "always" },
    L: { colour: "yellow", on: "blink" },
    TX: { colour: "yellow", on: "serial" },
    RX: { colour: "yellow", on: "serial" },
  },
}

/** The scene with this board's data and look. */
function Scene(props: BoardSceneProps) {
  return <BoardScene data={data as unknown as BoardData} look={UNO_LOOK} {...props} />
}

/** The 3D board and its tour, for the board map's 立体 view (loaded only then, words included). */
export default function UnoSolid(props: TourProps) {
  const s = useCopy(UNO_SOLID_COPY)
  const tour = React.useMemo(() => ({ focus: unoFocus(s.labels), about: s.about, parts: s.parts, overview: s.overview, label: s.label }), [s])
  return <BoardTour Scene={Scene} tour={tour} {...props} />
}
