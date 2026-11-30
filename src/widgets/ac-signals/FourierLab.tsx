import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Button, ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, Segmented, SliderField, Solid, TAU, Tex, ViewToggle, dbV, formatSI, lazySolid, percent, sig, trace, useWidth, type LabView } from "@/lab"
import type { FourierView } from "./Fourier3D"

/** The harmonics laid out along a frequency axis, as a 3D view: its own chunk with three.js, fetched only when asked for. */
const Fourier3D = lazySolid(() => import("./Fourier3D"))

type Shape = "square" | "saw" | "triangle"
type Scale = "linear" | "db"

const MAX_N = 30
const SAMPLES = 800
/** The readouts quote frequencies for a 1 kHz fundamental. */
const F0 = 1000

/** Fourier sine coefficient of the n-th harmonic, for a wave that swings between −1 and +1. */
function coeff(shape: Shape, n: number): number {
  const odd = n % 2 === 1
  if (shape === "square") return odd ? 4 / (Math.PI * n) : 0
  if (shape === "saw") return ((odd ? 1 : -1) * 2) / (Math.PI * n)
  return odd ? (((n - 1) / 2) % 2 === 0 ? 1 : -1) * (8 / (Math.PI * Math.PI * n * n)) : 0
}

/** Two periods of the ideal wave as corner points. */
const IDEAL: Record<Shape, [number, number][]> = {
  square: [
    [0, 1],
    [0.5, 1],
    [0.5, -1],
    [1, -1],
    [1, 1],
    [1.5, 1],
    [1.5, -1],
    [2, -1],
  ],
  saw: [
    [0, 0],
    [0.5, 1],
    [0.5, -1],
    [1.5, 1],
    [1.5, -1],
    [2, 0],
  ],
  triangle: [
    [0, 0],
    [0.25, 1],
    [0.75, -1],
    [1.25, 1],
    [1.75, -1],
    [2, 0],
  ],
}
/** Mean square of the ideal wave (Parseval: each harmonic of amplitude b carries b²/2 of it). */
const MEAN_SQUARE: Record<Shape, number> = { square: 1, saw: 1 / 3, triangle: 1 / 3 }

const COPY = {
  zh: {
    added: "已叠加的谐波",
    notYet: "还没加进来的",
    barsAria: "各次谐波幅度的柱状图",
    harmonicAxis: "谐波次数 n（频率 = n × 基波频率）",
    ampDb: "谐波幅度 (dB，波形峰值为 0 dB)",
    ampLinear: "谐波幅度（波形峰值为 1）",
    bar: (n: number, a: string) => `第 ${n} 次谐波，幅度 ${a}`,
    keptTo: (n: number) => `保留到第 ${n} 次`,
    names: { square: "方波", saw: "锯齿波", triangle: "三角波" } as Record<Shape, string>,
    listShort: (ns: number[]) => `第 ${ns.join("、")} 次`,
    listLong: (first: number[], last: number) => `第 ${first.join("、")} … ${last} 次`,
    squareOne: (four: React.ReactNode) => (
      <>
        只有基波：一个幅度约 1.27（{four}）的正弦波。它和方波频率相同，但一点棱角都没有。
      </>
    ),
    squareFew: (last: number) => `加到第 ${last} 次谐波：边沿变陡了，平顶还在起伏。方波只有奇次谐波，偶数那几格是空的。`,
    squareMany: (last: number) => `加到第 ${last} 次谐波：已经很像方波。跳变两侧的小尖峰大约是跳变高度的 9%，谐波再多它也不会消失，只会变窄。`,
    sawOne: (falloff: React.ReactNode) => (
      <>
        只有基波。锯齿波的奇次、偶次谐波都有，幅度按 {falloff} 递减。
      </>
    ),
    sawFew: (last: number) => `加到第 ${last} 次谐波：斜坡成形了，但跳变的地方还很圆。跳变越陡，需要的高次谐波越多。`,
    sawMany: (last: number) => `加到第 ${last} 次谐波：斜坡已经很直。和方波一样，跳变两侧的小尖峰不会随着谐波增多而消失。`,
    triangleOne: (error: string, falloff: React.ReactNode) => (
      <>
        只用基波就很像三角波了，差距只有 {error}。三角波没有跳变，谐波按 {falloff} 衰减，高次谐波非常弱。
      </>
    ),
    triangleMore: (last: number, error: string) => `加到第 ${last} 次谐波，差距只剩 ${error}。三角波只有尖角、没有跳变，几个谐波就够了。`,
    title: "用正弦波拼出一个波形",
    hint: "把谐波一个一个加进来，看上图的合成波形怎样逼近理想波形，下图的频谱里哪些柱子被点亮。",
    xLabel: "时间 (周期)",
    yLabel: "电压 (V)",
    ideal: (name: string) => `理想的${name}`,
    sum: (n: number) => `${n} 个正弦波之和`,
    target: "目标波形",
    square: "方波",
    saw: "锯齿波",
    triangle: "三角波",
    upTo: "保留到第几次谐波",
    nth: (v: number) => `第 ${v} 次`,
    axis: "频谱的纵轴",
    linear: "线性",
    db: "分贝",
    addedLabel: "已叠加",
    sines: (n: number) => `${n} 个正弦波`,
    highest: "最高频率成分",
    highestSub: "基波按 1 kHz 算",
    error: "和理想波形的差距",
    errorSub: "均方根误差",
    views: "视角",
    timeView: "时域",
    angleView: "斜看",
    frequencyView: "频域",
    solidCaption: "正面看是叠加出的波形。转到侧面，每个正弦波缩成一根竖线，幅度越大线越长：这就是频谱。",
  },
  en: {
    added: "Harmonics added",
    notYet: "Not added yet",
    barsAria: "Bar chart of the amplitude of each harmonic",
    harmonicAxis: "Harmonic n (frequency = n × fundamental)",
    ampDb: "Harmonic amplitude (dB, wave peak = 0 dB)",
    ampLinear: "Harmonic amplitude (wave peak = 1)",
    bar: (n: number, a: string) => `Harmonic ${n}, amplitude ${a}`,
    keptTo: (n: number) => `Up to n = ${n}`,
    names: { square: "square wave", saw: "sawtooth wave", triangle: "triangle wave" },
    listShort: (ns: number[]) => `n = ${ns.join(", ")}`,
    listLong: (first: number[], last: number) => `n = ${first.join(", ")} … ${last}`,
    squareOne: (four: React.ReactNode) => (
      <>
        Only the fundamental: a sine wave with an amplitude of about 1.27 ({four}). It has the same frequency as the square wave, but not a single corner.
      </>
    ),
    squareFew: (last: number) => `Up to harmonic ${last}: the edges are steeper, but the flat top still ripples. A square wave has only odd harmonics, so the even slots are empty.`,
    squareMany: (last: number) => `Up to harmonic ${last}: it already looks a lot like a square wave. The small spikes on either side of each jump are about 9% of the jump height; more harmonics make them narrower but never make them go away.`,
    sawOne: (falloff: React.ReactNode) => (
      <>
        Only the fundamental. A sawtooth wave has both odd and even harmonics, falling off as {falloff}.
      </>
    ),
    sawFew: (last: number) => `Up to harmonic ${last}: the ramp has taken shape, but the jump is still rounded. The steeper the jump, the more high harmonics it takes.`,
    sawMany: (last: number) => `Up to harmonic ${last}: the ramp is already straight. As with the square wave, the small spikes on either side of the jump don't go away as you add harmonics.`,
    triangleOne: (error: string, falloff: React.ReactNode) => (
      <>
        The fundamental alone already looks a lot like a triangle wave: it's only {error} off. A triangle wave has no jumps, so its harmonics fall off as {falloff} and the high ones are very weak.
      </>
    ),
    triangleMore: (last: number, error: string) => `Up to harmonic ${last}, it's only ${error} off. A triangle wave has corners but no jumps, so a few harmonics are enough.`,
    title: "Build a waveform from sine waves",
    hint: "Add the harmonics one at a time and watch the sum in the top graph close in on the ideal waveform, and which bars light up in the spectrum below.",
    xLabel: "Time (periods)",
    yLabel: "Voltage (V)",
    ideal: (name: string) => `Ideal ${name}`,
    sum: (n: number) => (n === 1 ? "1 sine wave" : `Sum of ${n} sine waves`),
    target: "Target waveform",
    square: "Square",
    saw: "Sawtooth",
    triangle: "Triangle",
    upTo: "Harmonics kept up to",
    nth: (v: number) => `n = ${v}`,
    axis: "Spectrum scale",
    linear: "Linear",
    db: "Decibels",
    addedLabel: "Added",
    sines: (n: number) => (n === 1 ? "1 sine wave" : `${n} sine waves`),
    highest: "Highest frequency",
    highestSub: "For a 1 kHz fundamental",
    error: "Difference from the ideal",
    errorSub: "RMS error",
    views: "Viewpoint",
    timeView: "Time",
    angleView: "Angle",
    frequencyView: "Frequency",
    solidCaption: "From the front you see the waveform they add up to. Turn to the side and each sine wave shrinks to a vertical line, longer for a bigger amplitude: that's the spectrum.",
  },
}

/** The spectrum: one bar per harmonic. Harmonics above `upTo` are drawn faint: they are not in the sum. */
function SpectrumBars({ amps, upTo, scale }: { amps: number[]; upTo: number; scale: Scale }) {
  const t = useCopy(COPY)
  const [ref, width] = useWidth<HTMLDivElement>(640)
  const height = 210
  const m = { l: 44, r: 14, t: 26, b: 42 }
  const pw = Math.max(40, width - m.l - m.r)
  const ph = height - m.t - m.b
  const slot = pw / MAX_N
  const barW = Math.max(2, slot * 0.62)
  const db = scale === "db"
  // linear: 0 … 1.4 × the wave's peak; dB: −60 … +5 dB relative to that peak
  const lo = db ? -60 : 0
  const hi = db ? 5 : 1.4
  const yOf = (v: number) => m.t + (1 - (v - lo) / (hi - lo)) * ph
  const base = m.t + ph
  const yTicks = db ? [-60, -40, -20, 0] : [0, 0.5, 1]
  const xTicks = [1, 5, 10, 15, 20, 25, 30]
  const cutX = m.l + upTo * slot
  const cutLeft = cutX > m.l + pw - 100
  return (
    <div ref={ref} className="w-full min-w-0">
      <div className="mb-1 flex min-h-5 flex-wrap items-center gap-x-4 gap-y-1 text-caption text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <svg aria-hidden width="10" height="10" className="shrink-0">
            <rect width="10" height="10" rx="2" fill={trace.voltage} />
          </svg>
          {t.added}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <svg aria-hidden width="10" height="10" className="shrink-0">
            <rect width="10" height="10" rx="2" fill="var(--input)" />
          </svg>
          {t.notYet}
        </span>
      </div>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={t.barsAria} className="block max-w-full select-none">
        <g stroke="var(--border)" strokeWidth="1">
          {yTicks.map((v) => (
            <line key={v} x1={m.l} x2={m.l + pw} y1={yOf(v)} y2={yOf(v)} />
          ))}
        </g>
        <rect x={m.l} y={m.t} width={pw} height={ph} fill="none" stroke="var(--input)" strokeWidth="1" />
        <g className="tabular fill-faint-foreground text-caption">
          {xTicks.map((n) => (
            <text key={n} x={m.l + (n - 0.5) * slot} y={base + 16} textAnchor="middle">
              {n}
            </text>
          ))}
          {yTicks.map((v) => (
            <text key={v} x={m.l - 6} y={yOf(v) + 4} textAnchor="end">
              {sig(v)}
            </text>
          ))}
          <text x={m.l + pw / 2} y={height - 6} textAnchor="middle">
            {t.harmonicAxis}
          </text>
          <text x={4} y={14} textAnchor="start">
            {db ? t.ampDb : t.ampLinear}
          </text>
        </g>
        {amps.map((a, k) => {
          const n = k + 1
          const v = db ? (a > 0 ? dbV(a) : -Infinity) : a
          if (!(v > lo)) return null
          const top = yOf(Math.min(v, hi))
          return (
            <rect key={n} x={m.l + (n - 0.5) * slot - barW / 2} y={top} width={barW} height={base - top} rx={Math.min(2, barW / 2)} fill={n <= upTo ? trace.voltage : "var(--input)"}>
              <title>{t.bar(n, sig(a, 3))}</title>
            </rect>
          )
        })}
        <line x1={cutX} x2={cutX} y1={m.t} y2={base} stroke="var(--faint-foreground)" strokeWidth="1.25" strokeDasharray="4 4" />
        <text x={cutX + (cutLeft ? -6 : 6)} y={m.t + 14} textAnchor={cutLeft ? "end" : "start"} className="tabular fill-faint-foreground text-caption">
          {t.keptTo(upTo)}
        </text>
      </svg>
    </div>
  )
}

/** Build a square, sawtooth or triangle wave out of sine waves, one harmonic at a time, and watch its spectrum. */
export function FourierLab() {
  const t = useCopy(COPY)
  const [shape, setShape] = React.useState<Shape>("square")
  const [upTo, setUpTo] = React.useState(5)
  const [scale, setScale] = React.useState<Scale>("linear")
  const [view, setView] = React.useState<LabView>("flat")
  const [look, setLook] = React.useState<{ view: FourierView; at: number }>()

  const amps = React.useMemo(() => Array.from({ length: MAX_N }, (_, k) => Math.abs(coeff(shape, k + 1))), [shape])
  const synth = React.useMemo(() => {
    const pts: [number, number][] = []
    for (let k = 0; k <= SAMPLES; k++) {
      const x = (2 * k) / SAMPLES // time in periods
      let y = 0
      for (let n = 1; n <= upTo; n++) {
        const b = coeff(shape, n)
        if (b !== 0) y += b * Math.sin(TAU * n * x)
      }
      pts.push([x, y])
    }
    return pts
  }, [shape, upTo])

  // which harmonics are actually in the sum (a square wave has no even ones)
  const included = amps.map((a, k) => (a > 0 && k < upTo ? k + 1 : 0)).filter((n) => n > 0)
  // the same harmonics with their signs, for the 3D view
  const terms = React.useMemo(
    () =>
      Array.from({ length: upTo }, (_, k): [number, number] => [k + 1, coeff(shape, k + 1)]).filter(([, b]) => b !== 0),
    [shape, upTo],
  )
  const last = included[included.length - 1]
  const power = included.reduce((sum, n) => sum + amps[n - 1] ** 2 / 2, 0)
  const error = Math.sqrt(Math.max(0, MEAN_SQUARE[shape] - power) / MEAN_SQUARE[shape])
  const listed = included.length <= 4 ? t.listShort(included) : t.listLong(included.slice(0, 3), last)

  let note: React.ReactNode
  if (shape === "square") {
    if (included.length === 1)
      note = t.squareOne(<Tex>{String.raw`4/\pi`}</Tex>)
    else if (last < 10) note = t.squareFew(last)
    else note = t.squareMany(last)
  } else if (shape === "saw") {
    if (included.length === 1)
      note = t.sawOne(<Tex>{"1/n"}</Tex>)
    else if (last < 10) note = t.sawFew(last)
    else note = t.sawMany(last)
  } else {
    if (included.length === 1)
      note = t.triangleOne(percent(error), <Tex>{"1/n^2"}</Tex>)
    else note = t.triangleMore(last, percent(error, 1))
  }

  const flat = (
    <div>
      <Plot
        height={230}
        x={{ min: 0, max: 2, label: t.xLabel, ticks: [0, 0.5, 1, 1.5, 2] }}
        y={{ min: -1.5, max: 1.5, label: t.yLabel, ticks: [-1, 0, 1] }}
        series={[
          { points: IDEAL[shape], label: t.ideal(t.names[shape]), color: trace.ref, dashed: true },
          { points: synth, label: t.sum(included.length), color: trace.voltage },
        ]}
      />
      <div className="mt-4">
        <SpectrumBars amps={amps} upTo={upTo} scale={scale} />
      </div>
    </div>
  )

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      actions={<ViewToggle value={view} onChange={(v) => (setView(v), setLook(undefined))} preload={Fourier3D.preload} />}
      onReset={() => {
        setShape("square")
        setUpTo(5)
        setScale("linear")
      }}
    >
      <LabStage>
        {view === "solid" ? (
          <Solid flat={flat}>
            <figure>
              <Fourier3D terms={terms} ideal={IDEAL[shape]} look={look} />
              <div role="group" aria-label={t.views} className="mt-2 flex justify-center gap-2">
                {(["time", "angle", "frequency"] as const).map((v) => (
                  <Button key={v} size="sm" onClick={() => setLook({ view: v, at: Date.now() })}>
                    {{ time: t.timeView, angle: t.angleView, frequency: t.frequencyView }[v]}
                  </Button>
                ))}
              </div>
              <figcaption className="mx-auto mt-2 max-w-[520px] text-center text-caption text-muted-foreground">{t.solidCaption}</figcaption>
            </figure>
          </Solid>
        ) : (
          flat
        )}
      </LabStage>
      <LabControls columns={3}>
        <ControlField label={t.target}>
          <Segmented
            aria-label={t.target}
            value={shape}
            onValueChange={setShape}
            options={[
              { value: "square", label: t.square },
              { value: "saw", label: t.saw },
              { value: "triangle", label: t.triangle },
            ]}
          />
        </ControlField>
        <SliderField label={t.upTo} value={upTo} onChange={setUpTo} min={1} max={MAX_N} step={1} format={t.nth} color={trace.voltage} />
        <ControlField label={t.axis}>
          <Segmented
            aria-label={t.axis}
            value={scale}
            onValueChange={setScale}
            options={[
              { value: "linear", label: t.linear },
              { value: "db", label: t.db },
            ]}
          />
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={t.addedLabel} value={t.sines(included.length)} sub={listed} color={trace.voltage} />
        <Readout label={t.highest} value={formatSI(last * F0, "Hz")} sub={t.highestSub} />
        <Readout label={t.error} value={percent(error, 1)} sub={t.errorSub} />
      </LabReadouts>
      <LabNote>{note}</LabNote>
    </Lab>
  )
}
