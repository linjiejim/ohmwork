/*
 * A teardown board as data: what scripts/boards/*.py extract from the manufacturer's design files.
 * Millimetres, board coordinates (x right, y up, as in the CAD file), side 0 = top, 1 = bottom, 2 = both.
 */

export type Side = 0 | 1 | 2

/** [x, y, w, h, rot°, shape, side, drill, net] — shape "rect" | "round" | "oct" | "long"; drill 0 for SMD lands; net −1 when unconnected. */
export type Pad = [number, number, number, number, number, string, Side, number, number]
/** [x, y, diameter, drill, net] */
export type Via = [number, number, number, number, number]
/** [net, side, width, x1, y1, x2, y2] */
export type Trace = [number, Side, number, number, number, number, number]
/** [ref, value, package, x, y, rot°, side, [x0, y0, x1, y1] the package outline in its own coordinates] */
export type PartRow = [string, string, string, number, number, number, Side, [number, number, number, number]]

export interface BoardData {
  id: string
  size: { w: number; h: number; t: number }
  origin: [number, number]
  outline: [number, number][]
  holes: { x: number; y: number; d: number }[]
  nets: string[]
  parts: PartRow[]
  pads: Pad[]
  vias: Via[]
  traces: Trace[]
  pours: { net: number; side: Side; isolate: number; pts: [number, number][] }[]
  silk: {
    /** [top, bottom]: [x1, y1, x2, y2, width] */
    lines: [number, number, number, number, number][][]
    /** [top, bottom]: [x, y, r, width] */
    circles: [number, number, number, number][][]
    texts: { x: number; y: number; size: number; rot: number; side: Side; text: string; align: string }[]
  }
}

/** One part on the board, as the scene uses it. */
export interface PlacedPart {
  ref: string
  value: string
  pkg: string
  x: number
  y: number
  rot: number
  side: Side
  box: [number, number, number, number]
}

export const partsOf = (data: BoardData): PlacedPart[] =>
  data.parts.map(([ref, value, pkg, x, y, rot, side, box]) => ({ ref, value, pkg, x, y, rot, side, box }))
