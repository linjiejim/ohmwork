import * as React from "react"
import { FilmPlayer } from "../../FilmPlayer"
import { Draw, Scene, Svg, T, V, enter, glide, span, type FilmDef, type StageProps } from "../../kit"
import { change } from "@/widgets/motors/bridge"
import { AMP, Dots, FG, GOOD, HEAT, LINE, MUTED, Outro, SPEED, VOLT, area, keys, makeRise } from "../shared"
import timing from "./timing.json"
import audio from "./audio.mp3"

/*
 * H 桥, ~62 s. One bridge stays on the stage from the second line to the sixth; only its switches change:
 *   title, two wires swapped → four switches close in → forward, reverse → brake, coast (with the speed curves of
 *   widgets/motors/bridge.ts beside it) → shoot-through → dead time as two bars → what to read in a datasheet, I²R → "try it below".
 */
function Stage({ t, b, still }: StageProps) {
  const rise = makeRise(t, still)
  const sc = (a: number, z: number) => span(t, a - 0.3, z - 0.15, 0.3, 0.3)
  return (
    <>
      <Scene o={span(t, 0.25, b.four - 0.15, 0.4, 0.3)}>
        <T x={50} y={9} size={6.6} weight={600} o={enter(t, 0.3, 0.6)} dy={rise(0.3)}>
          H 桥
        </T>
        <Swap t={t} b={b} still={still} />
      </Scene>
      <Scene o={sc(b.four, b.dead)}>
        <Bridge t={t} b={b} still={still} />
      </Scene>
      <Scene o={sc(b.dead, b.chip)}>
        <Dead t={t} b={b} />
      </Scene>
      <Scene o={sc(b.chip, b.outro)}>
        <Chip t={t} b={b} />
      </Scene>
      <Outro t={t} from={b.outro} at={b.cmp} still={still}>
        先比刹车和滑行，再试反转
      </Outro>
    </>
  )
}

/** A motor as a disc with a mark on its rim, so its turning shows. */
function Motor({ x, y, r, angle }: { x: number; y: number; r: number; angle: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="var(--background)" strokeWidth={0.45} />
      <g transform={`rotate(${angle.toFixed(1)} ${x} ${y})`} stroke={SPEED} strokeWidth={0.6}>
        <path d={`M${x} ${y - r * 0.35}V${y - r * 0.8}M${x} ${y + r * 0.35}V${y + r * 0.8}`} />
      </g>
    </g>
  )
}

function Swap({ t, b, still }: StageProps) {
  const p = glide(t, b.swap - 0.1, 0, 1, 0.7)
  const angle = still ? 0 : area(t, [[0.8, 200], [b.swap, 200], [b.swap + 0.5, -200]])
  // two straight wires cross over: the lower ends trade places
  const [l, r] = [40 + 20 * p, 60 - 20 * p]
  const wires = enter(t, 0.7, 0.5)
  return (
    <>
      <Svg>
        <g opacity={wires}>
          <path d={`M43 27C43 34 ${l} 34 ${l} 42`} stroke={VOLT} strokeWidth={0.7} />
          <path d={`M57 27C57 34 ${r} 34 ${r} 42`} strokeWidth={0.7} stroke={FG} />
          <Motor x={50} y={25} r={8.5} angle={angle} />
        </g>
      </Svg>
      <T x={l} y={46} size={4} weight={600} color={VOLT} o={wires}>
        +
      </T>
      <T x={r} y={46} size={4} weight={600} o={wires}>
        −
      </T>
      <T x={76} y={25} size={3.2} color={MUTED} o={enter(t, b.dir, 0.5)}>
        {p > 0.5 ? "反转" : "正转"}
      </T>
    </>
  )
}

type Shot = Pick<StageProps, "t" | "b">

const [TOP, BOT, L, R, MID] = [7, 49, 20, 50, 28]

/** One switch of the bridge, vertical at (x, y): closed when `on` is 1, its blade swung out when 0. */
function Gate({ x, y, on, name, hot = 0, side }: { x: number; y: number; on: number; name: string; hot?: number; side: 1 | -1 }) {
  const c = hot > 0.5 ? HEAT : on > 0.5 ? VOLT : MUTED
  return (
    <>
      <Svg>
        <g stroke={c} strokeWidth={0.45 + 0.35 * on}>
          <circle cx={x} cy={y - 4} r={0.7} fill={c} stroke="none" />
          <circle cx={x} cy={y + 4} r={0.7} fill={c} stroke="none" />
          <path d={`M${x} ${y + 4}V${y - 4}`} transform={`rotate(${28 * (1 - on) * side} ${x} ${y + 4})`} />
        </g>
      </Svg>
      <T x={x - 5 * side} y={y} size={2.8} weight={600} color={on > 0.5 ? c : MUTED}>
        {name}
      </T>
    </>
  )
}

const BRAKE = change("brake", 0.1, 1, 400).speed
const COAST = change("coast", 0.1, 1, 400).speed

function Bridge({ t, b, still }: StageProps) {
  const s = (at: number, from: number, to: number) => glide(t, at, from, to, 0.25)
  // [time, closed] for each switch; a change opens the old pair before it closes the new one
  const forward = s(b.a, 0, 1) - s(b.other - 0.2, 0, 1)
  const reverse = s(b.other + 0.15, 0, 1) - s(b.brake - 0.1, 0, 1)
  const brake = s(b.lo, 0, 1) - s(b.off - 0.1, 0, 1)
  const short = s(b.same + 0.2, 0, 1)
  const q1 = Math.max(forward, short)
  const q4 = Math.max(forward, brake)
  const q3 = reverse
  const q2 = Math.max(reverse, brake, short)

  const angle = still
    ? 30
    : area(t, [
        [b.flow - 0.3, 0],
        [b.flow + 0.5, 360],
        [b.other, 360],
        [b.rev + 0.3, -360],
        [b.lo + 0.3, -360],
        [b.lo + 0.9, 0],
        [b.coast - 0.3, 0],
        [b.coast + 0.1, 360],
        [b.off, 360],
        [b.short, 90],
        [b.short + 0.2, 0],
      ])
  const go = still ? 0 : t * 12
  const on = enter(t, b.four, 0.5)
  const legs = enter(t, b.around - 0.1, 0.7)
  const zap = enter(t, b.zap - 0.6, 0.3)
  const curves = span(t, b.gen - 0.5, b.short - 0.2, 0.4, 0.3)
  const X = (sec: number) => 64 + sec * 28
  const Y = (n: number) => 42 - (n / 8000) * 26
  const path = (pts: [number, number][]) => pts.map(([a, n], i) => `${i ? "L" : "M"}${X(a).toFixed(2)} ${Y(n).toFixed(2)}`).join("")
  const word = (o: number, text: string, color?: string) => (
    <T x={35} y={41} size={3.4} weight={600} color={color} o={o}>
      {text}
    </T>
  )
  return (
    <>
      <Svg>
        <g opacity={legs} strokeWidth={0.4}>
          <path d={`M${L} ${TOP}H${R}M${L} ${BOT}H${R}M35 ${TOP}V4M35 ${BOT}V51M32.6 51H37.4M33.6 52.4H36.4`} />
          <path d={`M${L} ${TOP}V13M${L} 21V35M${L} 43V${BOT}M${R} ${TOP}V13M${R} 21V35M${R} 43V${BOT}`} />
        </g>
        <path d={`M${L} ${MID}H${R}`} strokeWidth={0.4} opacity={on} />
        <g opacity={on}>
          <Motor x={35} y={MID} r={6} angle={angle} />
        </g>
        <Dots points={[[L, TOP], [L, MID], [29, MID]]} phase={go} o={forward * enter(t, b.flow - 0.3, 0.3)} />
        <Dots points={[[41, MID], [R, MID], [R, BOT], [35, BOT]]} phase={go} o={forward * enter(t, b.flow - 0.3, 0.3)} />
        <Dots points={[[R, TOP], [R, MID], [41, MID]]} phase={go} o={reverse} />
        <Dots points={[[29, MID], [L, MID], [L, BOT], [35, BOT]]} phase={go} o={reverse} />
        <Dots points={[[29, MID], [L, MID], [L, BOT], [R, BOT], [R, MID], [41, MID]]} phase={-go * 0.7} o={brake * enter(t, b.gen - 0.4, 0.3)} />
        <Dots points={[[35, TOP], [L, TOP], [L, BOT], [35, BOT]]} phase={go * 3} gap={2} r={0.8} color={HEAT} o={zap} />
      </Svg>
      <T x={41} y={4} size={2.6} anchor="start" color={VOLT} o={legs} className="tabular">
        12 V
      </T>
      <Scene o={legs}>
        <Gate x={L} y={17} on={q1} name="Q1" hot={zap} side={1} />
        <Gate x={L} y={39} on={q2} name="Q2" hot={zap} side={1} />
        <Gate x={R} y={17} on={q3} name="Q3" side={-1} />
        <Gate x={R} y={39} on={q4} name="Q4" side={-1} />
      </Scene>
      <T x={80} y={24} size={11} weight={600} o={span(t, b.name, b.a - 0.2, 0.4, 0.3)}>
        H
      </T>
      {word(forward * enter(t, b.flow, 0.4), "正转")}
      {word(reverse * enter(t, b.rev - 0.2, 0.4), "反转")}
      {word(brake, "刹车", GOOD)}
      {word(span(t, b.off, b.short - 0.2, 0.3, 0.3), "滑行")}
      {word(zap, "直通", HEAT)}

      <Svg>
        <g opacity={curves}>
          <path d="M64 12V42H93" stroke={MUTED} strokeWidth={0.35} />
          <Draw d={path(BRAKE)} p={glide(t, b.gen - 0.2, 0, 1, 1.4)} stroke={GOOD} strokeWidth={0.7} />
          <Draw d={path(COAST)} p={glide(t, b.off + 0.2, 0, 1, 1.8)} stroke={SPEED} strokeWidth={0.7} />
        </g>
      </Svg>
      <T x={63} y={9} size={2.6} anchor="start" color={MUTED} o={curves}>
        转速
      </T>
      <T x={93} y={45.5} size={2.6} anchor="end" color={MUTED} o={curves}>
        时间
      </T>
      <T x={77} y={36} size={2.8} anchor="start" weight={600} color={GOOD} o={curves * enter(t, b.gen + 0.9, 0.4)}>
        刹车
      </T>
      <T x={82} y={16} size={2.8} anchor="start" weight={600} color={SPEED} o={curves * enter(t, b.slow, 0.4)}>
        滑行
      </T>

      <T x={78} y={22} size={3.4} weight={600} color={HEAT} o={zap} dy={0}>
        电流绕过电机
      </T>
      <T x={78} y={29} size={2.8} color={MUTED} o={enter(t, b.zap + 0.3, 0.4)}>
        只剩两只管子的几十毫欧
      </T>
    </>
  )
}

// ── dead time ───────────────────────────────────────────────────────────────

function Dead({ t, b }: Shot) {
  // the lower transistor's turn-on slides from too early to after the upper one has let go
  const start = keys(t, [
    [b.first - 0.2, 40],
    [b.first + 0.7, 48],
    [b.gap, 48],
    [b.gap + 0.8, 58],
  ])
  const end = 48
  const on = enter(t, b.dead, 0.5)
  const overlap = Math.max(0, end - start)
  const gap = enter(t, b.gap + 0.7, 0.4)
  const bar = (x0: number, x1: number, y: number, color: string) => <rect x={x0} y={y} width={Math.max(0, x1 - x0)} height={9} rx={0.8} fill={color} fillOpacity={0.85} stroke="none" opacity={on} />
  return (
    <>
      <Svg>
        {bar(22, end, 13, VOLT)}
        {bar(start, 90, 29, SPEED)}
        <rect x={start} y={10} width={overlap} height={31} fill={HEAT} fillOpacity={0.3} stroke="none" opacity={on} />
        <g opacity={gap}>
          <rect x={end} y={10} width={10} height={31} fill={GOOD} fillOpacity={0.22} stroke="none" />
          <path d={`M${end} 43.5H58M${end + 1.2} 42.3L${end} 43.5L${end + 1.2} 44.7M56.8 42.3L58 43.5L56.8 44.7`} stroke={GOOD} strokeWidth={0.4} />
        </g>
        <path d="M22 47H92" stroke={LINE} strokeWidth={0.3} opacity={on} />
      </Svg>
      <T x={19} y={17.5} size={3} anchor="end" weight={600} o={on}>
        上管
      </T>
      <T x={19} y={33.5} size={3} anchor="end" weight={600} o={on}>
        下管
      </T>
      <T x={44} y={6.5} size={2.8} weight={600} color={HEAT} o={on * (overlap > 1 ? 1 : 0)}>
        一起导通
      </T>
      <T x={53} y={6.5} size={3.4} weight={600} color={GOOD} o={enter(t, b.word, 0.4)}>
        死区
      </T>
      <T x={92} y={50} size={2.6} anchor="end" color={MUTED} o={on}>
        时间
      </T>
    </>
  )
}

// ── the datasheet, and the heat ─────────────────────────────────────────────

function Chip({ t, b }: Shot) {
  const on = enter(t, b.made - 0.2, 0.5)
  const rows: [number, string, string][] = [
    [b.v, "供电电压", "6.5–45 V"],
    [b.i, "长期电流", "2 A"],
    [b.r, "导通电阻", "0.565 Ω"],
  ]
  const sum = enter(t, b.sq - 0.3, 0.5)
  return (
    <>
      <Svg>
        <g opacity={on}>
          <rect x={12} y={12} width={20} height={20} rx={1.4} strokeWidth={0.45} />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M9 ${15.4 + i * 4.4}h3M32 ${15.4 + i * 4.4}h3`} strokeWidth={0.45} />
          ))}
          <circle cx={15} cy={15} r={0.7} fill={FG} stroke="none" />
        </g>
        {rows.map(([at], i) => (
          <path key={i} d={`M44 ${17.4 + i * 9}H90`} stroke={LINE} strokeWidth={0.3} opacity={enter(t, at, 0.4)} />
        ))}
      </Svg>
      <T x={22} y={22} size={2.8} weight={600} o={on}>
        DRV8871
      </T>
      {rows.map(([at, name, value], i) => (
        <React.Fragment key={name}>
          <T x={44} y={13.5 + i * 9} size={3} anchor="start" color={MUTED} o={enter(t, at, 0.4)}>
            {name}
          </T>
          <T x={90} y={13.5 + i * 9} size={3.8} anchor="end" weight={600} o={enter(t, at, 0.4)} className="tabular">
            {value}
          </T>
        </React.Fragment>
      ))}
      <T x={50} y={45} size={4.4} o={sum} className="tabular">
        <V c={HEAT}>P</V> = <V c={AMP}>I</V>
        <sup style={{ fontSize: "0.6em" }}>2</sup>
        <V>R</V> = 1.5<sup style={{ fontSize: "0.6em" }}>2</sup> × 0.565 = <span style={{ color: HEAT, fontWeight: 600, opacity: enter(t, b.hot, 0.4) }}>1.27 W</span>
      </T>
    </>
  )
}

export const film: FilmDef = { title: "H 桥与驱动芯片", audio, timing, poster: 14.2, Stage }

export default function HBridgeFilm() {
  return <FilmPlayer film={film} />
}
