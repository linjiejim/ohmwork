import * as React from "react"
import { useFrame, prefersReducedMotion } from "jim-learn/kit/lab"
import { catVar } from "jim-learn/kit/lib"
import { trace } from "@/lab/colors"
import type { Circuit } from "./parse"
import type { Drawing, Sheet, Tag } from "./layout"
import { PartSymbol } from "./symbols"
import type { Pt } from "./route"

/*
 * The drawing itself: blocks, wires, symbols, names, and the dots of a flow. It holds no state; what is lit, picked
 * or changed comes from CircuitView. Everything a reader can point at carries data-part or data-net.
 */

export interface Lit {
  parts: ReadonlySet<string>
  nets: ReadonlySet<string>
}

export interface Marks {
  added: ReadonlySet<string>
  changed: ReadonlySet<string>
}

export interface CircuitSvgProps {
  circuit: Circuit
  sheet: Sheet
  /** What stays bright; the rest fades. Null: everything is bright. */
  lit: Lit | null
  /** The net under the pointer or picked: drawn in the voltage colour. */
  hot?: string | null
  /** The part under the pointer or picked: gets a ring. */
  ringed?: string | null
  flows?: Pt[][][]
  playing?: boolean
  marks?: Marks | null
  /** Parts and named nets can be reached with Tab. */
  interactive?: boolean
  partLabel?: (id: string) => string
  netLabel?: (net: string) => string
}

const fade = (on: boolean): React.CSSProperties => ({ opacity: on ? 1 : 0.22, transition: "opacity var(--duration-fast) var(--ease-out)" })

export const CircuitSvg = React.memo(function CircuitSvg({ circuit, sheet, lit, hot, ringed, flows, playing = true, marks, interactive, partLabel, netLabel }: CircuitSvgProps) {
  const many = sheet.blocks.length > 1
  return (
    <>
      {sheet.blocks.map((b, i) => (
        <g key={i} data-block={i}>
          {b.frame && (
            <>
              <rect x={b.frame[0]} y={b.frame[1]} width={b.frame[2]} height={b.frame[3]} rx={8} stroke="var(--border)" strokeWidth={1} />
              <text x={b.frame[0] + 14} y={b.frame[1] + 22} fontSize={14} fontWeight={600} stroke="none" fill="var(--muted-foreground)">
                {b.title}
              </text>
            </>
          )}
          <Block circuit={circuit} drawing={b.drawing} lit={lit} hot={hot} ringed={ringed} marks={marks} interactive={interactive} partLabel={partLabel} netLabel={netLabel} glowing={flows} many={many} />
        </g>
      ))}
      {flows && flows.length > 0 && <Dots flows={flows} playing={playing} />}
    </>
  )
})

function Block({ circuit, drawing: d, lit, hot, ringed, marks, interactive, partLabel, netLabel, glowing }: Omit<CircuitSvgProps, "sheet" | "flows" | "playing"> & { drawing: Drawing; glowing?: Pt[][][]; many: boolean }) {
  const netOn = (net: string) => (hot ? net === hot : !lit || lit.nets.has(net))
  const partOn = (id: string) => (hot ? circuit.nets.get(hot)?.pins.some((p) => p.part === id) === true : !lit || lit.parts.has(id))
  const colour = (net: string) => (net === hot ? trace.voltage : undefined)
  const byNet = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const w of d.wires) if (!w.lead) map.set(w.net, `${map.get(w.net) ?? ""}M${w.a[0]} ${w.a[1]}L${w.b[0]} ${w.b[1]}`)
    return [...map]
  }, [d])
  const wiredNets = React.useMemo(() => new Set(byNet.map(([net]) => net)), [byNet])
  const flowing = (id: string) => {
    const p = d.parts.find((q) => q.part.id === id)
    return !!p && !!glowing?.some((lines) => lines.some((line) => line.some((q, i) => i > 0 && p.pins.some((a) => a.x === line[i - 1][0] && a.y === line[i - 1][1]) && p.pins.some((b) => b.x === q[0] && b.y === q[1]))))
  }
  return (
    <>
      {byNet.map(([net, path]) => (
        <g key={net} data-net={net} style={fade(netOn(net))}>
          <path d={path} stroke="transparent" strokeWidth={14} pointerEvents="stroke" />
          <path d={path} stroke={colour(net)} strokeWidth={net === hot ? 2.75 : undefined} pointerEvents="none" />
        </g>
      ))}
      {d.wires.map(
        (w, i) =>
          w.lead && (
            <g key={i} data-net={w.net} style={fade(hot ? w.net === hot : !lit || nearLit(d, lit, w.net, w.a) || nearLit(d, lit, w.net, w.b))}>
              <path d={`M${w.a[0]} ${w.a[1]}L${w.b[0]} ${w.b[1]}`} stroke={colour(w.net)} strokeWidth={w.net === hot ? 2.75 : undefined} />
            </g>
          ),
      )}
      {d.dots.map((q, i) => (
        <circle key={i} cx={q.x} cy={q.y} r={3} stroke="none" fill={colour(q.net) ?? "currentColor"} style={fade(netOn(q.net))} pointerEvents="none" />
      ))}
      {d.rails.map((r, i) => (
        <g key={i} data-net={r.net} transform={`translate(${r.x} ${r.y})`} stroke={colour(r.net)} style={fade(hot ? r.net === hot : !lit || nearLit(d, lit, r.net, [r.x, r.y]) || (wiredNets.has(r.net) && lit.nets.has(r.net)))}>
          <rect x={-14} y={r.ground || r.down ? -2 : -30} width={28} height={r.ground ? 24 : 32} fill="transparent" stroke="none" />
          <path d={r.ground ? "M0 0V8M-10 8H10M-6 13H6M-2 18H2" : r.down ? "M0 0V10M-8 10H8" : "M0 0V-10M-8 -10H8"} />
          {(!r.ground || r.net !== "GND") && (
            <text y={r.ground ? 32 : r.down ? 25 : -16} textAnchor="middle" fontSize={13} stroke="none" fill={colour(r.net) ?? "var(--foreground)"} className="tabular">
              {r.net}
            </text>
          )}
        </g>
      ))}
      {d.open.map(([x, y], i) => (
        <path key={i} d={`M${x - 4} ${y - 4}l8 8m0 -8l-8 8`} strokeWidth={1.4} pointerEvents="none" style={fade(!lit && !hot)} />
      ))}
      {d.parts.map((p) => {
        const id = p.part.id
        const on = partOn(id)
        const mark = marks?.added.has(id) ? trace.good : marks?.changed.has(id) ? catVar("amber") : null
        const [x, y, w, h] = p.box
        return (
          <g key={id} data-part={id} data-lit={(lit && lit.parts.has(id)) || undefined} style={fade(on)} {...(interactive ? { role: "button", tabIndex: 0, "aria-label": partLabel?.(id), className: "cursor-pointer outline-none [&:focus-visible>rect]:stroke-ring" } : {})}>
            <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} rx={8} fill={mark ?? "transparent"} fillOpacity={mark ? 0.14 : undefined} stroke={ringed === id ? "var(--ring)" : (mark ?? "transparent")} strokeWidth={1.5} />
            <PartSymbol placed={p} glowing={flowing(id)} />
          </g>
        )
      })}
      {d.tags.map((t, i) => (
        <g key={i} data-net={t.net} stroke={colour(t.net)} style={fade(netOn(t.net))} {...(interactive ? { role: "button", tabIndex: 0, "aria-label": netLabel?.(t.net), className: "cursor-pointer outline-none [&:focus-visible>rect]:stroke-ring" } : {})}>
          <rect x={t.box[0] - 2} y={t.box[1]} width={t.box[2] + 4} height={t.box[3]} rx={6} fill="transparent" stroke="transparent" strokeWidth={1.5} />
          <TagShape tag={t} color={colour(t.net)} />
        </g>
      ))}
      {d.labels.map((l, i) => (
        <g key={i} {...(l.part ? { "data-part": l.part } : { "data-net": l.net })} stroke="none" style={fade(l.part ? partOn(l.part) : netOn(l.net!))} className={interactive ? "cursor-pointer" : undefined}>
          {l.lines.map((line, k) => (
            <text key={k} x={line.x} y={line.y} textAnchor={l.anchor} fontSize={l.net ? 12 : 13} fill={(l.net && colour(l.net)) || (line.quiet ? "var(--muted-foreground)" : "var(--foreground)")} className="tabular">
              {line.text}
            </text>
          ))}
        </g>
      ))}
    </>
  )
}

/** A supply or ground symbol belongs to the part it stands on, and is lit with it. */
function nearLit(d: Drawing, lit: Lit, net: string, [x, y]: Pt) {
  return d.parts.some((p) => lit.parts.has(p.part.id) && p.pins.some((q) => q.net === net && Math.abs(q.x - x) + Math.abs(q.y - y) <= 12))
}

function TagShape({ tag: t, color }: { tag: Tag; color?: string }) {
  const [dx, dy] = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] }[t.side]
  const anchor = t.side === "right" ? "start" : t.side === "left" ? "end" : "middle"
  const gap = t.flag ? 12 : 9
  const text = (
    <text x={t.x + dx * gap} y={t.y + (dy < 0 ? -10 : dy > 0 ? 20 : 4.5)} textAnchor={anchor} fontSize={13} stroke="none" fill={color ?? "var(--foreground)"} className="tabular">
      {t.net}
    </text>
  )
  if (!t.flag)
    return (
      <>
        <circle cx={t.x} cy={t.y} r={3.5} fill="var(--background)" />
        {text}
      </>
    )
  // a flag: a pointed frame, its tip on the wire
  const [x, y, w, h] = t.box
  const outline =
    t.side === "right"
      ? `M${t.x} ${t.y}L${t.x + 7} ${y}H${x + w}V${y + h}H${t.x + 7}Z`
      : t.side === "left"
        ? `M${t.x} ${t.y}L${t.x - 7} ${y}H${x}V${y + h}H${t.x - 7}Z`
        : t.side === "top"
          ? `M${t.x} ${t.y}L${t.x - 6} ${t.y - 6}H${x}V${y}H${x + w}V${t.y - 6}H${t.x + 6}Z`
          : `M${t.x} ${t.y}L${t.x - 6} ${t.y + 6}H${x}V${y + h}H${x + w}V${t.y + 6}H${t.x + 6}Z`
  return (
    <>
      <path d={outline} strokeWidth={1.25} />
      {text}
    </>
  )
}

/** Dots running along the flows. With reduced motion they stand still, and an arrowhead says which way. */
function Dots({ flows, playing }: { flows: Pt[][][]; playing: boolean }) {
  const refs = React.useRef<(SVGPathElement | null)[]>([])
  const phase = React.useRef(0)
  const still = React.useMemo(prefersReducedMotion, [])
  // a line that goes on after a break keeps the beat
  const lines = React.useMemo(
    () =>
      flows.flatMap((parts) => {
        let run = 0
        return parts.map((points) => {
          const start = run
          for (let i = 1; i < points.length; i++) run += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
          return { d: points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(""), start, points }
        })
      }),
    [flows],
  )
  const paint = React.useCallback(() => lines.forEach((l, i) => refs.current[i]?.setAttribute("stroke-dashoffset", (l.start - phase.current).toFixed(2))), [lines])
  React.useLayoutEffect(paint, [paint])
  useFrame((dt) => {
    phase.current = (phase.current + dt * 46) % 16
    paint()
  }, playing && !still)
  return (
    <g pointerEvents="none" data-flow>
      {lines.map((l, i) => (
        <React.Fragment key={i}>
          <path d={l.d} stroke={trace.current} strokeWidth={2} opacity={0.35} />
          <path ref={(el) => void (refs.current[i] = el)} d={l.d} stroke={trace.current} strokeWidth={5} strokeDasharray="0.01 16" />
          {(still || !playing) && <Head points={l.points} />}
        </React.Fragment>
      ))}
    </g>
  )
}

function Head({ points }: { points: Pt[] }) {
  // on the longest straight stretch
  let k = 1
  const span = (i: number) => Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
  for (let i = 2; i < points.length; i++) if (span(i) > span(k)) k = i
  const [a, b] = [points[k - 1], points[k]]
  const turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI
  return <path transform={`translate(${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}) rotate(${turn})`} d="M-5 -6L6 0L-5 6Z" fill={trace.current} stroke="none" />
}
