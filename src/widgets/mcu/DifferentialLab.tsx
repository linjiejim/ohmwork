import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Button, ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, SliderField, fixed, trace } from "@/lab"
import { smoothNoise } from "./shared"

/** The bits being sent, one after another. */
const BITS = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 0, 1, 0, 1] as const
/** Waveform samples per bit. */
const SPB = 20
/** Single-ended signalling: 0 V / 3.3 V, receiver threshold half way. */
const V_HIGH = 3.3
const V_TH = V_HIGH / 2
/** Differential pair: each line swings ±1 V around 2.5 V, in opposite directions, so A − B is ±2 V. */
const V_CM = 2.5
const V_SWING = 1
const FIRST_SEED = 1
const Y_AXIS = { min: -5, max: 8, ticks: [-4, 0, 4, 8] }
const X_TICKS = [0, 4, 8, 12, 16]

const COPY = {
  zh: {
    errors: (single: number, diff: number) => `单端：噪声把 ${single} 位推过了 1.65 V 的门限，读错了（红点）。差分：同样的噪声同时加在 A 和 B 上，一相减就消掉，${diff === 0 ? "一位没错" : `错了 ${diff} 位`}。`,
    lucky: (amp: string) => `噪声峰值 ${amp} V，已经大到能越过单端的门限，只是这一组恰好没碰上采样时刻。换一组噪声再看。`,
    clean: (amp: string) => `噪声峰值 ${amp} V，还够不着单端信号的门限（高、低电平离门限各 1.65 V），两种方式都没读错。继续加大。`,
    title: "单端信号和差分信号",
    hint: "两种方式传同样的 16 位，线上叠加同样的噪声。加大噪声，看谁先出错。",
    singleAxis: "单端：一根信号线对地的电压 (V)",
    signal: "信号 + 噪声",
    threshold: "判决门限 1.65 V",
    singleAria: "单端信号叠加噪声后的波形",
    time: "时间 (位)",
    diffAxis: "差分：两根线各自的电压，以及它们的差 (V)",
    diff: "A − B（接收端只看它）",
    diffAria: "差分对 A、B 叠加同样噪声后的波形，以及 A 减 B",
    sent: "发送",
    singleRx: "单端收到",
    diffRx: "差分收到",
    amp: "共模噪声幅度（峰值）",
    noise: "噪声",
    reseed: "换一组噪声",
    singleErrors: "单端误码",
    diffErrors: "差分误码",
    bits: (n: number, total: number) => `${n} / ${total} 位`,
    diffVoltage: "差分电压 A − B",
    steady: "不随噪声变化",
  },
  en: {
    errors: (single: number, diff: number) => `Single-ended: the noise pushes ${single} ${single === 1 ? "bit" : "bits"} across the 1.65 V threshold and ${single === 1 ? "it's" : "they're"} misread (red dots). Differential: the same noise lands on A and B alike and cancels out in the difference, so ${diff === 0 ? "not one bit is wrong" : `${diff} ${diff === 1 ? "bit is" : "bits are"} wrong`}.`,
    lucky: (amp: string) => `The noise peaks at ${amp} V, already large enough to cross the single-ended threshold; this set just happens to miss the sampling instants. Try another set of noise.`,
    clean: (amp: string) => `The noise peaks at ${amp} V, not yet enough to reach the single-ended threshold (the high and low levels are each 1.65 V from it), so neither method misreads. Keep turning it up.`,
    title: "Single-ended and differential signals",
    hint: "Both methods send the same 16 bits with the same noise added on the line. Turn up the noise and see which one fails first.",
    singleAxis: "Single-ended: one wire's voltage to ground (V)",
    signal: "Signal + noise",
    threshold: "1.65 V threshold",
    singleAria: "Single-ended signal with noise added",
    time: "Time (bits)",
    diffAxis: "Differential: each wire and their difference (V)",
    diff: "A − B (all the receiver looks at)",
    diffAria: "Differential pair A and B with the same noise added, and A minus B",
    sent: "Sent",
    singleRx: "Single",
    diffRx: "Differential",
    amp: "Common-mode noise (peak)",
    noise: "Noise",
    reseed: "New noise",
    singleErrors: "Single-ended errors",
    diffErrors: "Differential errors",
    bits: (n: number, total: number) => `${n} / ${total} bits`,
    diffVoltage: "Differential voltage A − B",
    steady: "Unaffected by the noise",
  },
}

/** Interference picked up along the cable, scaled so its largest excursion is exactly 1. Repeatable for a given seed. */
function noiseShape(seed: number): number[] {
  const raw: number[] = []
  for (let i = 0; i <= BITS.length * SPB; i++) {
    const t = i / SPB
    raw.push(0.6 * smoothNoise(t * 0.9, seed * 3 + 1) + 0.4 * smoothNoise(t * 2.7, seed * 3 + 2))
  }
  const peak = Math.max(...raw.map(Math.abs)) || 1
  return raw.map((v) => v / peak)
}

/** A row of received bits; the wrong ones are underlined and coloured. */
function BitRow({ label, bits }: { label: string; bits: number[] }) {
  return (
    <div className="flex items-baseline gap-3">
      <span className="w-16 shrink-0 text-caption text-muted-foreground">{label}</span>
      <span className="tabular flex flex-wrap gap-x-2 text-body font-medium">
        {[0, 4, 8, 12].map((g) => (
          <span key={g}>
            {bits.slice(g, g + 4).map((b, k) =>
              b === BITS[g + k] ? (
                <span key={k}>{b}</span>
              ) : (
                <span key={k} className="text-destructive underline decoration-2 underline-offset-4">
                  {b}
                </span>
              ),
            )}
          </span>
        ))}
      </span>
    </div>
  )
}

/**
 * The same interference on a single wire and on a differential pair. On one
 * wire it pushes bits across the threshold; on the pair it lands on both
 * lines alike and drops out of the difference.
 */
export function DifferentialLab() {
  const t = useCopy(COPY)
  const [amp, setAmp] = React.useState(2.5)
  const [seed, setSeed] = React.useState(FIRST_SEED)

  const shape = React.useMemo(() => noiseShape(seed), [seed])
  const single: [number, number][] = []
  const lineA: [number, number][] = []
  const lineB: [number, number][] = []
  const diff: [number, number][] = []
  shape.forEach((n, i) => {
    const bit = BITS[Math.min(BITS.length - 1, Math.floor(i / SPB))]
    const x = i / SPB
    const swing = bit ? V_SWING : -V_SWING
    const a = V_CM + swing + amp * n
    const b = V_CM - swing + amp * n
    single.push([x, bit * V_HIGH + amp * n])
    lineA.push([x, a])
    lineB.push([x, b])
    diff.push([x, a - b])
  })
  // both receivers look at the middle of each bit
  const centre = (k: number) => k * SPB + SPB / 2
  const singleRx = BITS.map((_, k) => (single[centre(k)][1] > V_TH ? 1 : 0))
  const diffRx = BITS.map((_, k) => (diff[centre(k)][1] > 0 ? 1 : 0))
  const singleErrors = singleRx.filter((b, k) => b !== BITS[k]).length
  const diffErrors = diffRx.filter((b, k) => b !== BITS[k]).length
  const wrong = BITS.map((_, k) => k).filter((k) => singleRx[k] !== BITS[k])

  let tone: "neutral" | "good" | "bad" = "good"
  let note: string
  if (singleErrors > 0) {
    tone = "bad"
    note = t.errors(singleErrors, diffErrors)
  } else if (amp > V_TH) {
    tone = "neutral"
    note = t.lucky(fixed(amp, 1))
  } else {
    note = t.clean(fixed(amp, 1))
  }

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setAmp(2.5)
        setSeed(FIRST_SEED)
      }}
    >
      <LabStage>
        <div className="flex flex-col gap-4">
          <Plot
            height={180}
            x={{ min: 0, max: BITS.length, ticks: X_TICKS }}
            y={{ ...Y_AXIS, label: t.singleAxis }}
            series={[{ points: single, label: t.signal, color: trace.voltage }]}
            lines={[{ y: V_TH, label: t.threshold }]}
            markers={wrong.map((k) => ({ x: k + 0.5, y: single[centre(k)][1], color: trace.power }))}
            ariaLabel={t.singleAria}
          />
          <Plot
            height={200}
            x={{ min: 0, max: BITS.length, label: t.time, ticks: X_TICKS }}
            y={{ ...Y_AXIS, label: t.diffAxis }}
            series={[
              { points: lineA, label: "A", color: trace.voltage, width: 1.5 },
              { points: lineB, label: "B", color: trace.second, width: 1.5 },
              { points: diff, label: t.diff, color: trace.good, width: 2.5 },
            ]}
            ariaLabel={t.diffAria}
          />
          <div className="flex flex-col gap-1">
            <BitRow label={t.sent} bits={[...BITS]} />
            <BitRow label={t.singleRx} bits={singleRx} />
            <BitRow label={t.diffRx} bits={diffRx} />
          </div>
        </div>
      </LabStage>
      <LabControls>
        <SliderField label={t.amp} value={amp} onChange={setAmp} min={0} max={4} step={0.1} unit="V" color={trace.power} />
        <ControlField label={t.noise}>
          <Button onClick={() => setSeed((s) => s + 1)}>{t.reseed}</Button>
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={t.singleErrors} value={t.bits(singleErrors, BITS.length)} color={trace.power} />
        <Readout label={t.diffErrors} value={t.bits(diffErrors, BITS.length)} color={trace.good} />
        <Readout label={t.diffVoltage} value="±2 V" sub={t.steady} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
