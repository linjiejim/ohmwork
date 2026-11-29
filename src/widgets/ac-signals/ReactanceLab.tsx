import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, SliderField, TAU, Tex, clamp, formatSI, sig, trace } from "@/lab"

/** A plain resistor to compare against: its line is flat. */
const R_REF = 1000
const Y_MIN = 0.1
const Y_MAX = 1e7

const ohms = (v: number) => formatSI(v, "Ω")

const COPY = {
  zh: {
    /** A large multiple in words a reader can take in: "250 倍", "1.9 万倍", "25 亿倍". */
    many: (x: number) => (x >= 1e8 ? `${sig(x / 1e8, 2)} 亿倍` : x >= 1e4 ? `${sig(x / 1e4, 2)} 万倍` : `${sig(x, 2)} 倍`),
    low: (hz: string, xc: string, xl: string, many: string) => `${hz} 对这两只元件算低频：容抗 ${xc}，是感抗 ${xl} 的 ${many}。这个频率的信号容易穿过电感，难以穿过电容。`,
    high: (hz: string, xl: string, xc: string, many: string) => `${hz} 对这两只元件算高频：感抗 ${xl}，是容抗 ${xc} 的 ${many}。这个频率的信号容易穿过电容，难以穿过电感。`,
    middle: (hz: string, xc: string, xl: string) => `${hz} 时两者的电抗相差不到 100 倍（容抗 ${xc}，感抗 ${xl}）。两条线相交的那个频率，是第 4 课要讲的谐振频率。`,
    title: "容抗和感抗随频率怎么变",
    hint: "拖动频率，看圆点沿两条线移动；再换电容和电感的大小，看整条线上下平移。两个坐标轴都是对数刻度。",
    xLabel: "频率 (Hz)",
    yLabel: "电抗 (Ω)",
    xc: "容抗 Xc",
    xl: "感抗 XL",
    reference: "1 kΩ 电阻（对比）",
    frequency: "频率 f",
    capacitance: "电容 C",
    inductance: "电感 L",
    resistor: "对比：电阻",
    flat: "和频率无关",
  },
  en: {
    /** "250 times", "19,000 times", "2.5 billion times". */
    many: (x: number) =>
      x >= 1e9 ? `${sig(x / 1e9, 2)} billion times` : x >= 1e6 ? `${sig(x / 1e6, 2)} million times` : `${Number(x.toPrecision(2)).toLocaleString("en-US")} times`,
    low: (hz: string, xc: string, xl: string, many: string) => `${hz} is a low frequency for these two parts: the capacitive reactance, ${xc}, is ${many} the inductive reactance, ${xl}. A signal at this frequency gets through the inductor easily and through the capacitor hardly at all.`,
    high: (hz: string, xl: string, xc: string, many: string) => `${hz} is a high frequency for these two parts: the inductive reactance, ${xl}, is ${many} the capacitive reactance, ${xc}. A signal at this frequency gets through the capacitor easily and through the inductor hardly at all.`,
    middle: (hz: string, xc: string, xl: string) => `At ${hz} the two reactances are within a factor of 100 of each other (capacitive ${xc}, inductive ${xl}). The frequency where the two lines cross is the resonant frequency, the subject of the “LC resonance” lesson.`,
    title: "Reactance versus frequency",
    hint: "Drag the frequency and watch the dots move along the two lines; then change the capacitor and inductor values and watch each whole line shift up or down. Both axes are logarithmic.",
    xLabel: "Frequency (Hz)",
    yLabel: "Reactance (Ω)",
    xc: "Capacitive reactance Xc",
    xl: "Inductive reactance XL",
    reference: "1 kΩ resistor (for comparison)",
    frequency: "Frequency f",
    capacitance: "Capacitance C",
    inductance: "Inductance L",
    resistor: "Compare: resistor",
    flat: "Independent of frequency",
  },
}

/** Reactance of one capacitor and one inductor across frequency, on log-log axes, next to a resistor that doesn't care. */
export function ReactanceLab() {
  const t = useCopy(COPY)
  const [freq, setFreq] = React.useState(1000)
  const [cap, setCap] = React.useState(100e-9)
  const [ind, setInd] = React.useState(10e-3)

  const xc = (f: number) => 1 / (TAU * f * cap)
  const xl = (f: number) => TAU * f * ind
  const xcNow = xc(freq)
  const xlNow = xl(freq)
  const ratio = xcNow / xlNow

  const hz = formatSI(freq, "Hz")
  let note: string
  if (ratio >= 100) note = t.low(hz, ohms(xcNow), ohms(xlNow), t.many(ratio))
  else if (ratio <= 0.01) note = t.high(hz, ohms(xlNow), ohms(xcNow), t.many(1 / ratio))
  else note = t.middle(hz, ohms(xcNow), ohms(xlNow))

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setFreq(1000)
        setCap(100e-9)
        setInd(10e-3)
      }}
    >
      <LabStage>
        <Plot
          height={270}
          x={{ min: 10, max: 1e6, log: true, label: t.xLabel }}
          y={{ min: Y_MIN, max: Y_MAX, log: true, label: t.yLabel }}
          series={[
            { fn: xc, label: t.xc, color: trace.second },
            { fn: xl, label: t.xl, color: trace.third },
            { fn: () => R_REF, label: t.reference, color: trace.ref, dashed: true, width: 1.5 },
          ]}
          lines={[{ x: freq, label: formatSI(freq, "Hz") }]}
          markers={[
            { x: freq, y: clamp(xcNow, Y_MIN, Y_MAX), color: trace.second },
            { x: freq, y: clamp(xlNow, Y_MIN, Y_MAX), color: trace.third },
          ]}
        />
      </LabStage>
      <LabControls columns={3}>
        <SliderField label={t.frequency} value={freq} onChange={setFreq} min={10} max={1e6} log unit="Hz" />
        <SliderField label={t.capacitance} value={cap} onChange={setCap} min={1e-9} max={10e-6} log snap="E12" unit="F" color={trace.second} />
        <SliderField label={t.inductance} value={ind} onChange={setInd} min={100e-6} max={100e-3} log snap="E12" unit="H" color={trace.third} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.xc} value={ohms(xcNow)} sub={<Tex>{String.raw`1/(2\pi fC)`}</Tex>} color={trace.second} />
        <Readout label={t.xl} value={ohms(xlNow)} sub={<Tex>{String.raw`2\pi fL`}</Tex>} color={trace.third} />
        <Readout label={t.resistor} value={ohms(R_REF)} sub={t.flat} color={trace.ref} />
      </LabReadouts>
      <LabNote>{note}</LabNote>
    </Lab>
  )
}
