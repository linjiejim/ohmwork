import * as React from "react"
import { trace } from "@/lab/colors"
import { Scene, Svg, T, enter } from "../kit"
import { DownArrow, FG, LINE, MUTED, makeRise } from "../digital/shared"

/* What the motor chapter's films share: a brushed motor seen from its end, gauges, and the opening and closing shots. */

export { DownArrow, FG, LINE, MUTED, keys, makeLift, makeRise } from "../digital/shared"
export const VOLT = trace.voltage
export const AMP = trace.current
export const HEAT = trace.power
export const SPEED = trace.second
export const GOOD = trace.good

/** The area under a piecewise-linear curve from its first key to `t`: how far something has turned, given its speed. */
export function area(t: number, pts: [number, number][]) {
  let sum = 0
  for (let i = 1; i < pts.length; i++) {
    const [a, va] = pts[i - 1]
    const [z, vz] = pts[i]
    if (t <= a) return sum
    const s = Math.min(t, z)
    const v = va + ((vz - va) * (s - a)) / Math.max(1e-6, z - a)
    sum += ((va + v) / 2) * (s - a)
  }
  const [z, v] = pts[pts.length - 1]
  return t > z ? sum + v * (t - z) : sum
}

const polar = (r: number, deg: number) => [r * Math.sin((deg * Math.PI) / 180), -r * Math.cos((deg * Math.PI) / 180)] as const

/** An arc of radius r from `a` to `b` degrees, clockwise from the top. */
export function arc(r: number, a: number, b: number) {
  const [x0, y0] = polar(r, a)
  const [x1, y1] = polar(r, b)
  return `M${x0.toFixed(3)} ${y0.toFixed(3)}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${x1.toFixed(3)} ${y1.toFixed(3)}`
}

/** A brushed motor from its end: two magnets on the case, three wound poles turned by `angle` degrees. */
export function Brushed({ x, y, r, angle, o = 1, coil = AMP }: { x: number; y: number; r: number; angle: number; o?: number; coil?: string }) {
  if (o <= 0.001) return null
  const pole = `M${-r * 0.1} ${-r * 0.16}V${-r * 0.5}H${-r * 0.36}A${r * 0.66} ${r * 0.66} 0 0 1 ${r * 0.36} ${-r * 0.5}H${r * 0.1}V${-r * 0.16}`
  return (
    <g transform={`translate(${x} ${y})`} opacity={o}>
      <circle r={r} strokeWidth={0.45} />
      <path d={arc(r * 0.86, 210, 330)} stroke={trace.fourth} strokeWidth={r * 0.16} strokeLinecap="butt" />
      <path d={arc(r * 0.86, 30, 150)} stroke={trace.third} strokeWidth={r * 0.16} strokeLinecap="butt" />
      <g transform={`rotate(${angle.toFixed(2)})`}>
        {[0, 120, 240].map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <path d={pole} strokeWidth={0.35} />
            {[0.24, 0.31, 0.38].map((k) => (
              <path key={k} d={`M${-r * 0.13} ${-r * k}H${r * 0.13}`} stroke={coil} strokeWidth={r * 0.05} />
            ))}
          </g>
        ))}
        <circle r={r * 0.12} fill="var(--background)" strokeWidth={0.35} />
      </g>
    </g>
  )
}

/** A column that fills from the bottom: `v` from 0 to 1, its value on top and its name below. */
export function Gauge({ x, y = 44, w = 10, h = 26, v, color, name, value, o = 1 }: { x: number; y?: number; w?: number; h?: number; v: number; color: string; name: React.ReactNode; value: React.ReactNode; o?: number }) {
  if (o <= 0.001) return null
  const fill = Math.max(0.15, Math.min(1, v) * h)
  return (
    <>
      <Svg>
        <g opacity={o}>
          <rect x={x - w / 2} y={y - h} width={w} height={h} rx={0.8} fill={LINE} fillOpacity={0.35} stroke="none" />
          <rect x={x - w / 2} y={y - fill} width={w} height={fill} rx={0.8} fill={color} fillOpacity={0.85} stroke="none" />
        </g>
      </Svg>
      <T x={x} y={y - h - 3.4} size={3.6} weight={600} o={o} className="tabular">
        {value}
      </T>
      <T x={x} y={y + 3.6} size={2.6} color={MUTED} o={o}>
        {name}
      </T>
    </>
  )
}

/** The closing shot: "try it", what to try, and an arrow down to the lab under the film. */
export function Outro({ t, from, at, still, children }: { t: number; from: number; at: number; still: boolean; children: React.ReactNode }) {
  const rise = makeRise(t, still)
  return (
    <Scene o={enter(t, from - 0.3, 0.4)}>
      <T x={50} y={22} size={6} weight={600} color={FG} dy={rise(from)}>
        动手试试
      </T>
      <T x={50} y={31} size={2.8} color={MUTED} o={enter(t, at, 0.5)} dy={rise(at, 1)}>
        {children}
      </T>
      <Svg>
        <DownArrow t={t} at={at + 0.3} still={still} y={37} />
      </Svg>
    </Scene>
  )
}
