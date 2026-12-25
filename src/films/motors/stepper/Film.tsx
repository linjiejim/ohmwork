import * as React from "react"
import { trace } from "@/lab/colors"
import { FilmPlayer } from "../../FilmPlayer"
import { Draw, Scene, Svg, T, easeInOut, enter, glide, lerp, span, spring, type FilmDef, type StageProps } from "../../kit"
import { increment, pullOut } from "@/widgets/motors/stepper"
import { AMP, FG, GOOD, HEAT, LINE, MUTED, Outro, SPEED, VOLT, makeRise } from "../shared"
import timing from "./timing.json"
import audio from "./audio.mp3"

/*
 * 步进电机, ~62 s. Scenes:
 *   title: a print head stops on its marks → pulses in, 1.8° out → a field that jumps and a magnet that follows;
 *   the jumps become sines → what one microstep is worth → the pull-out curve of widgets/motors/stepper.ts:
 *   it falls, more volts lift it, the load goes over it → ramp, reserve, home → "try it below".
 */
function Stage({ t, b, still }: StageProps) {
  const rise = makeRise(t, still)
  const sc = (a: number, z: number) => span(t, a - 0.3, z - 0.15, 0.3, 0.3)
  return (
    <>
      <Scene o={span(t, 0.25, b.pulse - 0.15, 0.4, 0.3)}>
        <T x={50} y={9} size={6.6} weight={600} o={enter(t, 0.3, 0.6)} dy={rise(0.3)}>
          步进电机
        </T>
        <Head t={t} b={b} still={still} />
      </Scene>
      <Scene o={sc(b.pulse, b.field)}>
        <Pulses t={t} b={b} />
      </Scene>
      <Scene o={sc(b.field, b.weak)}>
        <Field t={t} b={b} />
      </Scene>
      <Scene o={sc(b.weak, b.fast)}>
        <Weak t={t} b={b} />
      </Scene>
      <Scene o={sc(b.fast, b.avoid)}>
        <Curve t={t} b={b} />
      </Scene>
      <Scene o={sc(b.avoid, b.outro)}>
        <Avoid t={t} b={b} />
      </Scene>
      <Outro t={t} from={b.outro} at={b.go} still={still}>
        一步一步走，再把转速拖高
      </Outro>
    </>
  )
}

type Shot = Pick<StageProps, "t" | "b">

function Head({ t, b, still }: StageProps) {
  const stops = [22, 47, 34, 66, 78]
  const beat = 1.1
  const k = Math.max(0, (t - 0.9) / beat)
  const i = Math.min(stops.length - 1, Math.floor(k))
  const x = still ? 47 : lerp(stops[i], stops[Math.min(stops.length - 1, i + 1)], easeInOut((k - i) / 0.6))
  const on = enter(t, 0.7, 0.5)
  return (
    <>
      <Svg>
        <g opacity={on}>
          <path d="M12 24H88" strokeWidth={0.6} />
          {stops.map((s) => (
            <path key={s} d={`M${s} 42v3`} stroke={MUTED} strokeWidth={0.4} />
          ))}
          <path d="M12 42H88" stroke={LINE} strokeWidth={0.4} />
          <rect x={x - 5} y={21} width={10} height={9} rx={1} fill="var(--background)" strokeWidth={0.45} />
          <path d={`M${x - 2.5} 30L${x} 36L${x + 2.5} 30Z`} fill={VOLT} stroke="none" />
        </g>
      </Svg>
      <T x={50} y={50.5} size={3} color={MUTED} o={enter(t, b.none, 0.5)}>
        没有传感器量它在哪
      </T>
    </>
  )
}

function Pulses({ t, b }: Shot) {
  const start = b.name + 0.6
  const n = Math.max(0, Math.min(14, Math.floor((t - start) / 0.32)))
  const on = enter(t, b.pulse, 0.5)
  // the dial shows each 1.8° step ten times as large
  const angle = lerp(Math.max(0, n - 1), n, enter(t, start + n * 0.32, 0.12)) * 18
  const train = (count: number) => Array.from({ length: count }, (_, i) => `H${9.5 + i * 3}V12H${11 + i * 3}V20`).join("")
  return (
    <>
      <Svg>
        <path d={`M8 20${train(14)}H52`} stroke={LINE} strokeWidth={0.4} opacity={on} />
        <path d={`M8 20${train(n)}`} stroke={VOLT} strokeWidth={0.6} opacity={on} />
        <g opacity={on} transform="translate(74 27)">
          <circle r={15} strokeWidth={0.45} />
          {Array.from({ length: 20 }, (_, i) => (
            <path key={i} d="M0 -15V-13.4" transform={`rotate(${i * 18})`} stroke={MUTED} strokeWidth={0.35} />
          ))}
          <path d="M0 2V-11.5" transform={`rotate(${angle})`} stroke={SPEED} strokeWidth={0.9} />
          <circle r={1.3} fill={FG} stroke="none" />
        </g>
      </Svg>
      <T x={30} y={7} size={2.8} color={MUTED} o={on}>
        脉冲
      </T>
      <T x={30} y={30} size={3} color={MUTED} o={enter(t, b.deg - 0.2, 0.4)}>
        一个脉冲 <span style={{ color: FG, fontWeight: 600 }}>1.8°</span>
      </T>
      <T x={30} y={41} size={5} weight={600} o={enter(t, b.count - 0.2, 0.4)} className="tabular">
        {n} × 1.8° = {(n * 1.8).toFixed(1)}°
      </T>
      <T x={74} y={47} size={2.4} color={MUTED} o={on}>
        为了看清，角度放大十倍
      </T>
    </>
  )
}

const rad = Math.PI / 180

function Field({ t, b }: Shot) {
  const fine = glide(t, b.sine - 0.2, 0, 1, 0.6)
  // quarter turns while it steps, then the same speed without the jumps
  const start = b.hop - 0.3
  const q = Math.max(0, (t - start) / 1.05)
  const k = Math.floor(q)
  const jump = 45 + 90 * (k + spring(t, start + k * 1.05, { freq: 2.4, damp: 0.7 }) - 1) + 90
  const smooth = 45 + 90 * q
  const stepping = t < start ? 45 : jump
  const field = lerp(45 + 90 * (t < start ? 0 : k + 1), smooth, fine)
  const rotor = lerp(stepping, smooth - 8, fine)
  const a = Math.cos(field * rad)
  const c = Math.sin(field * rad)
  const on = enter(t, b.field, 0.5)
  const pole = (deg: number, v: number, name: string) => {
    const x = 28 + 19 * Math.cos(deg * rad)
    const y = 28 - 19 * Math.sin(deg * rad)
    return (
      <g key={name}>
        <rect x={-2.4} y={-4} width={4.8} height={8} rx={0.8} transform={`translate(${x} ${y}) rotate(${-deg})`} fill={v > 0 ? trace.fourth : trace.third} fillOpacity={0.85 * Math.abs(v)} strokeWidth={0.4} />
      </g>
    )
  }
  const wave = (f: (d: number) => number, y0: number) => {
    let d = ""
    for (let i = 0; i <= 96; i++) {
      const deg = 45 + i * 7.5
      const snapped = 45 + Math.floor(i / 12) * 90
      d += `${i ? "L" : "M"}${(56 + i * 0.36).toFixed(2)} ${(y0 - 6 * f(lerp(snapped, deg, fine) * rad)).toFixed(2)}`
    }
    return d
  }
  const shown = enter(t, b.coil + 0.2, 0.6)
  const cursor = 56 + ((t < start ? 0 : fine > 0.5 ? q : k + 1) % 8) * 12 * 0.36
  return (
    <>
      <Svg>
        <g opacity={on}>
          <circle cx={28} cy={28} r={14} stroke={LINE} strokeWidth={0.4} />
          {pole(0, a, "A")}
          {pole(90, c, "B")}
          {pole(180, -a, "a")}
          {pole(270, -c, "b")}
          <g transform={`translate(28 28) rotate(${-rotor})`}>
            <rect x={-11} y={-2.6} width={22} height={5.2} rx={1} fill="var(--background)" stroke={SPEED} strokeWidth={0.45} />
            <rect x={0} y={-2.6} width={11} height={5.2} rx={1} fill={SPEED} fillOpacity={0.8} stroke="none" />
          </g>
          <g transform={`translate(28 28) rotate(${-field})`} stroke={VOLT} strokeWidth={0.7}>
            <path d="M0 0H12.5M10.8 -1.3L12.5 0L10.8 1.3" />
          </g>
        </g>
        <g opacity={shown}>
          <path d="M56 17H91M56 39H91" stroke={LINE} strokeWidth={0.35} />
          <path d={wave(Math.cos, 17)} stroke={AMP} strokeWidth={0.6} />
          <path d={wave(Math.sin, 39)} stroke={GOOD} strokeWidth={0.6} />
          <path d={`M${cursor} 9.5V48`} stroke={MUTED} strokeWidth={0.3} strokeDasharray="0.8 0.8" />
        </g>
      </Svg>
      <T x={52.5} y={17} size={2.8} anchor="end" weight={600} color={AMP} o={shown}>
        A
      </T>
      <T x={52.5} y={39} size={2.8} anchor="end" weight={600} color={GOOD} o={shown}>
        B
      </T>
      <T x={73.5} y={6} size={3} color={MUTED} o={shown * (1 - enter(t, b.sine, 0.4))}>
        两相电流
      </T>
      <T x={73.5} y={6} size={3.2} weight={600} o={enter(t, b.word - 0.1, 0.4)}>
        细分
      </T>
      <T x={28} y={52.5} size={2.6} color={MUTED} o={on}>
        <span style={{ color: VOLT }}>磁场</span>　<span style={{ color: SPEED }}>转子</span>
      </T>
    </>
  )
}

function Weak({ t, b }: Shot) {
  const ns = [1, 2, 4, 8, 16]
  return (
    <>
      <T x={50} y={5.5} size={2.8} color={MUTED} o={enter(t, b.weak, 0.5)}>
        每一小步多出的转矩
      </T>
      <Svg>
        <path d="M14 45H88" stroke={LINE} strokeWidth={0.4} opacity={enter(t, b.weak, 0.4)} />
        {ns.map((n, i) => {
          const h = 30 * increment(n) * glide(t, b.weak + 0.3 + i * 0.35, 0, 1, 0.5)
          return <rect key={n} x={17 + i * 14.6} y={45 - h} width={9} height={Math.max(0.01, h)} rx={0.6} fill={n === 16 ? HEAT : SPEED} fillOpacity={0.85} stroke="none" />
        })}
      </Svg>
      {ns.map((n, i) => {
        const o = enter(t, b.weak + 0.5 + i * 0.35, 0.4)
        const v = increment(n)
        return (
          <React.Fragment key={n}>
            <T x={21.5 + i * 14.6} y={45 - 30 * v - 3} size={n === 16 ? 4 : 3} weight={600} color={n === 16 ? HEAT : undefined} o={n === 16 ? Math.max(0.6 * o, enter(t, b.tenth - 0.2, 0.4)) : o} className="tabular">
              {n === 16 ? "9.8%" : `${Math.round(v * 100)}%`}
            </T>
            <T x={21.5 + i * 14.6} y={49.5} size={2.8} color={MUTED} o={o} className="tabular">
              {n === 1 ? "整步" : `1/${n}`}
            </T>
          </React.Fragment>
        )
      })}
    </>
  )
}

const [X0, Y0, W, H] = [16, 45, 74, 34]
const cx = (rpm: number) => X0 + (rpm / 1200) * W
const cy = (torque: number) => Y0 - (torque / 30) * H
const line = (v: number) => {
  let d = ""
  for (let n = 0; n <= 1200 && pullOut(v, n).torque > 0; n += 20) d += `${n ? "L" : "M"}${cx(n).toFixed(2)} ${cy(pullOut(v, n).torque).toFixed(2)}`
  return d
}

function Curve({ t, b }: Shot) {
  const volts = glide(t, b.up - 0.1, 12, 24, 1.2)
  const d = React.useMemo(() => line(Math.round(volts * 4) / 4), [volts])
  const axes = enter(t, b.fast, 0.5)
  // the load: safe on the raised curve, then heavier than it can bear
  const heavy = glide(t, b.over - 0.5, 0, 1, 0.8)
  const [lx, ly] = [720, lerp(14, 27.5, heavy)]
  const slip = enter(t, b.slip - 0.1, 0.3)
  const seen = enter(t, b.save - 0.3, 0.4)
  const shake = slip > 0.5 ? Math.sin(t * 60) * 0.35 : 0
  return (
    <>
      <Svg>
        <path d={`M${X0} ${Y0 - H - 1}V${Y0}H${X0 + W + 2}`} stroke={MUTED} strokeWidth={0.4} opacity={axes} />
        <path d={line(12)} stroke={LINE} strokeWidth={0.5} opacity={enter(t, b.up, 0.4)} />
        <Draw d={d} p={glide(t, b.quick - 0.2, 0, 1, 1.8)} stroke={SPEED} strokeWidth={0.8} />
        <circle cx={cx(lx) + shake} cy={cy(ly)} r={1.5} fill={slip > 0.5 ? HEAT : GOOD} stroke="none" opacity={seen} />
      </Svg>
      <T x={X0 - 2} y={cy(25.5)} size={2.6} anchor="end" color={MUTED} o={axes}>
        转矩
      </T>
      <T x={X0 + W} y={49} size={2.6} anchor="end" color={MUTED} o={axes}>
        转速
      </T>
      <T x={cx(560)} y={cy(4)} size={3} weight={600} color={SPEED} o={span(t, b.drop, b.up - 0.2, 0.4, 0.3)} className="tabular">
        12 V
      </T>
      <T x={cx(1010)} y={cy(20.5)} size={3} weight={600} color={SPEED} o={enter(t, b.up + 0.9, 0.4)} className="tabular">
        24 V
      </T>
      <T x={cx(lx)} y={cy(ly) + (heavy > 0.5 ? -4 : 4)} size={2.8} weight={600} color={slip > 0.5 ? HEAT : GOOD} o={seen}>
        {slip > 0.5 ? "丢步" : "负载"}
      </T>
      <T x={cx(330)} y={cy(8)} size={2.8} color={MUTED} o={enter(t, b.blind - 0.3, 0.4)}>
        脉冲照发，没人告诉它
      </T>
    </>
  )
}

function Avoid({ t, b }: Shot) {
  const cards: [number, string][] = [
    [b.ramp, "慢慢加速"],
    [b.half, "留一半余量"],
    [b.home, "先回原点"],
  ]
  const o = cards.map(([at]) => enter(t, at - 0.1, 0.5))
  return (
    <>
      <Svg>
        <g opacity={o[0]}>
          <path d="M10 38V16M10 38H32" stroke={MUTED} strokeWidth={0.35} />
          <Draw d="M10 38C16 38 20 20 24 20H32" p={glide(t, b.ramp, 0, 1, 1)} stroke={SPEED} strokeWidth={0.8} />
        </g>
        <g opacity={o[1]}>
          <rect x={44} y={16} width={12} height={22} rx={0.8} fill={LINE} fillOpacity={0.5} stroke="none" />
          <rect x={44} y={38 - 11 * glide(t, b.half, 0, 1, 0.7)} width={12} height={11 * glide(t, b.half, 0, 1, 0.7)} rx={0.8} fill={GOOD} fillOpacity={0.85} stroke="none" />
          <path d="M42 27H58" strokeWidth={0.4} strokeDasharray="0.9 0.9" />
        </g>
        <g opacity={o[2]}>
          <path d="M68 34H92" strokeWidth={0.5} />
          <path d="M70 34V26M70 26L73 24" strokeWidth={0.5} />
          <rect x={glide(t, b.home, 84, 72, 1)} y={26} width={8} height={7} rx={0.8} fill={VOLT} fillOpacity={0.85} stroke="none" />
        </g>
      </Svg>
      {cards.map(([, name], i) => (
        <T key={name} x={[21, 50, 80][i]} y={45} size={3.2} weight={600} o={o[i]}>
          {name}
        </T>
      ))}
    </>
  )
}

export const film: FilmDef = { title: "步进电机", audio, timing, poster: 18, Stage }

export default function StepperFilm() {
  return <FilmPlayer film={film} />
}
