import * as React from "react"
import { useLocale } from "jim-learn/kit"
import { INK, Line, STROKE } from "jim-learn/kit/art"
import { trace } from "@/lab/colors"
import type { Pt } from "@/lab/schematic"

/*
 * What this course's drawings are made of, beside the kit's parts (jim-learn/kit/art): the real circuit symbols of
 * lab/schematic.tsx, wires with current in them, and words in the page's language. How to draw one: docs/AUTHORING.md.
 */

/** Circuit symbols (Resistor, Battery, Diode… from @/lab/schematic) go inside: they take their line from here. */
export function Circuit({ children, x = 0, y = 0, scale = 1 }: { children: React.ReactNode; x?: number; y?: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill="none" stroke="currentColor" color={INK} opacity={0.88} strokeWidth={STROKE.join / scale} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </g>
  )
}

/** Current along a wire, as the lessons draw it: a row of dots, further apart where less flows. */
export function Flow({ points, gap = 12, color = trace.current }: { points: readonly Pt[]; gap?: number; color?: string }) {
  return <path d={`M${points.map((p) => p.join(" ")).join("L")}`} fill="none" stroke={color} strokeWidth={4.5} strokeLinecap="round" strokeDasharray={`0.01 ${gap}`} strokeDashoffset={-gap / 2} />
}

/** Words in the page's language: <Say zh="阻值" en="value" />. Symbols and numbers (V, kΩ, 3.3) need no pair. */
export function Say({ zh, en }: { zh: string; en: string }) {
  return useLocale() === "en" ? en : zh
}

/** A subscript at the end of a symbol: f<Sub>c</Sub>. */
export function Sub({ children }: { children: React.ReactNode }) {
  return (
    <tspan dy="0.28em" fontSize="0.72em">
      {children}
    </tspan>
  )
}

/** A digital signal, one character of `levels` ("0110") to a `unit` of time; `y` is its low level, `h` up from there its high. */
export function Signal({ x, y, unit, levels, h = 22, ...line }: { x: number; y: number; unit: number; levels: string; h?: number } & Omit<React.ComponentProps<typeof Line>, "d">) {
  const at = (level: string) => (level === "1" ? y - h : y)
  return <Line d={`M${x} ${at(levels[0])}${[...levels].map((level, i) => `V${at(level)}H${x + (i + 1) * unit}`).join("")}`} tone="ink" width={STROKE.join} {...line} />
}
