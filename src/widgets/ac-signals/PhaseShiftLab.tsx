import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, SliderField, SwitchField, TAU, formatSI, sig, trace } from "@/lab"

/** Both waves are 1 kHz, 1 V: one period is 1 ms, so the time shift is easy to read off. */
const PERIOD_MS = 1
const WINDOW_MS = 2
const N = 400

const COPY = {
  zh: {
    inPhase: "同相",
    antiPhase: "反相",
    leads: "B 超前",
    lags: "B 滞后",
    inPhaseNote: "同相：两个波形完全重合，同时到达波峰。把它们加起来，幅度翻倍。",
    antiPhaseNote: "反相：A 到波峰时 B 正好在波谷。把它们加起来，处处为 0，完全抵消。",
    shifted: (ahead: boolean, deg: string, shift: string, cycles: string, sum: string) =>
      `B ${ahead ? "超前" : "滞后"} A ${deg}°：B 的波峰比 A ${ahead ? "早" : "晚"}到 ${shift}，也就是 ${cycles} 个周期。两者相加的幅度是 ${sum}。`,
    title: "相位差",
    hint: "A 和 B 都是 1 kHz、幅度 1 V 的正弦波。拖动相位，看 B 的波峰（圆点）相对 A 往前还是往后挪。",
    xLabel: "时间 (ms)",
    yLabel: "电压 (V)",
    a: "A（参考）",
    phase: "B 相对 A 的相位",
    showSum: "显示 A + B",
    showSumHint: "两个信号叠加后的波形",
    phaseDiff: "相位差",
    timeDiff: "时间差",
    timeDiffSub: "相位差 ÷ 360° × 周期",
    sumAmp: "A + B 的幅度",
    sumAmpSub: "同相时 2 V，反相时 0",
  },
  en: {
    inPhase: "In phase",
    antiPhase: "Antiphase",
    leads: "B leads",
    lags: "B lags",
    inPhaseNote: "In phase: the two waveforms lie exactly on top of each other and reach their crests together. Add them and the amplitude doubles.",
    antiPhaseNote: "Antiphase: when A is at its crest, B is exactly at its trough. Add them and the result is 0 everywhere: they cancel completely.",
    shifted: (ahead: boolean, deg: string, shift: string, cycles: string, sum: string) =>
      `B ${ahead ? "leads" : "lags"} A by ${deg}°: B's crest arrives ${shift} ${ahead ? "earlier" : "later"} than A's, which is ${cycles} of a period. Their sum has an amplitude of ${sum}.`,
    title: "Phase difference",
    hint: "A and B are both 1 kHz sine waves with an amplitude of 1 V. Drag the phase and watch B's crest (the dot) move ahead of A or behind it.",
    xLabel: "Time (ms)",
    yLabel: "Voltage (V)",
    a: "A (reference)",
    phase: "Phase of B relative to A",
    showSum: "Show A + B",
    showSumHint: "The waveform of the two signals added",
    phaseDiff: "Phase difference",
    timeDiff: "Time difference",
    timeDiffSub: "Phase ÷ 360° × period",
    sumAmp: "Amplitude of A + B",
    sumAmpSub: "2 V in phase, 0 in antiphase",
  },
}

/** Two equal sine waves and the phase between them: shows phase as a shift in time, and what adding them gives. */
export function PhaseShiftLab() {
  const tt = useCopy(COPY)
  const [phase, setPhase] = React.useState(90)
  const [showSum, setShowSum] = React.useState(false)

  const rad = (phase * Math.PI) / 180
  const { a, b, sum } = React.useMemo(() => {
    const a: [number, number][] = []
    const b: [number, number][] = []
    const sum: [number, number][] = []
    for (let k = 0; k <= N; k++) {
      const t = (WINDOW_MS * k) / N
      const va = Math.sin((TAU * t) / PERIOD_MS)
      const vb = Math.sin((TAU * t) / PERIOD_MS + rad)
      a.push([t, va])
      b.push([t, vb])
      sum.push([t, va + vb])
    }
    return { a, b, sum }
  }, [rad])

  const shift = (Math.abs(phase) / 360) * PERIOD_MS * 1e-3 // seconds
  // two equal sines add to one sine of amplitude 2·cos(φ/2); rounding hides the 1e-16 left over at 180°
  const sumAmp = Math.round(2 * Math.abs(Math.cos(rad / 2)) * 1e6) / 1e6
  // the crest of A in the second cycle, and the crest of B that belongs to it
  const crestA = 1.25 * PERIOD_MS
  const crestB = crestA - (phase / 360) * PERIOD_MS

  const relation = phase === 0 ? tt.inPhase : Math.abs(phase) === 180 ? tt.antiPhase : phase > 0 ? tt.leads : tt.lags
  let note: string
  if (phase === 0) note = tt.inPhaseNote
  else if (Math.abs(phase) === 180) note = tt.antiPhaseNote
  else
    note = tt.shifted(phase > 0, sig(Math.abs(phase)), formatSI(shift, "s"), sig(Math.abs(phase) / 360, 3), formatSI(sumAmp, "V"))

  return (
    <Lab
      title={tt.title}
      hint={tt.hint}
      onReset={() => {
        setPhase(90)
        setShowSum(false)
      }}
    >
      <LabStage>
        <Plot
          height={230}
          x={{ min: 0, max: WINDOW_MS, label: tt.xLabel }}
          y={{ min: -2.2, max: 2.2, label: tt.yLabel, ticks: [-2, -1, 0, 1, 2] }}
          series={[
            { points: a, label: tt.a, color: trace.voltage },
            { points: b, label: "B", color: trace.second },
            ...(showSum ? [{ points: sum, label: "A + B", color: trace.third, dashed: true }] : []),
          ]}
          markers={[
            { x: crestA, y: 1, color: trace.voltage },
            { x: crestB, y: 1, color: trace.second },
          ]}
        />
      </LabStage>
      <LabControls>
        <SliderField label={tt.phase} value={phase} onChange={setPhase} min={-180} max={180} step={5} unit="°" color={trace.second} />
        <SwitchField label={tt.showSum} hint={tt.showSumHint} checked={showSum} onChange={setShowSum} />
      </LabControls>
      <LabReadouts>
        <Readout label={tt.phaseDiff} value={`${sig(Math.abs(phase))}°`} sub={relation} color={trace.second} />
        <Readout label={tt.timeDiff} value={formatSI(shift, "s")} sub={tt.timeDiffSub} />
        <Readout label={tt.sumAmp} value={formatSI(sumAmp, "V")} sub={tt.sumAmpSub} color={trace.third} />
      </LabReadouts>
      <LabNote>{note}</LabNote>
    </Lab>
  )
}
