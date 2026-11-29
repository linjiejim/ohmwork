import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Capacitor, ControlField, Ground, Junction, Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Port, Readout, Resistor, Schematic, Segmented, SliderField, TAU, Tex, Wire, dbV, fixed, formatSI, percent, sig, trace } from "@/lab"

type Kind = "lp" | "hp"

const DB_FLOOR = -60
const N = 400

const COPY = {
  zh: {
    /** A large multiple in words a reader can take in: "63 倍", "1.9 万倍". */
    many: (x: number) => (x >= 1e4 ? `${sig(x / 1e4, 2)} 万倍` : `${sig(x, 2)} 倍`),
    times: (g: string) => `${g} 倍`,
    tiny: "不到 0.001 倍",
    left: (g: string) => `只剩输入的 ${g} 倍`,
    leftTiny: "还不到输入的千分之一",
    same: "输出和输入几乎一样大",
    passed: (p: string) => `输出是输入的 ${p}`,
    lpPass: (hz: string, fc: string, passed: string) => `${hz} 远低于截止频率 ${fc}：电容的容抗比电阻大得多，信号几乎原样通过，${passed}。`,
    hpPass: (hz: string, fc: string, passed: string) => `${hz} 远高于截止频率 ${fc}：电容的容抗比电阻小得多，信号几乎原样通过，${passed}。`,
    near: (hz: string, fc: string, times: string, db: string, lp: boolean, deg: string) =>
      `${hz} 在截止频率 ${fc} 附近：输出是输入的 ${times}（${db} dB），并且${lp ? "滞后" : "超前"} ${deg}°。正好在截止频率上时是 0.707 倍、45°。`,
    lpStop: (hz: string, fc: string, many: string, left: string) => `${hz} 是截止频率 ${fc} 的 ${many}，输出${left}。在这一段，频率每升高 10 倍，输出就缩小到 1/10（−20 dB）。`,
    hpStop: (hz: string, fc: string, many: string, left: string) => `截止频率 ${fc} 是 ${hz} 的 ${many}，输出${left}。在这一段，频率每降低 10 倍，输出就缩小到 1/10（−20 dB）。`,
    title: "RC 滤波器实验台",
    hint: "拖动输入频率，看圆点沿着曲线走；再改 R 或 C，看截止频率 fc（竖虚线，曲线在这里降到 −3 dB）左右移动。",
    lpCircuit: "RC 低通滤波器：电阻串在信号路径上，电容从输出接到地",
    hpCircuit: "RC 高通滤波器：电容串在信号路径上，电阻从输出接到地",
    fLabel: "频率 (Hz)",
    gainLabel: "增益 (dB)",
    ratio: "输出 ÷ 输入",
    kind: "滤波器类型",
    lowPass: "低通",
    highPass: "高通",
    frequency: "输入频率 f",
    resistance: "电阻 R",
    capacitance: "电容 C",
    tLabel: "时间 (输入信号的周期)",
    vLabel: "电压 (V)",
    vin: "输入 Vin，峰值 1 V",
    vout: (v: string) => `输出 Vout，峰值 ${v}`,
    fc: "截止频率 fc",
    gain: "增益",
    phase: "相移",
    inStep: "几乎同步",
    lags: "输出滞后于输入",
    leads: "输出超前于输入",
    tau: "时间常数 RC",
  },
  en: {
    many: (x: number) => `${Number(x.toPrecision(2)).toLocaleString("en-US")} times`,
    times: (g: string) => `${g}×`,
    tiny: "< 0.001×",
    left: (g: string) => `is down to ${g} times the input`,
    leftTiny: "is less than a thousandth of the input",
    same: "the output is almost exactly as large as the input",
    passed: (p: string) => `the output is ${p} of the input`,
    lpPass: (hz: string, fc: string, passed: string) => `${hz} is far below the cutoff frequency of ${fc}: the capacitor's reactance is much larger than the resistance, so the signal passes almost unchanged and ${passed}.`,
    hpPass: (hz: string, fc: string, passed: string) => `${hz} is far above the cutoff frequency of ${fc}: the capacitor's reactance is much smaller than the resistance, so the signal passes almost unchanged and ${passed}.`,
    near: (hz: string, fc: string, times: string, db: string, lp: boolean, deg: string) =>
      `${hz} is near the cutoff frequency of ${fc}: the output is ${times} the input (${db} dB) and ${lp ? "lags" : "leads"} it by ${deg}°. Right at the cutoff frequency it's 0.707× and 45°.`,
    lpStop: (hz: string, fc: string, many: string, left: string) => `${hz} is ${many} the cutoff frequency of ${fc}, and the output ${left}. In this range, each time the frequency rises 10 times, the output shrinks to 1/10 (−20 dB).`,
    hpStop: (hz: string, fc: string, many: string, left: string) => `The cutoff frequency of ${fc} is ${many} ${hz}, and the output ${left}. In this range, each time the frequency drops 10 times, the output shrinks to 1/10 (−20 dB).`,
    title: "RC filter bench",
    hint: "Drag the input frequency and watch the dot follow the curve; then change R or C and watch the cutoff frequency fc (the vertical dashed line, where the curve is down 3 dB) move left or right.",
    lpCircuit: "RC low-pass filter: the resistor in series in the signal path, the capacitor from the output to ground",
    hpCircuit: "RC high-pass filter: the capacitor in series in the signal path, the resistor from the output to ground",
    fLabel: "Frequency (Hz)",
    gainLabel: "Gain (dB)",
    ratio: "Output ÷ input",
    kind: "Filter type",
    lowPass: "Low-pass",
    highPass: "High-pass",
    frequency: "Input frequency f",
    resistance: "Resistance R",
    capacitance: "Capacitance C",
    tLabel: "Time (periods of the input)",
    vLabel: "Voltage (V)",
    vin: "Input Vin, peak 1 V",
    vout: (v: string) => `Output Vout, peak ${v}`,
    fc: "Cutoff frequency fc",
    gain: "Gain",
    phase: "Phase shift",
    inStep: "Almost in step",
    lags: "Output lags the input",
    leads: "Output leads the input",
    tau: "Time constant RC",
  },
}

/** |Vout / Vin| and the phase of Vout relative to Vin (degrees) for a first-order RC filter at f / fc = u. */
function response(kind: Kind, u: number) {
  const gain = (kind === "lp" ? 1 : u) / Math.hypot(1, u)
  const phase = ((kind === "lp" ? -Math.atan(u) : Math.atan(1 / u)) * 180) / Math.PI
  return { gain, phase }
}

/** First-order RC low-pass / high-pass: the Bode plot with the input frequency on it, and what the output looks like in time. */
export function RcFilterLab() {
  const t = useCopy(COPY)
  const [kind, setKind] = React.useState<Kind>("lp")
  const [r, setR] = React.useState(1500)
  const [c, setC] = React.useState(100e-9)
  const [freq, setFreq] = React.useState(1000)

  const fc = 1 / (TAU * r * c)
  const u = freq / fc
  const { gain, phase } = response(kind, u)
  const gainDb = dbV(gain)
  // rounded for display; "|| 0" turns −0 into 0 so a flat response never reads "−0.0"
  const dbShown = Math.round(gainDb * 10) / 10 || 0
  const phaseShown = Math.round(phase * 10) / 10 || 0

  const { vin, vout } = React.useMemo(() => {
    const vin: [number, number][] = []
    const vout: [number, number][] = []
    const rad = (phase * Math.PI) / 180
    for (let k = 0; k <= N; k++) {
      const x = (2 * k) / N // time in periods of the input
      vin.push([x, Math.sin(TAU * x)])
      vout.push([x, gain * Math.sin(TAU * x + rad)])
    }
    return { vin, vout }
  }, [gain, phase])

  const hz = formatSI(freq, "Hz")
  const fcText = formatSI(fc, "Hz")
  const times = gain >= 0.001 ? t.times(sig(gain, 3)) : t.tiny
  const left = gain >= 0.001 ? t.left(sig(gain, 3)) : t.leftTiny
  const passed = gain > 0.9995 ? t.same : t.passed(percent(gain, 1))
  const lp = kind === "lp"
  // how far the input is from the cut-off, on the side where this filter attenuates
  const into = lp ? u : 1 / u

  let tone: "neutral" | "good" | "warn" = "neutral"
  let note: string
  if (into <= 0.2) {
    tone = "good"
    note = lp
      ? t.lpPass(hz, fcText, passed)
      : t.hpPass(hz, fcText, passed)
  } else if (into < 5) {
    note = t.near(hz, fcText, times, fixed(dbShown, 1), lp, fixed(Math.abs(phase), 0))
  } else {
    tone = "warn"
    note = lp
      ? t.lpStop(hz, fcText, t.many(u), left)
      : t.hpStop(hz, fcText, t.many(1 / u), left)
  }

  /*
   * Schematic, 270 × 160. Signal path along y=50.
   *   Vin port (30, 50), name above it
   *   series part centre (100, 50) → terminals (70, 50) and (130, 50); labels above (baselines y≈20 and 35)
   *   output node (170, 50); Vout port (230, 50), name above it
   *   shunt part centre (170, 100) rot 90 → terminals (170, 70) and (170, 130); labels to its right (x ≥ 186)
   *   ground hangs from (170, 130) down to y=148
   */
  const rText = formatSI(r, "Ω")
  const cText = formatSI(c, "F")

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setKind("lp")
        setR(1500)
        setC(100e-9)
        setFreq(1000)
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @2xl:grid-cols-[auto_minmax(0,1fr)]">
          <Schematic width={270} height={160} label={lp ? t.lpCircuit : t.hpCircuit}>
            <Wire
              points={[
                [30, 50],
                [70, 50],
              ]}
            />
            <Wire
              points={[
                [130, 50],
                [230, 50],
              ]}
            />
            <Wire
              points={[
                [170, 50],
                [170, 70],
              ]}
            />
            {lp ? (
              <>
                <Resistor x={100} y={50} label="R" value={rText} />
                <Capacitor x={170} y={100} rot={90} label="C" value={cText} />
              </>
            ) : (
              <>
                <Capacitor x={100} y={50} label="C" value={cText} />
                <Resistor x={170} y={100} rot={90} label="R" value={rText} />
              </>
            )}
            <Junction x={170} y={50} />
            <Ground x={170} y={130} />
            <Port x={30} y={50} label="Vin" side="top" />
            <Port x={230} y={50} label="Vout" side="top" color={trace.voltage} />
          </Schematic>
          <Plot
            height={230}
            x={{ min: 10, max: 1e6, log: true, label: t.fLabel }}
            y={{ min: DB_FLOOR, max: 10, label: t.gainLabel, ticks: [-60, -40, -20, 0] }}
            series={[{ fn: (f) => dbV(response(kind, f / fc).gain), label: t.ratio, color: trace.voltage }]}
            lines={[{ x: fc, label: `fc ${fcText}` }]}
            markers={[
              { x: fc, y: -3.01, color: trace.ref },
              { x: freq, y: Math.max(gainDb, DB_FLOOR), color: trace.voltage },
            ]}
          />
        </div>
      </LabStage>
      <LabControls>
        <ControlField label={t.kind}>
          <Segmented
            aria-label={t.kind}
            value={kind}
            onValueChange={setKind}
            options={[
              { value: "lp", label: t.lowPass },
              { value: "hp", label: t.highPass },
            ]}
          />
        </ControlField>
        <SliderField label={t.frequency} value={freq} onChange={setFreq} min={10} max={1e6} log unit="Hz" color={trace.voltage} />
        <SliderField label={t.resistance} value={r} onChange={setR} min={100} max={100e3} log snap="E12" unit="Ω" />
        <SliderField label={t.capacitance} value={c} onChange={setC} min={1e-9} max={10e-6} log snap="E12" unit="F" />
      </LabControls>
      <LabStage>
        <Plot
          height={200}
          x={{ min: 0, max: 2, label: t.tLabel, ticks: [0, 0.5, 1, 1.5, 2] }}
          y={{ min: -1.2, max: 1.2, label: t.vLabel, ticks: [-1, -0.5, 0, 0.5, 1] }}
          series={[
            { points: vin, label: t.vin, color: trace.ref, dashed: true },
            { points: vout, label: t.vout(formatSI(gain, "V")), color: trace.voltage },
          ]}
        />
      </LabStage>
      <LabReadouts>
        <Readout label={t.fc} value={fcText} sub={<Tex>{String.raw`1/(2\pi RC)`}</Tex>} />
        <Readout label={t.gain} value={times} sub={`${fixed(dbShown, 1)} dB`} color={trace.voltage} />
        <Readout label={t.phase} value={`${fixed(phaseShown, 1)}°`} sub={phaseShown === 0 ? t.inStep : phaseShown < 0 ? t.lags : t.leads} />
        <Readout label={t.tau} value={formatSI(r * c, "s")} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
