import * as React from "react"
import { FilmPlayer } from "../../FilmPlayer"
import { Draw, Scene, Svg, T, enter, glide, span, type FilmDef, type StageProps } from "../../kit"
import { angleOf, pulseOf, respond } from "@/widgets/motors/servo"
import { FG, GOOD, HEAT, LINE, MUTED, Outro, SPEED, VOLT, area, keys, makeRise } from "../shared"
import timing from "./timing.json"
import audio from "./audio.mp3"

/*
 * 舵机与闭环, ~58 s. Scenes:
 *   title: it goes to an angle, is pushed, comes back → motor, gears, potentiometer
 *   → the pulse and the angle → its own pulse beside it, the error shrinking as the shaft comes round
 *   → measure, compare, correct → the responses of widgets/motors/servo.ts: a load, a heavy arm, too eager → supplies and ground → "try it below".
 */
function Stage({ t, b, still }: StageProps) {
  const rise = makeRise(t, still)
  const sc = (a: number, z: number) => span(t, a - 0.3, z - 0.15, 0.3, 0.3)
  const held = keys(t, [
    [0.8, 20],
    [1.6, 125],
    [b.push, 125],
    [b.push + 0.5, 95],
    [b.push + 0.9, 95],
    [b.push + 1.2, 128],
    [b.push + 1.4, 125],
  ])
  const hand = span(t, b.push - 0.2, b.push + 0.9, 0.2, 0.2)
  return (
    <>
      <Scene o={span(t, 0.25, b.inside - 0.15, 0.4, 0.3)}>
        <T x={50} y={9} size={6.6} weight={600} o={enter(t, 0.3, 0.6)} dy={rise(0.3)}>
          舵机与闭环
        </T>
        <Svg>
          <Servo x={50} y={40} r={19} angle={held} o={enter(t, 0.6, 0.5)} />
          <g opacity={hand} stroke={HEAT} strokeWidth={0.8}>
            <path d="M72 18L64 21M66 19L64 21L66.6 22.2" />
          </g>
        </Svg>
      </Scene>
      <Scene o={sc(b.inside, b.pulse)}>
        <Inside t={t} b={b} still={still} />
      </Scene>
      <Scene o={sc(b.pulse, b.loop)}>
        <Pulse t={t} b={b} />
      </Scene>
      <Scene o={sc(b.loop, b.sag)}>
        <Loop t={t} b={b} still={still} />
      </Scene>
      <Scene o={sc(b.sag, b.power)}>
        <Troubles t={t} b={b} />
      </Scene>
      <Scene o={sc(b.power, b.outro)}>
        <Power t={t} b={b} />
      </Scene>
      <Outro t={t} from={b.outro} at={b.go} still={still}>
        加上负载，再让它更急一点
      </Outro>
    </>
  )
}

type Shot = Pick<StageProps, "t" | "b">

/** The servo from the front: its case under the shaft, the arm at `angle` (0° left, 180° right, over the top). */
function Servo({ x, y, r, angle, want, o = 1 }: { x: number; y: number; r: number; angle: number; want?: number; o?: number }) {
  if (o <= 0.001) return null
  const at = (deg: number, k: number) => `${x - k * Math.cos((deg * Math.PI) / 180)} ${y - k * Math.sin((deg * Math.PI) / 180)}`
  return (
    <g opacity={o}>
      <path d={`M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0`} stroke={LINE} strokeWidth={0.4} />
      {[0, 45, 90, 135, 180].map((d) => (
        <path key={d} d={`M${at(d, r)}L${at(d, r - 1.4)}`} stroke={MUTED} strokeWidth={0.4} />
      ))}
      <rect x={x - r * 0.5} y={y} width={r} height={r * 0.42} rx={0.9} fill="var(--background)" strokeWidth={0.45} />
      {want != null && <path d={`M${x} ${y}L${at(want, r)}`} stroke={VOLT} strokeWidth={0.5} strokeDasharray="1 1" />}
      <path d={`M${x} ${y}L${at(angle, r * 0.8)}`} stroke={SPEED} strokeWidth={r * 0.1} />
      <circle cx={x} cy={y} r={r * 0.09} fill="var(--background)" strokeWidth={0.45} />
    </g>
  )
}

/** A gear: a disc with teeth, turned by `angle` degrees. */
function Gear({ x, y, r, teeth, angle }: { x: number; y: number; r: number; teeth: number; angle: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle.toFixed(1)})`}>
      <circle r={r} fill="var(--background)" strokeWidth={0.4} />
      {Array.from({ length: teeth }, (_, i) => (
        <path key={i} d={`M0 ${-r}V${-r - 1}`} transform={`rotate(${(i * 360) / teeth})`} strokeWidth={0.9} strokeLinecap="butt" />
      ))}
      <circle r={r * 0.18} fill={FG} stroke="none" />
    </g>
  )
}

function Inside({ t, b, still }: StageProps) {
  const spin = still ? 0 : area(t, [[b.inside, 0], [b.inside + 0.6, 240], [b.pulse, 240]])
  const m = enter(t, b.motor - 0.1, 0.5)
  const g = enter(t, b.gear - 0.1, 0.5)
  const p = enter(t, b.pot - 0.1, 0.5)
  const shaft = 40 + (spin / 16) * 0.5
  return (
    <>
      <Svg>
        <g opacity={m}>
          <rect x={8} y={20} width={19} height={14} rx={2.4} strokeWidth={0.45} />
          <path d="M27 27H31" strokeWidth={1.2} />
          <g transform={`rotate(${spin.toFixed(1)} 17.5 27)`} stroke={SPEED} strokeWidth={0.6}>
            <path d="M17.5 22.5V31.5" />
          </g>
        </g>
        <g opacity={g}>
          <Gear x={37} y={27} r={3.4} teeth={10} angle={spin} />
          <Gear x={48.6} y={27} r={6.2} teeth={18} angle={(-spin * 10) / 18 + 10} />
        </g>
        <g opacity={p}>
          <path d="M55 27H66" strokeWidth={1.2} />
          <path d="M70 34.5A9.5 9.5 0 1 1 84 34.5" stroke={MUTED} strokeWidth={1.4} />
          <path d="M77 28V20.5" transform={`rotate(${Math.min(110, -100 + shaft)} 77 28)`} stroke={VOLT} strokeWidth={0.8} />
          <circle cx={77} cy={28} r={1} fill={FG} stroke="none" />
        </g>
      </Svg>
      <T x={17.5} y={41} size={3} weight={600} o={m}>
        直流电机
      </T>
      <T x={43.5} y={41} size={3} weight={600} o={g}>
        减速齿轮
      </T>
      <T x={77} y={41} size={3} weight={600} o={p}>
        电位器
      </T>
      <T x={77} y={46} size={2.6} color={MUTED} o={enter(t, b.pot + 0.5, 0.4)}>
        知道自己在哪
      </T>
    </>
  )
}

function Pulse({ t, b }: Shot) {
  const want = keys(t, [
    [b.mid - 0.2, 1.5],
    [b.wide - 0.1, 1.5],
    [b.wide + 0.7, 2.2],
  ])
  // it stays behind until its own pulse is on the stage, then runs over and slows down as it gets close
  const goal = angleOf(2.2)
  const start = 60
  const s = Math.max(0, t - b.far + 0.2)
  const span_ = Math.max(1, b.eq - b.far)
  const run = 1 - Math.exp((-s * 5) / span_)
  const before = keys(t, [
    [b.mid - 0.6, 40],
    [b.mid + 0.1, 90],
    [b.cmp - 0.2, 90],
    [b.cmp + 0.3, start],
  ])
  const angle = t < b.far - 0.2 ? before : t > b.eq ? goal : start + (goal - start) * run
  const mine = pulseOf(angle)
  const X = (ms: number) => 52 + ms * 15
  const own = enter(t, b.own - 0.1, 0.4)
  const diff = enter(t, b.diff - 0.1, 0.4)
  const on = enter(t, b.pulse, 0.5)
  const done = enter(t, b.eq, 0.3)
  const wave = (ms: number, y: number) => `M50 ${y}H52V${y - 8}H${X(ms)}V${y}H93`
  return (
    <>
      <Svg>
        <Servo x={26} y={36} r={17} angle={angle} want={angleOf(want)} o={on} />
        <path d={wave(want, 18)} stroke={VOLT} strokeWidth={0.7} opacity={on} />
        <path d={wave(mine, 33)} stroke={SPEED} strokeWidth={0.7} opacity={own} />
        <g opacity={diff * (1 - done)}>
          <rect x={X(Math.min(mine, want))} y={8} width={Math.max(0.01, X(want) - X(Math.min(mine, want)))} height={33} fill={HEAT} fillOpacity={0.18} stroke="none" />
          <path d={`M${X(mine)} 42.5H${X(want)}`} stroke={HEAT} strokeWidth={0.8} />
        </g>
      </Svg>
      <T x={X(want) + 1.5} y={13} size={3.2} anchor="start" weight={600} color={VOLT} o={on} className="tabular">
        {want.toFixed(1)} ms
      </T>
      <T x={52} y={6} size={2.6} anchor="start" color={MUTED} o={on}>
        收到的脉冲
      </T>
      <T x={52} y={22} size={2.6} anchor="start" color={MUTED} o={own}>
        自己发的脉冲
      </T>
      <T x={X((mine + want) / 2)} y={46.5} size={3} weight={600} color={HEAT} o={diff * (1 - done)}>
        误差
      </T>
      <T x={68} y={46.5} size={3.2} weight={600} color={GOOD} o={done}>
        一样长，停
      </T>
    </>
  )
}

function Loop({ t, b, still }: StageProps) {
  const [cx, cy, r] = [50, 27, 17]
  const nodes: [number, number, string][] = [
    [b.m, -90, "量"],
    [b.c, 30, "比"],
    [b.f, 150, "改"],
  ]
  const at = (deg: number, k = r) => [cx + k * Math.cos((deg * Math.PI) / 180), cy + k * Math.sin((deg * Math.PI) / 180)]
  const ring = (from: number, to: number) => {
    const [x0, y0] = at(from)
    const [x1, y1] = at(to)
    return `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}`
  }
  const going = enter(t, b.f + 0.6, 0.5)
  const dot = at(-90 + (still ? 40 : Math.max(0, t - b.f) * 170))
  return (
    <>
      <Svg>
        {nodes.map(([when, deg], i) => (
          <Draw key={i} d={ring(deg + 20, deg + 100)} p={enter(t, when + 0.3, 0.6)} stroke={MUTED} strokeWidth={0.5} />
        ))}
        <circle cx={dot[0]} cy={dot[1]} r={1.1} fill={VOLT} stroke="none" opacity={going} />
        {nodes.map(([when, deg], i) => {
          const [x, y] = at(deg)
          return <circle key={i} cx={x} cy={y} r={5.4} fill="var(--background)" strokeWidth={0.5} opacity={enter(t, when - 0.1, 0.4)} />
        })}
      </Svg>
      {nodes.map(([when, deg, word], i) => {
        const [x, y] = at(deg)
        return (
          <T key={i} x={x} y={y} size={4.4} weight={600} o={enter(t, when - 0.1, 0.4)}>
            {word}
          </T>
        )
      })}
      <T x={cx} y={cy + 1.5} size={4.4} weight={600} color={VOLT} o={enter(t, b.name - 0.1, 0.4)}>
        闭环
      </T>
      <T x={76} y={27} size={2.8} color={MUTED} anchor="start" o={enter(t, b.name, 0.5)}>
        每 20 ms 一次
      </T>
    </>
  )
}

const BASE = { from: 0, target: 90, seconds: 1 }
const SAG = respond({ ...BASE, full: 25, inertia: 1, load: 0.9 }).points
const OVER = respond({ ...BASE, full: 25, inertia: 8, load: 0 }).points
const SHAKE = respond({ ...BASE, full: 4, inertia: 4, load: 0 }).points

function Troubles({ t, b }: Shot) {
  const panel = (i: number, at: number, points: [number, number][], name: string, note: string, color: string) => {
    const x0 = 6 + i * 31.5
    const [w, h, y0] = [26, 28, 40]
    const X = (s: number) => x0 + s * w
    const Y = (a: number) => y0 - (a / 125) * h
    const o = enter(t, at, 0.4)
    const d = points.filter((_, k) => k % 6 === 0).map(([s, a], k) => `${k ? "L" : "M"}${X(s).toFixed(2)} ${Y(a).toFixed(2)}`).join("")
    return (
      <React.Fragment key={name}>
        <Svg>
          <g opacity={o}>
            <path d={`M${x0} ${y0 - h}V${y0}H${x0 + w}`} stroke={MUTED} strokeWidth={0.35} />
            <path d={`M${x0} ${Y(90)}H${x0 + w}`} stroke={VOLT} strokeWidth={0.4} strokeDasharray="0.9 0.9" />
            <Draw d={d} p={glide(t, at + 0.2, 0, 1, 1.5)} stroke={color} strokeWidth={0.7} />
          </g>
        </Svg>
        <T x={x0 + w / 2} y={46} size={3.2} weight={600} color={color} o={o}>
          {name}
        </T>
        <T x={x0 + w / 2} y={50.8} size={2.4} color={MUTED} o={enter(t, at + 0.6, 0.4)}>
          {note}
        </T>
      </React.Fragment>
    )
  }
  return (
    <>
      {panel(0, b.heavy - 0.1, SAG, "差一点", "有误差才有力气", SPEED)}
      <Svg>
        <g opacity={span(t, b.heavy - 0.1, b.over - 0.35, 0.4, 0.25)}>
          <Servo x={72} y={38} r={19} angle={90 + 0.6 * (keys(t, [[b.heavy, 90], [b.short + 0.3, SAG[SAG.length - 1][1]]]) - 90)} want={90} />
        </g>
      </Svg>
      {panel(1, b.over, OVER, "过冲", "臂上太沉", SPEED)}
      {panel(2, b.shake - 1.4, SHAKE, "抖动", "反应太急", HEAT)}
      <T x={5} y={6.5} size={2.6} anchor="start" color={VOLT} o={enter(t, b.sag, 0.4)}>
        虚线：目标
      </T>
    </>
  )
}

function Power({ t, b }: Shot) {
  const on = enter(t, b.power, 0.5)
  const sup = enter(t, b.sup - 0.1, 0.5)
  const gnd = enter(t, b.gnd - 0.1, 0.5)
  const box = (x: number, y: number, w: number, name: string, o: number, color?: string) => (
    <React.Fragment key={name}>
      <Svg>
        <rect x={x} y={y} width={w} height={10} rx={1.4} fill="var(--background)" stroke={color} strokeWidth={0.5} opacity={o} />
      </Svg>
      <T x={x + w / 2} y={y + 5} size={3} weight={600} o={o}>
        {name}
      </T>
    </React.Fragment>
  )
  return (
    <>
      <Svg>
        <path d="M36 24H64" stroke={SPEED} strokeWidth={0.6} opacity={on} />
        <g opacity={sup} stroke={VOLT} strokeWidth={0.6}>
          <path d="M74 12V19" />
          <path d="M26 12V19" strokeOpacity={0.5} />
        </g>
        <Draw d="M26 29V42H74V29" p={gnd} strokeWidth={0.9} stroke={GOOD} />
        <path d="M50 42V44.5M47 44.5H53M48.2 46H51.8M49.4 47.5H50.6" stroke={GOOD} strokeWidth={0.6} opacity={gnd} />
      </Svg>
      {box(16, 19, 20, "单片机", on)}
      {box(64, 19, 20, "舵机", on)}
      {box(64, 4, 20, "5–6 V 电源", sup, VOLT)}
      {box(16, 4, 20, "板子自己的", sup * 0.7)}
      <T x={50} y={21} size={2.6} color={MUTED} o={on}>
        信号
      </T>
      <T x={50} y={38.5} size={3} weight={600} color={GOOD} o={gnd}>
        地连在一起
      </T>
    </>
  )
}

export const film: FilmDef = { title: "舵机与闭环", audio, timing, poster: 18, Stage }

export default function ServoFilm() {
  return <FilmPlayer film={film} />
}
