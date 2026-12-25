import * as React from "react"
import { Battery, Bjt, Capacitor, Coil, Crystal, Diode, Fuse, Inductor, Lamp, Led, Meter, Mosfet, Potentiometer, Resistor, Source, Switch } from "@/lab/schematic"
import type { GlowColor } from "@/lab/colors"
import { cn } from "@/lib/utils"
import type { PlacedPart } from "./place"

/*
 * A placed part as its symbol: the course's own symbols (src/lab/schematic.tsx) wherever there is one, plus the few
 * that a description can name and the lessons don't draw. Names and values are drawn by CircuitSvg, not here.
 */

const LED_COLORS: [RegExp, GlowColor][] = [
  [/red|红/i, "red"],
  [/green|绿/i, "green"],
  [/blue|蓝/i, "blue"],
  [/yellow|amber|黄/i, "amber"],
  [/orange|橙/i, "orange"],
  [/white|白/i, "white"],
]
export const ledColor = (value: string): GlowColor => LED_COLORS.find(([re]) => re.test(value))?.[1] ?? "red"

/** Extra strokes over a two-terminal symbol, turned with it. */
const Over = ({ p, d }: { p: PlacedPart; d: string }) => <path transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`} d={d} strokeWidth={1.4} />

export const PartSymbol = React.memo(function PartSymbol({ placed: p, glowing }: { placed: PlacedPart; glowing?: boolean }) {
  const at = { x: p.x, y: p.y, rot: p.rot }
  switch (p.part.kind) {
    case "resistor":
      return <Resistor {...at} />
    case "thermistor":
      return (
        <>
          <Resistor {...at} variant="iec" />
          <Over p={p} d="M-18 13H-11L11 -13" />
        </>
      )
    case "ldr":
      return (
        <>
          <Resistor {...at} variant="iec" />
          <Over p={p} d="M-10 -23L-4 -12M-4 -12L-8.5 -14.5M-4 -12L-3.5 -17M2 -23L8 -12M8 -12L3.5 -14.5M8 -12L8.5 -17" />
        </>
      )
    case "pot":
      return <Potentiometer {...at} />
    case "capacitor":
      return <Capacitor {...at} />
    case "electrolytic":
      return <Capacitor {...at} polarized />
    case "inductor":
      return <Inductor {...at} />
    case "crystal":
      return <Crystal {...at} />
    case "fuse":
      return <Fuse {...at} />
    case "switch":
      return <Switch {...at} />
    case "button":
      return <path transform={`translate(${p.x} ${p.y}) rotate(${p.rot})`} d="M-30 0H-14.5M14.5 0H30M-14.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M9.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M-14 -7H14M0 -7V-13M-5 -13H5" />
    case "lamp":
      return <Lamp {...at} brightness={glowing ? 0.8 : 0} />
    case "coil":
      return <Coil {...at} />
    case "motor":
      return <Meter {...at} letter="M" />
    case "buzzer":
      return <Meter {...at} letter="BZ" />
    case "battery":
      return <Battery {...at} />
    case "ac":
      return <Source {...at} kind="ac" />
    case "diode":
      return <Diode {...at} />
    case "schottky":
      return <Diode {...at} variant="schottky" />
    case "zener":
      return <Diode {...at} variant="zener" />
    case "photodiode":
      return <Diode {...at} variant="photo" />
    case "led":
      return <Led {...at} color={ledColor(p.part.value)} brightness={glowing ? 0.8 : 0} />
    case "npn":
    case "pnp":
      return <Bjt {...at} type={p.part.kind} flip={p.flip} />
    case "nmos":
    case "pmos":
      return <Mosfet {...at} type={p.part.kind === "nmos" ? "n" : "p"} flip={p.flip} />
    case "opamp":
      return <OpAmpBody p={p} />
    case "chip":
      return <ChipBody p={p} />
    default:
      return <GateBody p={p} />
  }
})

/** Its inputs 40 apart, on the grid the wires run on (the lessons' OpAmp has them 28 apart), and supply leads if given. */
function OpAmpBody({ p }: { p: PlacedPart }) {
  const y = (name: string) => (p.pins.find((q) => q.name === name)?.y ?? p.y) - p.y
  const [minus, plus] = [y("in-"), y("in+")]
  const has = (name: string) => p.pins.some((q) => q.name === name && q.net !== null)
  return (
    <g transform={`translate(${p.x} ${p.y})`}>
      <path d="M-24 -32V32L32 0Z" />
      <path d={`M-40 -20H-24M-40 20H-24M32 0H50${has("v+") ? "M0 -40V-18.3" : ""}${has("v-") ? "M0 40V18.3" : ""}`} />
      <path d={`M-19 ${minus}H-12M-19 ${plus}H-12M-15.5 ${plus - 3.5}V${plus + 3.5}`} strokeWidth={1.4} />
    </g>
  )
}

const GATES: Record<string, { body: string; end: number; bubble?: boolean }> = {
  and: { body: "M-16 -17H0A17 17 0 0 1 0 17H-16Z", end: 17 },
  nand: { body: "M-16 -17H0A17 17 0 0 1 0 17H-16Z", end: 17, bubble: true },
  or: { body: "M-19 -17C-5 -17 9 -10 17 0C9 10 -5 17 -19 17C-13 6 -13 -6 -19 -17Z", end: 17 },
  nor: { body: "M-19 -17C-5 -17 9 -10 17 0C9 10 -5 17 -19 17C-13 6 -13 -6 -19 -17Z", end: 17, bubble: true },
  xor: { body: "M-19 -17C-5 -17 9 -10 17 0C9 10 -5 17 -19 17C-13 6 -13 -6 -19 -17ZM-25 -17C-19 -6 -19 6 -25 17", end: 17 },
  not: { body: "M-14 -13V13L10 0Z", end: 10, bubble: true },
}

function GateBody({ p }: { p: PlacedPart }) {
  const g = GATES[p.part.kind] ?? GATES.not
  const lead = p.part.kind === "not" ? -14 : p.part.kind === "and" || p.part.kind === "nand" ? -16 : p.part.kind === "xor" ? -21 : -15
  return (
    <g transform={`translate(${p.x} ${p.y})`}>
      <path d={g.body} />
      {g.bubble && <circle cx={g.end + 4} r={4} />}
      <path d={`${p.pins.filter((q) => q.side === "left").map((q) => `M-40 ${q.y - p.y}H${lead}`).join("")}M${g.end + (g.bubble ? 8 : 0)} 0H40`} />
    </g>
  )
}

function ChipBody({ p }: { p: PlacedPart }) {
  const [w, h] = [p.w ?? 80, p.h ?? 60]
  return (
    <g>
      <rect x={p.x - w / 2} y={p.y - h / 2} width={w} height={h} rx={3} fill="var(--background)" />
      {p.pins.map((q, i) => {
        const v = q.side === "top" || q.side === "bottom"
        const ex = v ? q.x : q.side === "left" ? p.x - w / 2 : p.x + w / 2
        const ey = v ? (q.side === "top" ? p.y - h / 2 : p.y + h / 2) : q.y
        return (
          <g key={i}>
            <path d={`M${q.x} ${q.y}L${ex} ${ey}`} />
            <text x={q.side === "left" ? ex + 6 : q.side === "right" ? ex - 6 : ex} y={v ? (q.side === "top" ? ey + 14 : ey - 6) : ey + 4} textAnchor={v ? "middle" : q.side === "left" ? "start" : "end"} fontSize={12} stroke="none" fill="var(--muted-foreground)" className={cn("tabular")}>
              {q.name}
            </text>
          </g>
        )
      })}
    </g>
  )
}
