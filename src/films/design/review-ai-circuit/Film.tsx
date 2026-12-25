import * as React from "react"
import { Capacitor, Diode, Resistor } from "@/lab/schematic"
import { FilmPlayer } from "../../FilmPlayer"
import { Draw, Scene, Svg, Sym, T, clamp01, enter, glide, span, spring, type FilmDef, type StageProps } from "../../kit"
import { Outro, keys, makeRise } from "../../motors/shared"
import { AMP, Box, Check, GOOD, LINE, MUTED, POWER, VOLT } from "../shared"
import timing from "./timing.json"
import audio from "./audio.mp3"

/*
 * 审一份 AI 给的电路, ~60 s. The figures are widgets/design/review.ts's (its tests hold them). Scenes:
 *   title: a schematic draws itself → every part gets a question mark, one line stays blank
 *   → 4.2 V against the 4.4 V an AMS1117 needs → four months against three weeks → 0.25 A, then the kick → 3.3 V inside 2–4 V
 *   → three that hold → the three questions → "try it below".
 */
function Stage({ t, b, still }: StageProps) {
  const rise = makeRise(t, still)
  const sc = (a: number, z: number) => span(t, a - 0.3, z - 0.15, 0.3, 0.3)
  return (
    <>
      <Scene o={span(t, 0.25, b.ldo - 0.15, 0.4, 0.3)}>
        <T x={50} y={8} size={6.2} weight={600} o={enter(t, 0.3, 0.6)} dy={rise(0.3)}>
          审一份 AI 给的电路
        </T>
        <Plan t={t} b={b} />
      </Scene>
      <Scene o={sc(b.ldo, b.life)}>
        <Dropout t={t} b={b} />
      </Scene>
      <Scene o={sc(b.life, b.pump)}>
        <Life t={t} b={b} />
      </Scene>
      <Scene o={sc(b.pump, b.gate)}>
        <Kick t={t} b={b} />
      </Scene>
      <Scene o={sc(b.gate, b.ok)}>
        <Gate t={t} b={b} />
      </Scene>
      <Scene o={sc(b.ok, b.ask)}>
        <Fine t={t} b={b} />
      </Scene>
      <Scene o={span(t, b.ask - 0.3, b.outro - 0.6, 0.3, 0.3)}>
        <Ask t={t} b={b} still={still} />
      </Scene>
      <Outro t={t} from={b.outro} at={b.go} still={still}>
        十条结论，哪几条站得住
      </Outro>
    </>
  )
}

type Shot = Pick<StageProps, "t" | "b">

const BLOCKS: [number, number, number, string][] = [
  [8, 24, 15, "电池"],
  [31, 18, 17, "稳压器"],
  [56, 18, 17, "单片机"],
  [31, 36, 17, "升压"],
  [56, 36, 17, "水泵"],
  [80, 18, 14, "指示灯"],
  [80, 36, 14, "传感器"],
]

function Plan({ t, b }: Shot) {
  const at = (i: number) => b.intro + 0.6 + i * 0.28
  const doubt = (i: number) => enter(t, b.calc - 0.1 + i * 0.12, 0.35)
  const wires = ["M23 27H27V22H31", "M48 22H56", "M23 31H27V40H31", "M48 40H56", "M73 22H80", "M64.5 26V36", "M73 24H76.5V40H80"]
  return (
    <>
      <Svg>
        {wires.map((d, i) => (
          <Draw key={i} d={d} p={enter(t, at(i) + 0.2, 0.4)} strokeWidth={0.45} stroke={MUTED} />
        ))}
        {BLOCKS.map(([x, y, w], i) => (
          <Box key={i} x={x} y={y} w={w} h={8} o={enter(t, at(i), 0.4)} sw={0.45} />
        ))}
        {BLOCKS.map(([x, y, w], i) => (
          <g key={i} opacity={doubt(i)}>
            <circle cx={x + w} cy={y} r={2.1} fill="var(--background)" stroke={POWER} strokeWidth={0.4} />
          </g>
        ))}
      </Svg>
      {BLOCKS.map(([x, y, w, name], i) => (
        <React.Fragment key={name}>
          <T x={x + w / 2} y={y + 4} size={2.8} weight={600} o={enter(t, at(i), 0.4)}>
            {name}
          </T>
          <T x={x + w} y={y} size={2.8} weight={600} color={POWER} o={doubt(i)}>
            ?
          </T>
        </React.Fragment>
      ))}
      <T x={50} y={51} size={3} color={MUTED} o={enter(t, b.miss - 0.2, 0.5)}>
        常常漏掉一个前提
      </T>
    </>
  )
}

/** Height on the voltage scale: 2.4 V at the bottom, 4.6 V at the top. */
const volt = (v: number) => 44 - ((v - 2.4) / 2.2) * 38

function Dropout({ t, b }: Shot) {
  const on = enter(t, b.ldo, 0.5)
  const drop = enter(t, b.drop - 0.1, 0.5)
  const short = enter(t, b.short - 0.1, 0.5)
  const level = (v: number, color: string, o: number, dash?: string) => <path d={`M30 ${volt(v)}H70`} stroke={color} strokeWidth={0.6} strokeDasharray={dash} opacity={o} />
  return (
    <>
      <Svg>
        {level(3.3, GOOD, on)}
        {level(4.4, POWER, drop, "1 1")}
        <g opacity={drop}>
          <path d={`M62 ${volt(3.3) - 0.8}V${volt(4.4) + 0.8}M60.8 ${volt(4.4) + 2.4}L62 ${volt(4.4) + 0.8}L63.2 ${volt(4.4) + 2.4}`} stroke={POWER} strokeWidth={0.5} />
        </g>
        <rect x={34} y={volt(4.2)} width={12} height={(volt(3.0) - volt(4.2)) * short} rx={0.8} fill={VOLT} fillOpacity={0.8} stroke="none" />
      </Svg>
      <Svg>
        {[14, 40, 66].map((x) => (
          <Box key={x} x={x} y={46} w={20} h={7} o={on} sw={0.45} />
        ))}
        <path d="M34 49.5H40M60 49.5H66" stroke={MUTED} strokeWidth={0.5} opacity={on} />
      </Svg>
      {["锂电池", "AMS1117", "ESP32"].map((name, i) => (
        <T key={name} x={24 + i * 26} y={49.5} size={2.8} weight={600} o={on}>
          {name}
        </T>
      ))}
      <T x={28} y={volt(3.3)} size={3} anchor="end" o={on} className="tabular">
        要 3.3 V
      </T>
      <T x={72} y={volt(4.4)} size={3.4} weight={600} anchor="start" color={POWER} o={drop} className="tabular">
        输入至少 4.4 V
      </T>
      <T x={65} y={(volt(3.3) + volt(4.4)) / 2} size={3} anchor="start" color={POWER} o={drop} className="tabular">
        压差 1.1 V
      </T>
      <T x={28} y={volt(4.2) + 1} size={3} anchor="end" weight={600} color={VOLT} o={short} className="tabular">
        充满 4.2 V
      </T>
    </>
  )
}

function Life({ t, b }: Shot) {
  const plan = glide(t, b.claim - 0.2, 0, 1, 0.7)
  const real = glide(t, b.real - 0.5, 0, 1, 0.5)
  return (
    <>
      <Svg>
        <rect x={12} y={15} width={74 * plan} height={8} rx={0.8} fill={LINE} stroke="none" />
        <rect x={12} y={37} width={(74 * 18 * real) / 121} height={8} rx={0.8} fill={POWER} fillOpacity={0.85} stroke="none" />
      </Svg>
      <T x={12} y={11} size={3} anchor="start" color={MUTED} o={enter(t, b.claim - 0.2, 0.4)}>
        方案里写的
      </T>
      <T x={84} y={19} size={3.4} weight={600} anchor="end" o={enter(t, b.claim + 0.2, 0.4)}>
        四个月
      </T>
      <T x={12} y={32.5} size={3} anchor="start" color={MUTED} o={enter(t, b.eat - 0.2, 0.4)}>
        加上稳压器自己的 <span style={{ color: POWER, fontWeight: 600 }}>5 mA</span>
      </T>
      <T x={26} y={41} size={3.4} weight={600} anchor="start" color={POWER} o={enter(t, b.real - 0.1, 0.4)}>
        18 天
      </T>
    </>
  )
}

function Kick({ t, b }: Shot) {
  const [x0, y0, w, h] = [16, 45, 70, 34]
  const Y = (a: number) => y0 - (a / 1.4) * h
  const on = enter(t, b.pump, 0.5)
  const kick = enter(t, b.kick - 0.4, 0.4)
  let d = `M${x0} ${y0}H${x0 + 14}V${Y(1.25)}`
  for (let i = 1; i <= 40; i++) d += `L${(x0 + 14 + i * 1.4).toFixed(2)} ${Y(0.25 + Math.exp(-i / 6)).toFixed(2)}`
  return (
    <>
      <Svg>
        <path d={`M${x0} ${y0 - h - 1}V${y0}H${x0 + w + 2}`} stroke={MUTED} strokeWidth={0.4} opacity={on} />
        <path d={`M${x0} ${Y(0.25)}H${x0 + w}`} stroke={AMP} strokeWidth={0.5} strokeDasharray="1 1" opacity={enter(t, b.run - 0.2, 0.4)} />
        <path d={`M${x0} ${Y(0.5)}H${x0 + w}`} stroke={LINE} strokeWidth={0.5} opacity={on} />
        <Draw d={d} p={glide(t, b.kick - 0.5, 0, 1, 1.6)} stroke={POWER} strokeWidth={0.7} />
      </Svg>
      <T x={x0 + w} y={Y(0.25) + 3.2} size={2.8} anchor="end" color={AMP} o={enter(t, b.run - 0.2, 0.4)} className="tabular">
        工作 0.25 A
      </T>
      <T x={x0 + w} y={Y(0.5) - 2.8} size={2.6} anchor="end" color={MUTED} o={on} className="tabular">
        升压芯片只给 0.5 A
      </T>
      <T x={x0 + 18} y={Y(1.25)} size={4} weight={600} anchor="start" color={POWER} o={kick} className="tabular">
        起动 1.25 A
      </T>
    </>
  )
}

function Gate({ t, b }: Shot) {
  const X = (v: number) => 14 + (v / 5) * 72
  const on = enter(t, b.gate, 0.5)
  const at = keys(t, [
    [b.v33 - 0.2, 0],
    [b.v33 + 0.7, 3.3],
  ])
  const band = enter(t, b.vth - 1, 0.6)
  return (
    <>
      <Svg>
        <path d="M14 34H88" strokeWidth={0.45} opacity={on} />
        {[0, 1, 2, 3, 4, 5].map((v) => (
          <path key={v} d={`M${X(v)} 34v1.4`} strokeWidth={0.4} opacity={on} />
        ))}
        <rect x={X(2)} y={24} width={X(4) - X(2)} height={10} fill={POWER} fillOpacity={0.22 * band} stroke="none" />
        <path d={`M${X(2)} 24V34M${X(4)} 24V34`} stroke={POWER} strokeWidth={0.5} opacity={band} />
        <path d={`M${X(at)} 16V34`} stroke={VOLT} strokeWidth={0.8} opacity={on} />
      </Svg>
      {[0, 1, 2, 3, 4, 5].map((v) => (
        <T key={v} x={X(v)} y={38.5} size={2.4} color={MUTED} o={on} className="tabular">
          {v}
        </T>
      ))}
      <T x={X(at)} y={12.5} size={3.6} weight={600} color={VOLT} o={on} className="tabular">
        {at.toFixed(1)} V
      </T>
      <T x={X(3)} y={46} size={3.2} weight={600} color={POWER} o={band} className="tabular">
        阈值 2–4 V，开不开全看运气
      </T>
    </>
  )
}

function Fine({ t, b }: Shot) {
  const cols: [number, string, React.ReactNode][] = [
    [b.d, "续流二极管", <Diode key="d" x={0} y={0} rot={270} variant="schottky" />],
    [b.r, "分压", <Resistor key="r" x={0} y={0} rot={90} />],
    [b.c, "去耦", <Capacitor key="c" x={0} y={0} rot={90} />],
  ]
  return (
    <>
      <T x={50} y={6} size={3} color={MUTED} o={enter(t, b.ok, 0.4)}>
        站得住的三条
      </T>
      <Svg>
        {cols.map(([at, name, part], i) => (
          <g key={name} opacity={enter(t, at - 0.1, 0.4)}>
            <Sym x={22 + i * 28} y={21} scale={0.34}>
              {part}
            </Sym>
          </g>
        ))}
        {cols.map(([at, name], i) => (
          <Check key={name} x={22 + i * 28} y={45} r={2.6} p={clamp01((t - at - 0.4) / 0.4)} />
        ))}
      </Svg>
      {cols.map(([at, name], i) => (
        <T key={name} x={22 + i * 28} y={37} size={3.2} weight={600} o={enter(t, at - 0.1, 0.4)}>
          {name}
        </T>
      ))}
    </>
  )
}

function Ask({ t, b, still }: StageProps) {
  const rows: [number, string][] = [
    [b.worst, "最坏是多少？"],
    [b.line, "手册哪一行？"],
    [b.gap, "还有什么没写？"],
  ]
  return (
    <>
      <T x={50} y={6.5} size={3} color={MUTED} o={enter(t, b.ask, 0.4)}>
        每一条，问三句
      </T>
      <Svg>
        {rows.map(([at], i) => (
          <g key={i} opacity={enter(t, at - 0.15, 0.3)}>
            <circle cx={30} cy={18 + i * 13} r={3.4 * (still ? 1 : Math.max(0, spring(t, at - 0.15)))} fill={VOLT} fillOpacity={0.16} stroke={VOLT} strokeWidth={0.5} />
          </g>
        ))}
      </Svg>
      {rows.map(([at, text], i) => (
        <React.Fragment key={text}>
          <T x={30} y={18 + i * 13} size={3.4} weight={600} color={VOLT} o={enter(t, at - 0.15, 0.3)}>
            {i + 1}
          </T>
          <T x={38} y={18 + i * 13} size={4.8} weight={600} anchor="start" o={enter(t, at - 0.1, 0.4)}>
            {text}
          </T>
        </React.Fragment>
      ))}
    </>
  )
}

export const film: FilmDef = { title: "审一份 AI 给的电路", audio, timing, poster: 6.2, Stage }

export default function ReviewFilm() {
  return <FilmPlayer film={film} />
}
