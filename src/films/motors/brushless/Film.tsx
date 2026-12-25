import * as React from "react"
import { trace } from "@/lab/colors"
import { FilmPlayer } from "../../FilmPlayer"
import { Draw, Scene, Svg, T, enter, glide, span, type FilmDef, type StageProps } from "../../kit"
import { STEPS, averageTorque, halls, sector, torque, trapezoid } from "@/widgets/motors/brushless"
import { AMP, Brushed, FG, GOOD, HEAT, LINE, MUTED, Outro, SPEED, VOLT, area, keys, makeRise } from "../shared"
import timing from "./timing.json"
import audio from "./audio.mp3"

const PHASE = [AMP, GOOD, trace.fourth]
const NAMES = ["A", "B", "C"]

/*
 * 无刷电机与电调, ~58 s. Everything that switches comes from widgets/motors/brushless.ts. Scenes:
 *   title: three wires, a battery, nothing → brushed turned inside out → six transistors → two phases on, one floating,
 *   the field steps round and the magnet follows → the torque caves in when the timing is off
 *   → Hall sensors, or the floating phase → the ESC and its rate → KV → "try it below".
 */
function Stage({ t, b, still }: StageProps) {
  const rise = makeRise(t, still)
  const sc = (a: number, z: number) => span(t, a - 0.3, z - 0.15, 0.3, 0.3)
  return (
    <>
      <Scene o={span(t, 0.25, b.flip - 0.15, 0.4, 0.3)}>
        <T x={50} y={9} size={6.6} weight={600} o={enter(t, 0.3, 0.6)} dy={rise(0.3)}>
          无刷电机与电调
        </T>
        <Svg>
          <Motor x={30} y={35} r={13} rotor={20} o={enter(t, 0.6, 0.5)} />
          <g opacity={enter(t, b.three - 0.1, 0.5)} strokeWidth={0.7}>
            <path d="M43 31H60" stroke={PHASE[0]} />
            <path d="M43.5 35H60" stroke={PHASE[1]} />
            <path d="M43 39H60" stroke={PHASE[2]} />
          </g>
          <g opacity={enter(t, b.three + 0.5, 0.5)}>
            <rect x={60} y={27} width={17} height={16} rx={1.4} fill="var(--background)" strokeWidth={0.45} />
            <path d="M65 35H72M68.5 31.5V38.5" stroke={VOLT} strokeWidth={0.6} />
          </g>
        </Svg>
        <T x={68.5} y={23.5} size={2.8} color={MUTED} o={enter(t, b.three + 0.5, 0.5)}>
          电池
        </T>
        <T x={68.5} y={49} size={3.4} weight={600} color={HEAT} o={enter(t, b.no, 0.4)}>
          不转
        </T>
      </Scene>
      <Scene o={sc(b.flip, b.who)}>
        <Flip t={t} b={b} still={still} />
      </Scene>
      <Scene o={sc(b.who, b.when)}>
        <SixSteps t={t} b={b} still={still} />
      </Scene>
      <Scene o={sc(b.when, b.where)}>
        <Timing_ t={t} b={b} />
      </Scene>
      <Scene o={sc(b.where, b.esc)}>
        <Where t={t} b={b} still={still} />
      </Scene>
      <Scene o={sc(b.esc, b.kv)}>
        <Esc t={t} b={b} />
      </Scene>
      <Scene o={sc(b.kv, b.outro)}>
        <Kv t={t} b={b} still={still} />
      </Scene>
      <Outro t={t} from={b.outro} at={b.go} still={still}>
        转动转子，看哪两相在通电
      </Outro>
    </>
  )
}

type Shot = Pick<StageProps, "t" | "b">
const rad = Math.PI / 180

/** Coils outside at 0°, 120°, 240°, a magnet inside at `rotor` degrees (clockwise from the top). `legs` lights the driven phases. */
function Motor({ x, y, r, rotor, legs, field, codes, o = 1 }: { x: number; y: number; r: number; rotor: number; legs?: readonly number[]; field?: number; codes?: readonly number[]; o?: number }) {
  if (o <= 0.001) return null
  return (
    <g transform={`translate(${x} ${y})`} opacity={o}>
      <circle r={r} strokeWidth={0.45} />
      {[0, 1, 2].map((i) => {
        const on = legs?.[i] ?? 0
        return (
          <g key={i} transform={`rotate(${i * 120})`}>
            <rect x={-r * 0.22} y={-r * 0.96} width={r * 0.44} height={r * 0.3} rx={0.5} fill={on ? PHASE[i] : "var(--background)"} fillOpacity={on ? 0.9 : 1} stroke={legs ? (on ? PHASE[i] : MUTED) : FG} strokeWidth={0.4} strokeDasharray={legs && !on ? "0.8 0.8" : undefined} />
          </g>
        )
      })}
      {codes?.map((on, i) => (
        <circle key={i} cx={r * 0.8 * Math.sin((60 + i * 120) * rad)} cy={-r * 0.8 * Math.cos((60 + i * 120) * rad)} r={r * 0.1} fill={on ? VOLT : "var(--background)"} stroke={VOLT} strokeWidth={0.4} />
      ))}
      <g transform={`rotate(${rotor.toFixed(1)})`}>
        <rect x={-r * 0.14} y={-r * 0.52} width={r * 0.28} height={r * 0.52} rx={0.5} fill={SPEED} fillOpacity={0.85} stroke={SPEED} strokeWidth={0.35} />
        <rect x={-r * 0.14} y={0} width={r * 0.28} height={r * 0.52} rx={0.5} fill="var(--background)" stroke={SPEED} strokeWidth={0.35} />
      </g>
      {field != null && (
        <g transform={`rotate(${field.toFixed(1)})`} stroke={VOLT} strokeWidth={0.7}>
          <path d={`M0 0V${-r * 0.6}M-1.2 ${-r * 0.6 + 1.6}L0 ${-r * 0.6}L1.2 ${-r * 0.6 + 1.6}`} />
        </g>
      )}
      <circle r={r * 0.06} fill={FG} stroke="none" />
    </g>
  )
}

function Flip({ t, b, still }: StageProps) {
  const old = enter(t, b.flip, 0.5)
  const mag = enter(t, b.mag - 0.1, 0.5)
  const coil = enter(t, b.coil - 0.1, 0.5)
  const spin = still ? 20 : (t - b.flip) * 90
  return (
    <>
      <Svg>
        <Brushed x={26} y={26} r={14} angle={spin} o={old * 0.75} />
        <path d="M45 26H54M52 24L54 26L52 28" stroke={MUTED} strokeWidth={0.5} opacity={mag} />
        <g opacity={mag}>
          <circle cx={74} cy={26} r={14} stroke={LINE} strokeWidth={0.45} />
        </g>
        <Motor x={74} y={26} r={14} rotor={spin} legs={[coil, coil, coil].map((v) => (v > 0.5 ? 1 : 0))} o={mag} />
      </Svg>
      <T x={26} y={46} size={3} color={MUTED} o={old}>
        有刷：线圈在转
      </T>
      <T x={74} y={46} size={3} weight={600} o={mag}>
        无刷：磁铁在转
      </T>
      <T x={74} y={51} size={2.8} color={GOOD} o={enter(t, b.nob, 0.4)}>
        没有电刷
      </T>
    </>
  )
}

function SixSteps({ t, b, still }: StageProps) {
  // the rotor waits at 60° until the patterns start to run, then the field drags it round
  const deg = still
    ? 60
    : 60 +
      area(t, [
        [b.turn - 0.3, 0],
        [b.turn + 0.5, 110],
        [b.when, 110],
      ])
  const k = sector(deg)
  const lit = enter(t, b.two - 0.1, 0.3)
  const legs = lit > 0.5 ? STEPS[k] : [0, 0, 0]
  const on = enter(t, b.who, 0.5)
  const fets = enter(t, b.six - 0.2, 0.5)
  const X = [18, 32, 46]
  return (
    <>
      <Svg>
        <g opacity={fets}>
          <path d="M12 7H52M12 45H52" strokeWidth={0.5} />
          {X.map((x, i) => {
            const up = legs[i] === 1
            const down = legs[i] === -1
            return (
              <g key={x}>
                <path d={`M${x} 7V12M${x} 20V32M${x} 40V45M${x} 26H${x + 6}`} strokeWidth={0.4} stroke={up || down ? PHASE[i] : MUTED} />
                <rect x={x - 3} y={12} width={6} height={8} rx={0.8} fill={up ? PHASE[i] : "var(--background)"} stroke={up ? PHASE[i] : MUTED} strokeWidth={0.45} />
                <rect x={x - 3} y={32} width={6} height={8} rx={0.8} fill={down ? PHASE[i] : "var(--background)"} stroke={down ? PHASE[i] : MUTED} strokeWidth={0.45} />
              </g>
            )
          })}
        </g>
        <Motor x={78} y={26} r={16} rotor={deg} legs={lit > 0.5 ? STEPS[k] : undefined} field={lit > 0.5 ? 150 + 60 * k : undefined} o={on} />
      </Svg>
      <T x={32} y={26} size={12} weight={600} color={MUTED} o={span(t, b.q - 0.1, b.six - 0.3, 0.3, 0.2)}>
        ?
      </T>
      <T x={10} y={7} size={3} anchor="end" weight={600} color={VOLT} o={fets}>
        +
      </T>
      <T x={10} y={45} size={3} anchor="end" weight={600} o={fets}>
        −
      </T>
      {X.map((x, i) => (
        <T key={x} x={x + 8.4} y={26} size={3} weight={600} color={PHASE[i]} o={fets}>
          {NAMES[i]}
        </T>
      ))}
      <T x={32} y={50.5} size={2.8} color={MUTED} o={enter(t, b.float - 0.1, 0.4)}>
        两只导通，一相悬空
      </T>
      <T x={78} y={48} size={2.8} color={MUTED} o={enter(t, b.chase - 0.2, 0.4)}>
        <span style={{ color: VOLT }}>磁场</span>在前，<span style={{ color: SPEED }}>磁铁</span>在追
      </T>
    </>
  )
}

function Timing_({ t, b }: Shot) {
  const late = glide(t, b.off - 0.1, 0, 60, 1)
  const [x0, y0, w, h] = [12, 32, 76, 22]
  let d = ""
  for (let i = 0; i <= 240; i++) {
    const v = torque((i * 720) / 240 + 0.01, late)
    d += `${i ? "L" : "M"}${(x0 + (i / 240) * w).toFixed(2)} ${(y0 - h * v).toFixed(2)}`
  }
  const avg = averageTorque(late)
  const on = enter(t, b.when, 0.5)
  return (
    <>
      <Svg>
        <path d={`M${x0} ${y0}H${x0 + w}`} stroke={MUTED} strokeWidth={0.35} opacity={on} />
        <path d={`${d}L${x0 + w} ${y0}L${x0} ${y0}Z`} fill={SPEED} fillOpacity={0.14} stroke="none" opacity={on} />
        <path d={d} stroke={late > 5 ? HEAT : SPEED} strokeWidth={0.7} opacity={on} />
      </Svg>
      <T x={x0} y={5.5} size={2.8} anchor="start" color={MUTED} o={on}>
        转矩
      </T>
      <T x={32} y={46} size={3.4} o={on} className="tabular">
        换相差 <span style={{ fontWeight: 600 }}>{Math.round(late)}°</span>
      </T>
      <T x={68} y={46} size={3.4} o={on} className="tabular">
        平均转矩 <span style={{ fontWeight: 600, color: late > 5 ? HEAT : GOOD }}>{Math.round(avg * 100)}%</span>
      </T>
    </>
  )
}

function Where({ t, b, still }: StageProps) {
  const deg = still ? 60 : 60 + (t - b.where) * 70
  const code = halls(deg)
  const k = sector(deg)
  const h = enter(t, b.hall - 0.2, 0.5)
  const e = enter(t, b.bemf - 0.3, 0.5)
  const wave = (() => {
    let d = ""
    for (let i = 0; i <= 120; i++) d += `${i ? "L" : "M"}${(56 + i * 0.3).toFixed(2)} ${(35 - 7 * trapezoid(i * 6 - 120)).toFixed(2)}`
    return d
  })()
  return (
    <>
      <Svg>
        <Motor x={26} y={27} r={17} rotor={deg} legs={STEPS[k]} codes={h > 0.5 ? code : undefined} o={enter(t, b.where, 0.5)} />
        <g opacity={e}>
          <path d="M56 35H92" stroke={MUTED} strokeWidth={0.35} />
          <Draw d={wave} p={glide(t, b.bemf - 0.2, 0, 1, 1.2)} stroke={GOOD} strokeWidth={0.7} />
          {[62, 71, 80, 89].map((x) => (
            <circle key={x} cx={x} cy={35} r={0.9} fill={VOLT} stroke="none" opacity={enter(t, b.bemf + 0.5, 0.4)} />
          ))}
        </g>
      </Svg>
      <T x={74} y={9} size={3} color={MUTED} o={h}>
        霍尔码
      </T>
      <T x={74} y={16} size={6} weight={600} color={VOLT} o={h} className="tabular">
        {code.join(" ")}
      </T>
      <T x={74} y={47} size={2.8} color={MUTED} o={e}>
        过零的时刻，就是转子的位置
      </T>
    </>
  )
}

function Esc({ t, b }: Shot) {
  const on = enter(t, b.box - 0.2, 0.5)
  const n = Math.round(glide(t, b.k - 0.4, 0, 8820, 1.4) / 10) * 10
  return (
    <>
      <Svg>
        <g opacity={on}>
          <rect x={32} y={13} width={30} height={18} rx={1.8} fill="var(--background)" strokeWidth={0.5} />
          <path d="M12 18H32M12 26H32" strokeWidth={0.7} stroke={VOLT} />
          {[17.5, 22, 26.5].map((y, i) => (
            <path key={y} d={`M62 ${y}H76`} stroke={PHASE[i]} strokeWidth={0.7} />
          ))}
        </g>
        <Motor x={85} y={22} r={9} rotor={t * 300} legs={STEPS[sector(t * 300)]} o={on} />
      </Svg>
      <T x={47} y={19.5} size={4} weight={600} o={on}>
        电调
      </T>
      <T x={47} y={25.5} size={2.4} color={MUTED} o={on}>
        六只管子 + 单片机
      </T>
      <T x={20} y={14.5} size={2.6} color={MUTED} o={on}>
        电池
      </T>
      <T x={50} y={43} size={5} weight={600} o={enter(t, b.k - 0.4, 0.4)} className="tabular">
        每秒 {n} 次
      </T>
      <T x={50} y={49.5} size={2.4} color={MUTED} o={enter(t, b.k + 0.3, 0.4)}>
        1000 KV，12.6 V，7 对极
      </T>
    </>
  )
}

function Kv({ t, b, still }: StageProps) {
  const p = keys(t, [
    [b.high - 0.1, 0],
    [b.fast + 0.3, 1],
  ])
  const on = enter(t, b.kv, 0.5)
  const bars: [string, number, number, string, number][] = [
    ["转速", 0.35, 0.95, SPEED, b.kv],
    ["每安培的转矩", 0.95, 0.35, HEAT, b.kv],
  ]
  const spin = still ? 0 : area(t, [[b.kv, 200], [b.high, 200], [b.fast + 0.3, 620]])
  return (
    <>
      <Svg>
        <g opacity={on} transform={`translate(24 26) rotate(${spin})`}>
          <path d={`M0 -1C${4 + 2 * (1 - p)} -4 ${12 + 5 * (1 - p)} -3 ${13 + 5 * (1 - p)} 0C${11 + 4 * (1 - p)} 1 4 1.4 0 1C-4 4 ${-12 - 5 * (1 - p)} 3 ${-13 - 5 * (1 - p)} 0C${-11 - 4 * (1 - p)} -1 -4 -1.4 0 -1Z`} fill={LINE} strokeWidth={0.45} />
          <circle r={1.6} fill={FG} stroke="none" />
        </g>
        {bars.map(([name, a, z, color], i) => (
          <g key={name} opacity={on}>
            <rect x={52} y={15 + i * 17} width={38} height={6} rx={0.8} fill={LINE} fillOpacity={0.4} stroke="none" />
            <rect x={52} y={15 + i * 17} width={38 * (a + (z - a) * p)} height={6} rx={0.8} fill={color} fillOpacity={0.85} stroke="none" />
          </g>
        ))}
      </Svg>
      <T x={24} y={49} size={3.6} weight={600} o={on} className="tabular">
        KV {Math.round((400 + 1800 * p) / 100) * 100}
      </T>
      {bars.map(([name], i) => (
        <React.Fragment key={name}>
          <T x={52} y={11.5 + i * 17} size={3} anchor="start" weight={600} o={on * (0.5 + 0.5 * enter(t, i ? b.weak - 0.3 : b.fast - 0.3, 0.3))}>
            {name}
          </T>
        </React.Fragment>
      ))}
      <T x={71} y={46} size={2.8} color={MUTED} o={enter(t, b.weak, 0.4)}>
        KV 高配小桨，KV 低配大桨
      </T>
    </>
  )
}

export const film: FilmDef = { title: "无刷电机与电调", audio, timing, poster: 4.2, Stage }

export default function BrushlessFilm() {
  return <FilmPlayer film={film} />
}
