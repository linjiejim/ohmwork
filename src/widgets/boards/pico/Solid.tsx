import * as React from "react"
import { useCopy } from "@/i18n/react"
import { BoardScene, type BoardLook, type BoardSceneProps } from "../three/BoardScene"
import { BoardTour, type TourProps } from "../three/BoardTour"
import { PICO_SOLID_COPY, picoFocus } from "./solid-copy"
import { FINISH } from "../three/palette"
import type { PartLook } from "../three/parts"
import type { BoardData, PlacedPart } from "../three/types"
import data from "./board3d.json"
import { block, bootsel, castellations, crystal3225, microUsb, sod123fl } from "./parts3d"

/*
 * The Raspberry Pi Pico (Rev3) in 3D, loaded only when the reader picks 立体 on the board map.
 *
 * board3d.json comes from Raspberry Pi's own STEP model and BOM (Pico-R3.step, RPI-PICO_PCB-R3_BOM-R3-PUBLIC.xlsx,
 * released openly with no limitations) through scripts/boards/pico-step-board3d.py: the outline with its
 * castellations, the mounting holes, the edge and SWD pads, and the parts at the model's positions. The model
 * carries no copper and no silkscreen, and none of the 0201 / 0402 resistors and capacitors, so neither does
 * this board. Sizes in millimetres, from the model and the BOM's datasheet sizes: l along the package's x,
 * w along its y, h tall. The board lies landscape, USB on the left, pin 1 (GP0) at the lower left.
 */

const board = data as unknown as BoardData

/** Each plated hole of the edge connectors has its half-hole on the nearest board edge. */
function halfHoles(part: PlacedPart) {
  const { w, h } = board.size
  return board.pads
    .filter((p) => p[5] === "round" && p[7] > 0 && p[7] < 1.5)
    .map(([x, y]) => {
      const edges = { front: y, back: h - y, left: x, right: w - x }
      const edge = (Object.keys(edges) as (keyof typeof edges)[]).reduce((a, b) => (edges[a] <= edges[b] ? a : b))
      const at = edge === "front" ? [x, 0] : edge === "back" ? [x, h] : edge === "left" ? [0, y] : [w, y]
      return { x: at[0] - part.x, z: -(at[1] - part.y), edge }
    })
    .filter((hole) => {
      // J0 holds the long edges' 40, J2 the 3 on the short edge
      const long = hole.edge === "front" || hole.edge === "back"
      return part.ref === "J0" ? long : !long
    })
}

const edgeConnector = (part: PlacedPart): PartLook => ({ kind: "custom", build: castellations(halfHoles(part), board.size.t, FINISH.pico.pad) })

const PICO_LOOK: BoardLook = {
  finish: FINISH.pico,
  parts: {
    // U1, RP2040: QFN-56, 7 × 7 × 0.9 mm, no leads; pin 1 by the flash (see the extractor's notes)
    "7x7 QFN": { kind: "ic", l: 7, w: 7, h: 0.9, leads: "none", perSide: [0, 0, 0, 0], pitch: 0.4, marking: ["RP2-B2"] },
    // U2, RT6150B: WDFN-10, 2.5 × 2.5 × 0.75 mm
    "WDFN-10 2.5x2.5": { kind: "custom", build: block(2.5, 2.5, 0.75) },
    // U3, W25Q16JV: USON-8, 3 × 2 × 0.6 mm
    USON_2x3mm: { kind: "custom", build: block(3, 2, 0.6) },
    // Q1, DMG1012T: SOT-523, the 1.6 × 0.8 × 0.8 mm body the model has
    SOT523: { kind: "custom", build: block(1.6, 0.8, 0.8) },
    // D1, MBR120VLSF: SOD-123FL
    "SOD-123FL": { kind: "custom", build: sod123fl },
    // X1, 12 MHz crystal: 3.2 × 2.5 × 0.6 mm
    X12M000000S096: { kind: "custom", build: crystal3225 },
    // L1, SRN2512: 2.5 × 2.0 × 1.2 mm
    M2520: { kind: "chip", l: 2.5, w: 2.0, h: 1.2, body: "ferrite" },
    // C1, C2: 47 µF MLCC, 2012 metric, 1.25 mm tall
    M2012: { kind: "chip", l: 2.0, w: 1.25, h: 1.25, body: "ceramic" },
    // D2, QSME-C194: green chip LED, 1.6 × 0.8 × 0.6 mm
    "QSME-C194": { kind: "led", l: 1.6, w: 0.8, h: 0.6, colour: "green" },
    // SW1, BOOTSEL
    "TP-1221U-K9K5325": { kind: "custom", build: bootsel },
    // J1, micro-USB
    "690-005-298-486": { kind: "custom", build: microUsb },
    // J0, J2: the castellated edge connectors (fitted with nothing): their plated half-holes
    CON_PICO_40W: edgeConnector,
    CON_PICO_3W: edgeConnector,
  },
  leds: {
    D2: { colour: "green", on: "blink" },
  },
}

/** The scene with this board's data and look. */
function Scene(props: BoardSceneProps) {
  return <BoardScene data={board} look={PICO_LOOK} {...props} />
}

/** The 3D board and its tour, for the board map's 立体 view (loaded only then, words included). */
export default function PicoSolid(props: TourProps) {
  const s = useCopy(PICO_SOLID_COPY)
  const tour = React.useMemo(() => ({ focus: picoFocus(s.labels), about: s.about, parts: s.parts, overview: s.overview, label: s.label }), [s])
  return <BoardTour Scene={Scene} tour={tour} {...props} />
}
