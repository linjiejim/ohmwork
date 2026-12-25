import * as React from "react"
import { Coil, Contact } from "@/lab/schematic"
import { FilmPlayer } from "../../FilmPlayer"
import { Scene, Svg, Sym, T, enter, span, type FilmDef, type StageProps } from "../../kit"
import { Dots, Outro, area, makeRise } from "../../motors/shared"
import { AMP, FG, LINE, MUTED, VOLT } from "../shared"
import timing from "./timing.json"
import audio from "./audio.mp3"

/*
 * 按钮与交流接触器, ~62 s. One pair of loops stays on the stage from the second line to the seventh; the script presses
 * and releases, and what is closed follows from the same rule as the lesson's lab (coil = power · not stop · (start or seal)).
 *   title: a conveyor that keeps going → the two loops → jog → the seal-in branch → stop → a power cut
 *   → the five letters with their symbols → "try it below".
 */

interface State {
  power: boolean
  start: boolean
  stop: boolean
  seal: boolean
  coil: boolean
}

/** What the script does to the circuit, in order. */
const script = (b: Record<string, number>): [number, Partial<Omit<State, "coil">>][] => [
  [b.go1, { start: true }],
  [b.rel, { start: false }],
  [b.par, { seal: true }],
  [b.par + 0.7, { start: true }],
  [b.go2, { start: false }],
  [b.all, { stop: true }],
  [b.all + 1.1, { stop: false }],
  // running again before the lights go out
  [b.outage - 0.75, { start: true }],
  [b.outage - 0.25, { start: false }],
  [b.off, { power: false }],
  [b.back, { power: true }],
  [b.again, { start: true }],
  [b.again + 0.8, { start: false }],
]

function stateAt(t: number, b: Record<string, number>): State {
  let s: State = { power: true, start: false, stop: false, seal: false, coil: false }
  for (const [at, change] of script(b)) {
    if (t < at) break
    const next = { ...s, ...change }
    next.coil = next.power && !next.stop && (next.start || (next.seal && s.coil))
    s = next
  }
  return s
}

function Stage({ t, b, still }: StageProps) {
  const rise = makeRise(t, still)
  const sc = (a: number, z: number) => span(t, a - 0.3, z - 0.15, 0.3, 0.3)
  return (
    <>
      <Scene o={span(t, 0.25, b.loops - 0.15, 0.4, 0.3)}>
        <T x={50} y={9} size={6.2} weight={600} o={enter(t, 0.3, 0.6)} dy={rise(0.3)}>
          按钮与交流接触器
        </T>
        <Belt t={t} b={b} still={still} />
      </Scene>
      <Scene o={sc(b.loops, b.letters)}>
        <Loops t={t} b={b} still={still} />
      </Scene>
      <Scene o={span(t, b.letters - 0.3, b.outro - 0.6, 0.3, 0.3)}>
        <Letters t={t} b={b} />
      </Scene>
      <Outro t={t} from={b.outro} at={b.go} still={still}>
        先认实物，再试点动和自保持
      </Outro>
    </>
  )
}

function Belt({ t, b, still }: StageProps) {
  const on = enter(t, 0.7, 0.5)
  const run = still ? 0 : area(t, [[b.press, 0], [b.press + 0.4, 9], [b.loops, 9]])
  const down = t > b.press && t < b.rel0
  return (
    <>
      <Svg>
        <g opacity={on}>
          <rect x={36} y={30} width={52} height={7} rx={3.5} strokeWidth={0.5} />
          {[39.5, 62, 84.5].map((x) => (
            <g key={x} transform={`translate(${x} 33.5) rotate(${run * 16})`}>
              <circle r={2.4} strokeWidth={0.4} />
              <path d="M0 0V-2.4" strokeWidth={0.4} />
            </g>
          ))}
          {[0, 1, 2].map((i) => {
            const x = 40 + ((run + i * 15) % 45)
            return <rect key={i} x={x} y={23.6} width={6} height={6} rx={0.6} fill={VOLT} fillOpacity={0.55} stroke="none" />
          })}
          <rect x={13} y={32} width={14} height={8} rx={1} strokeWidth={0.45} />
          <rect x={15.5} y={down ? 30 : 27.4} width={9} height={4.6} rx={1.2} fill={AMP} fillOpacity={0.85} stroke="none" />
        </g>
      </Svg>
      <T x={20} y={44.5} size={2.8} color={MUTED} o={on}>
        启动
      </T>
      <T x={62} y={44.5} size={3.2} weight={600} o={enter(t, b.why - 0.2, 0.4)}>
        手松了，还在转
      </T>
    </>
  )
}

/** The places on the stage: the control rung at y = 17, its seal-in branch at 29, the motor rung at 45. */
const [LEFT, RIGHT, Y1, Y2, Y3] = [12, 88, 17, 29, 45]
const [STOP, SPLIT, START, JOIN, COIL] = [27, 37, 49, 61, 75]
const HALF = 6.6

function Loops({ t, b, still }: StageProps) {
  const s = stateAt(t, b)
  // both loops are there from the first word, each comes forward as it is named
  const hint = 0.35 * enter(t, b.loops, 0.5)
  const upper = Math.max(hint, enter(t, b.up - 0.3, 0.5))
  const lower = Math.max(hint, enter(t, b.down - 0.2, 0.5))
  const branch = enter(t, b.par - 0.2, 0.4)
  const go = still ? 0 : t * 11
  const wire = (points: [number, number][], live: boolean) => (
    <path d={`M${points.map((p) => p.join(" ")).join("L")}`} stroke={live ? AMP : FG} strokeWidth={live ? 0.65 : 0.4} />
  )
  // which way the coil's current gets past the fork
  const viaStart = s.coil && s.start
  const viaAux = s.coil && s.seal
  const part = (x: number, y: number, live: boolean, child: React.ReactNode) => (
    <g style={live ? { color: AMP } : undefined}>
      <Sym x={x} y={y} scale={HALF / 30}>
        {child}
      </Sym>
    </g>
  )
  const turn = still
    ? 0
    : area(
        t,
        script(b).flatMap(([at]) => {
          const [before, after] = [stateAt(at - 0.01, b).coil, stateAt(at + 0.01, b).coil]
          return [
            [at, before ? 420 : 0],
            [at + 0.25, after ? 420 : 0],
          ] as [number, number][]
        }),
      )
  const pressed = (on: boolean) => (on ? { color: VOLT, weight: 600 as const } : { color: MUTED })
  return (
    <>
      <Svg>
        <g opacity={upper}>
          {wire([[LEFT, Y1], [STOP - HALF, Y1]], s.coil)}
          {wire([[STOP + HALF, Y1], [SPLIT, Y1]], s.coil)}
          {wire([[SPLIT, Y1], [START - HALF, Y1]], viaStart)}
          {wire([[START + HALF, Y1], [JOIN, Y1]], viaStart)}
          {wire([[JOIN, Y1], [COIL - HALF, Y1]], s.coil)}
          {wire([[COIL + HALF, Y1], [RIGHT, Y1]], s.coil)}
          {part(STOP, Y1, s.coil, <Contact type="nc" by="button" x={0} y={0} actuated={s.stop} />)}
          {part(START, Y1, viaStart, <Contact by="button" x={0} y={0} actuated={s.start} />)}
          {part(COIL, Y1, s.coil, <Coil x={0} y={0} />)}
          <path d={`M${LEFT} ${Y1 - 5}V${Y1 + 5}M${RIGHT} ${Y1 - 5}V${Y1 + 5}`} strokeWidth={0.7} opacity={s.power ? 1 : 0.25} />
        </g>
        <g opacity={branch}>
          {wire([[SPLIT, Y1], [SPLIT, Y2], [START - HALF, Y2]], viaAux)}
          {wire([[START + HALF, Y2], [JOIN, Y2], [JOIN, Y1]], viaAux)}
          <circle cx={SPLIT} cy={Y1} r={0.75} fill={FG} stroke="none" />
          <circle cx={JOIN} cy={Y1} r={0.75} fill={FG} stroke="none" />
        </g>
        {/* until it is wired across Start, the auxiliary contact hangs there on its own */}
        <g opacity={Math.max(branch, 0.55 * enter(t, b.aux - 0.3, 0.4))}>{part(START, Y2, viaAux, <Contact x={0} y={0} actuated={s.coil} />)}</g>
        <g opacity={lower}>
          {wire([[LEFT, Y3], [START - HALF, Y3]], s.coil)}
          {wire([[START + HALF, Y3], [COIL - 4, Y3]], s.coil)}
          {wire([[COIL + 4, Y3], [RIGHT, Y3]], s.coil)}
          {part(START, Y3, s.coil, <Contact by="main" x={0} y={0} actuated={s.coil} />)}
          <circle cx={COIL} cy={Y3} r={4} fill="var(--background)" stroke={s.coil ? AMP : FG} strokeWidth={0.5} />
          <path d={`M${COIL} ${Y3 - 1.6}V${Y3 - 3.4}M${COIL} ${Y3 + 1.6}V${Y3 + 3.4}`} transform={`rotate(${turn.toFixed(1)} ${COIL} ${Y3})`} strokeWidth={0.6} />
          <path d={`M${LEFT} ${Y3 - 5}V${Y3 + 5}M${RIGHT} ${Y3 - 5}V${Y3 + 5}`} strokeWidth={0.7} />
        </g>
        {/* one device: the coil, the auxiliary and the main contact move together */}
        <g opacity={0.8 * enter(t, b.km - 0.2, 0.4)}>
          <path d={`M${COIL} ${Y1 + 3.4}V${Y2 + 6}H${START}V${Y3 - 3.4}`} stroke={MUTED} strokeWidth={0.35} strokeDasharray="0.9 0.9" />
        </g>
        <Dots points={[[LEFT, Y1], [SPLIT, Y1]]} phase={go} o={s.coil ? 1 : 0} />
        <Dots points={[[SPLIT, Y1], [JOIN, Y1]]} phase={go} o={viaStart ? 1 : 0} />
        <Dots points={[[SPLIT, Y1], [SPLIT, Y2], [JOIN, Y2], [JOIN, Y1]]} phase={go} o={viaAux ? 1 : 0} />
        <Dots points={[[JOIN, Y1], [RIGHT, Y1]]} phase={go} o={s.coil ? 1 : 0} />
      </Svg>
      <T x={7} y={Y1} size={2.6} color={s.power ? VOLT : MUTED} o={upper} className="tabular">
        {s.power ? "24 V" : "0 V"}
      </T>
      <T x={STOP} y={8.4} size={2.8} o={upper} {...pressed(s.stop)}>
        停止
      </T>
      <T x={START} y={8.4} size={2.8} o={upper} {...pressed(s.start)}>
        启动
      </T>
      <T x={COIL} y={11} size={2.8} weight={600} color={s.coil ? AMP : undefined} o={upper}>
        KM 线圈
      </T>
      <T x={START} y={Y2 - 5.4} size={2.6} color={MUTED} o={enter(t, b.aux - 0.2, 0.4)}>
        KM 辅助触点
      </T>
      <T x={START} y={Y3 + 6} size={2.6} color={MUTED} o={enter(t, b.main - 0.2, 0.4)}>
        KM 主触点
      </T>
      <T x={COIL} y={Y3 + 7} size={2.6} color={MUTED} o={lower}>
        电机
      </T>
      <T x={22} y={Y2 + 4} size={4} weight={600} color={AMP} o={span(t, b.name - 0.1, b.stop - 0.2, 0.3, 0.3)}>
        自保持
      </T>
      <T x={22} y={Y2 + 4} size={4} weight={600} o={span(t, b.jog, b.seal - 0.2, 0.3, 0.3)}>
        点动
      </T>
      <T x={22} y={Y2 + 4} size={3} color={MUTED} o={span(t, b.back, b.again - 0.1, 0.3, 0.2)}>
        来电了，没人按
      </T>
    </>
  )
}

const CODES: [string, string, string, (o: boolean) => React.ReactNode][] = [
  ["sb", "SB", "按钮", (on) => <Contact by="button" x={0} y={0} actuated={on} />],
  ["sq", "SQ", "行程开关", (on) => <Contact by="limit" x={0} y={0} actuated={on} />],
  ["ka", "KA", "中间继电器", () => <Coil x={0} y={0} />],
  ["km2", "KM", "接触器", (on) => <Contact by="main" x={0} y={0} actuated={on} />],
  ["qs", "QS", "刀开关", (on) => <Contact by="knife" x={0} y={0} actuated={on} />],
]

function Letters({ t, b }: Pick<StageProps, "t" | "b">) {
  return (
    <>
      <Svg>
        <path d="M8 38H92" stroke={LINE} strokeWidth={0.3} opacity={enter(t, b.letters, 0.4)} />
        {CODES.map(([beat, code, , draw], i) => (
          <g key={code} opacity={enter(t, b[beat] - 0.15, 0.4)}>
            <Sym x={14 + i * 18} y={30} scale={0.23}>
              {draw(t > b[beat] + 0.6)}
            </Sym>
          </g>
        ))}
      </Svg>
      {CODES.map(([beat, code, name], i) => (
        <React.Fragment key={code}>
          <T x={14 + i * 18} y={15} size={5.4} weight={600} color={VOLT} o={enter(t, b[beat] - 0.15, 0.4)}>
            {code}
          </T>
          <T x={14 + i * 18} y={43} size={2.9} weight={600} o={enter(t, b[beat] - 0.1, 0.4)}>
            {name}
          </T>
        </React.Fragment>
      ))}
      <T x={50} y={5.5} size={2.8} color={MUTED} o={enter(t, b.letters, 0.4)}>
        代号
      </T>
    </>
  )
}

export const film: FilmDef = { title: "按钮与交流接触器", audio, timing, poster: 3.4, Stage }

export default function ContactorFilm() {
  return <FilmPlayer film={film} />
}
