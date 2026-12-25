import { FilmPlayer } from "../../FilmPlayer"
import { Draw, Scene, Svg, T, V, enter, glide, lerp, span, type FilmDef, type StageProps } from "../../kit"
import { NO_LOAD_RPM, STALL_A, rpm, stallHeating, steady } from "@/widgets/motors/dc"
import { AMP, Brushed, FG, GOOD, Gauge, HEAT, LINE, MUTED, Outro, SPEED, VOLT, area, keys, makeRise } from "../shared"
import timing from "./timing.json"
import audio from "./audio.mp3"

/*
 * 直流电机, ~63 s. The numbers are the lesson's motor (widgets/motors/dc.ts). Scenes:
 *   title: 2.36 Ω should mean 5 A, but it draws 0.15 A → the rotor turns, and a voltage appears
 *   → 12 V against 11.65 V, 0.35 V left → the load grows: speed and back-EMF fall, current climbs
 *   → the current over time: a spike at the start, then the jam, and the winding's temperature → 0.86 A or 5.08 A? → "try it below".
 */
function Stage({ t, b, still }: StageProps) {
  const rise = makeRise(t, still)
  const sc = (a: number, z: number) => span(t, a - 0.3, z - 0.15, 0.3, 0.3)
  return (
    <>
      <Scene o={span(t, 0.25, b.gen - 0.15, 0.4, 0.3)}>
        <T x={50} y={9} size={6.6} weight={600} o={enter(t, 0.3, 0.6)} dy={rise(0.3)}>
          直流电机
        </T>
        <Svg>
          <Brushed x={27} y={33} r={13} angle={still ? 20 : area(t, [[0.8, 0], [2.4, 300]])} o={enter(t, 0.6, 0.6)} />
        </Svg>
        <T x={68} y={22} size={3} color={MUTED} o={enter(t, b.ohm, 0.5)}>
          按欧姆定律
        </T>
        <T x={68} y={28} size={4} o={enter(t, b.ohm + 0.2, 0.5)} className="tabular">
          12 V ÷ 2.36 Ω = 5 A
        </T>
        <T x={68} y={38} size={3} color={MUTED} o={enter(t, b.amp - 0.3, 0.5)}>
          实际只有
        </T>
        <T x={68} y={45} size={6.4} weight={600} color={AMP} o={enter(t, b.amp, 0.5)} dy={rise(b.amp)} className="tabular">
          0.15 A
        </T>
      </Scene>

      <Scene o={sc(b.gen, b.emf)}>
        <Generator t={t} b={b} still={still} />
      </Scene>
      <Scene o={sc(b.emf, b.load)}>
        <Against t={t} b={b} />
      </Scene>
      <Scene o={sc(b.load, b.start)}>
        <Load t={t} b={b} still={still} />
      </Scene>
      <Scene o={sc(b.start, b.choose)}>
        <Spike t={t} b={b} still={still} />
      </Scene>
      <Scene o={sc(b.choose, b.outro)}>
        <Choose t={t} b={b} />
      </Scene>
      <Outro t={t} from={b.outro} at={b.drag} still={still}>
        把负载慢慢加重，看电流和转速
      </Outro>
    </>
  )
}

type Shot = Pick<StageProps, "t" | "b">

// ── a turning motor makes a voltage ─────────────────────────────────────────

function Generator({ t, b, still }: StageProps) {
  const pts: [number, number][] = [
    [b.spin - 0.2, 0],
    [b.volt + 0.6, 420],
  ]
  const speed = keys(t, pts)
  const on = enter(t, b.gen, 0.5)
  const push = enter(t, b.force, 0.5)
  const needle = lerp(-55, 45, speed / 420)
  const seen = enter(t, b.volt - 0.6, 0.5)
  return (
    <>
      <Svg>
        <Brushed x={30} y={28} r={16} angle={still ? 20 : area(t, pts)} o={on} />
        <g opacity={push} stroke={HEAT} strokeWidth={0.6}>
          <path d="M30 8.5a19.5 19.5 0 0 1 13.8 5.7M41.6 13.6L43.8 14.2L43.6 11.9" />
          <path d="M30 47.5a19.5 19.5 0 0 1-13.8-5.7M18.4 42.4L16.2 41.8L16.4 44.1" />
        </g>
        <g opacity={seen}>
          <path d="M46 24H60M46 32H60" strokeWidth={0.4} />
          <circle cx={72} cy={28} r={12} strokeWidth={0.45} />
          <path d="M63.5 31a9 9 0 0 1 17 0" stroke={LINE} strokeWidth={0.4} />
          <path d="M72 34V22" transform={`rotate(${needle} 72 34)`} stroke={VOLT} strokeWidth={0.7} />
          <circle cx={72} cy={34} r={0.9} fill={FG} stroke="none" />
        </g>
      </Svg>
      <T x={30} y={51} size={3} color={MUTED} o={push}>
        通电，受力，转
      </T>
      <T x={72} y={51} size={3} color={VOLT} weight={600} o={seen}>
        转动，自己也发电
      </T>
    </>
  )
}

// ── the supply against the back-EMF ─────────────────────────────────────────

function Against({ t, b }: Shot) {
  const e = keys(t, [
    [b.push - 0.2, 0],
    [b.name + 0.4, 6],
    [b.fast, 6],
    [b.e, 11.65],
  ])
  const y = 46
  const h = 34
  const top = y - h
  const at = y - (h * e) / 12
  const on = enter(t, b.emf, 0.5)
  const left = enter(t, b.left - 0.1, 0.4)
  return (
    <>
      <Svg>
        <g opacity={on}>
          <rect x={22} y={top} width={14} height={h} rx={0.8} fill={VOLT} fillOpacity={0.85} stroke="none" />
          <path d={`M22 ${top}H60`} stroke={MUTED} strokeWidth={0.25} strokeDasharray="0.9 0.9" />
        </g>
        <rect x={46} y={at} width={14} height={Math.max(0.01, y - at)} rx={0.8} fill={VOLT} fillOpacity={0.6} stroke="none" opacity={enter(t, b.push, 0.4)} />
        <rect x={46} y={top} width={14} height={Math.max(0.01, at - top)} fill={AMP} fillOpacity={0.9 * left} stroke="none" />
        <Draw d={`M61.5 ${(top + at) / 2}H68`} p={left} stroke={AMP} strokeWidth={0.4} />
      </Svg>
      <T x={29} y={top - 3} size={3.6} weight={600} o={on} className="tabular">
        12 V
      </T>
      <T x={29} y={50} size={2.8} color={MUTED} o={on}>
        电源
      </T>
      <T x={53} y={50} size={2.8} color={MUTED} o={enter(t, b.name, 0.5)}>
        反电动势 <V>E</V>
      </T>
      <T x={53} y={Math.min(42, at + 4)} size={3.6} weight={600} o={enter(t, b.name + 0.3, 0.4)} className="tabular">
        {e.toFixed(e > 11 ? 2 : 1)} V
      </T>
      <T x={70} y={top + 0.4} size={3.6} weight={600} color={AMP} anchor="start" o={left} className="tabular">
        0.35 V
      </T>
      <T x={70} y={top + 5} size={2.6} color={MUTED} anchor="start" o={left}>
        落在线圈上
      </T>
    </>
  )
}

// ── a heavier load ──────────────────────────────────────────────────────────

function Load({ t, b, still }: StageProps) {
  const T_ = keys(t, [
    [b.load + 0.2, 0],
    [b.up + 0.8, 38],
  ])
  const p = steady(12, T_ / 1000)
  const on = enter(t, b.load, 0.5)
  const n = rpm(p.w)
  const turn = area(t, [
    [b.load - 1, 400],
    [b.load + 0.2, 400],
    [b.up + 0.8, (400 * rpm(steady(12, 0.038).w)) / NO_LOAD_RPM],
  ])
  const box = 5 + (T_ / 38) * 6
  return (
    <>
      <Svg>
        <Brushed x={20} y={20} r={10.5} angle={still ? 20 : turn} o={on} />
        <g opacity={on}>
          <path d={`M20 30.5V${46 - box}`} strokeWidth={0.4} />
          <rect x={20 - box / 2} y={46 - box} width={box} height={box} rx={0.6} fill={FG} fillOpacity={0.75} stroke="none" />
        </g>
      </Svg>
      <T x={20} y={50.5} size={2.6} color={MUTED} o={on}>
        负载
      </T>
      <Gauge x={48} v={n / NO_LOAD_RPM} color={SPEED} name="转速 r/min" value={Math.round(n / 10) * 10} o={enter(t, b.load + 0.2, 0.4) * (0.5 + 0.5 * enter(t, b.slow, 0.3))} />
      <Gauge x={66} v={p.e / 12} color={VOLT} name="反电动势" value={`${p.e.toFixed(1)} V`} o={enter(t, b.load + 0.2, 0.4) * (0.5 + 0.5 * enter(t, b.small, 0.3))} />
      <Gauge x={84} v={p.i / STALL_A} color={AMP} name="电流" value={`${p.i.toFixed(2)} A`} o={enter(t, b.load + 0.2, 0.4) * (0.5 + 0.5 * enter(t, b.up, 0.3))} />
    </>
  )
}

// ── the spike, the jam, the heat ────────────────────────────────────────────

const HOT = stallHeating(12, 10, 100).temp

function Spike({ t, b, still }: StageProps) {
  const [x0, y0, w, h] = [10, 44, 50, 32]
  const X = (s: number) => x0 + s * w
  const Y = (i: number) => y0 - (i / 5.6) * h
  // the drawn axis: start at 0.04, running from 0.4, jammed at 0.55
  const run: string[] = [`M${X(0)} ${Y(0)}`, `H${X(0.04)}`]
  for (let k = 0; k <= 30; k++) run.push(`L${X(0.04 + (k / 30) * 0.48).toFixed(2)} ${Y(0.15 + 4.93 * Math.exp((-k / 30) * 5)).toFixed(2)}`)
  const jam = `M${X(0.52)} ${Y(0.18)}C${X(0.55)} ${Y(0.2)} ${X(0.55)} ${Y(5.08)} ${X(0.6)} ${Y(5.08)}H${X(1)}`
  const jammed = enter(t, b.jam, 0.4)
  const s = Math.max(0, t - b.hold) * (8 / Math.max(1, b.limit - b.hold))
  const temp = s >= 10 ? HOT[HOT.length - 1][1] : HOT[Math.floor((s / 10) * 100)][1]
  const shown = Math.min(200, temp)
  const th = enter(t, b.heat - 0.2, 0.5)
  // until the jam the motor itself stands on the right: at rest while there is no back-EMF, then away it goes
  const motor = span(t, b.start, b.heat - 0.5, 0.4, 0.3)
  const turned = area(t, [
    [b.peak, 0],
    [b.peak + 1.2, 420],
    [b.jam - 0.1, 420],
    [b.jam + 0.15, 0],
  ])
  return (
    <>
      <Svg>
        <path d={`M${x0} ${y0 - h - 2}V${y0}H${x0 + w + 2}`} stroke={MUTED} strokeWidth={0.35} opacity={enter(t, b.start, 0.4)} />
        <path d={`M${x0} ${Y(5.08)}H${x0 + w}`} stroke={LINE} strokeWidth={0.35} strokeDasharray="0.9 0.9" opacity={enter(t, b.zero, 0.4)} />
        <Draw d={run.join("")} p={glide(t, b.peak - 0.4, 0, 1, 1.6)} stroke={AMP} strokeWidth={0.65} />
        <Draw d={jam} p={glide(t, b.jam, 0, 1, 2)} stroke={HEAT} strokeWidth={0.75} />
        <Brushed x={81} y={26} r={11} angle={still ? 20 : turned} o={motor} />
        <g opacity={th}>
          <rect x={77} y={10} width={6} height={30} rx={3} strokeWidth={0.4} />
          <rect x={78} y={40 - (29 * shown) / 200} width={4} height={(29 * shown) / 200} rx={2} fill={HEAT} fillOpacity={0.9} stroke="none" />
          <path d={`M74.5 ${40 - (29 * 130) / 200}H86`} stroke={FG} strokeWidth={0.4} />
        </g>
      </Svg>
      <T x={x0 - 1.5} y={Y(5.08)} size={2.6} anchor="end" color={MUTED} o={enter(t, b.zero, 0.4)} className="tabular">
        5 A
      </T>
      <T x={X(0.06)} y={7} size={3} anchor="start" weight={600} color={AMP} o={enter(t, b.peak, 0.4) * (1 - 0.5 * jammed)}>
        起动
      </T>
      <T x={X(0.8)} y={7} size={3} weight={600} color={HEAT} o={jammed}>
        卡住
      </T>
      <T x={81} y={42} size={3} color={VOLT} o={motor * enter(t, b.start + 0.2, 0.4) * (1 - enter(t, b.peak + 0.6, 0.4))} className="tabular">
        <V>E</V> = 0
      </T>
      <T x={X(0.5)} y={49} size={2.6} color={MUTED} o={enter(t, b.start, 0.4)}>
        电流随时间
      </T>
      <T x={80} y={47} size={4} weight={600} color={HEAT} o={th} className="tabular">
        {temp >= 200 ? "200+" : Math.round(temp)} °C
      </T>
      <T x={88} y={40 - (29 * 130) / 200} size={2.4} anchor="start" color={MUTED} o={th} className="tabular">
        130
      </T>
      <T x={80} y={6} size={2.6} color={MUTED} o={th}>
        绕组，61 W
      </T>
    </>
  )
}

// ── which current to choose by ──────────────────────────────────────────────

function Choose({ t, b }: Shot) {
  const st = enter(t, b.st, 0.5)
  const run = enter(t, b.run, 0.5)
  const on = enter(t, b.choose, 0.5)
  return (
    <>
      <Svg>
        <g opacity={on}>
          <rect x={14} y={20} width={20} height={16} rx={1.4} strokeWidth={0.45} />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M11 ${23 + i * 3.4}h3M34 ${23 + i * 3.4}h3`} strokeWidth={0.45} />
          ))}
        </g>
        <rect x={50} y={17} width={40 * glide(t, b.st - 0.1, 0, 1, 0.6)} height={7} rx={0.8} fill={HEAT} fillOpacity={0.85} stroke="none" />
        <rect x={50} y={34} width={(40 * 0.86 * glide(t, b.run - 0.1, 0, 1, 0.5)) / 5.08} height={7} rx={0.8} fill={AMP} fillOpacity={0.5} stroke="none" />
        <path d="M81 11L83 13L87 8.6" stroke={GOOD} strokeWidth={0.8} opacity={enter(t, b.st + 0.4, 0.3)} />
      </Svg>
      <T x={24} y={28} size={3.2} weight={600} o={on}>
        驱动
      </T>
      <T x={50} y={12} size={3} anchor="start" weight={600} o={st}>
        堵转 <span className="tabular">5.08 A</span>
      </T>
      <T x={50} y={29.5} size={3} anchor="start" color={MUTED} o={run}>
        正常转 <span className="tabular">0.86 A</span>
      </T>
    </>
  )
}

export const film: FilmDef = { title: "直流电机", audio, timing, poster: 8, Stage }

export default function DcMotorFilm() {
  return <FilmPlayer film={film} />
}
