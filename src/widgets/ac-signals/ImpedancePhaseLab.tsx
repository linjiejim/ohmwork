import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Capacitor, ControlField, Inductor, Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, Resistor, Schematic, Segmented, SliderField, Source, TAU, Tex, Wire, fixed, formatSI, tex, trace } from "@/lab"

type Kind = "r" | "c" | "l" | "rc"

/** Fixed parts, the same values the lesson's worked examples use. */
const R = 1000
const C = 100e-9
const L = 10e-3
/** The source: 1 V peak. */
const VP = 1
/** The current trace is drawn at 3/4 height so it stays visible when it lies on top of the voltage. */
const I_DRAWN = 0.75
const N = 400

const ohms = (v: number) => formatSI(v, "Ω")

const COPY = {
  zh: {
    inPhase: "同相",
    phase: (lead: boolean, deg: string) => `电流${lead ? "超前" : "滞后"} ${deg}°`,
    r: (r: string, amps: string) => `电阻：电流和电压同时到达波峰。不管频率怎么变，阻抗都是 ${r}，电流峰值都是 ${amps}。`,
    cShort: (hz: string, xc: string, amps: string) => `电容：${hz} 时容抗只剩 ${xc}，对这么高的频率它近乎短路，1 V 就推出 ${amps} 的电流。相位关系不变，电流仍然超前 90°。`,
    c: (hz: string, xc: string, amps: string) => `电容：电流比电压早四分之一个周期到达波峰（超前 90°）。${hz} 时容抗 ${xc}，电流峰值 ${amps}。`,
    lShort: (hz: string, xl: string, amps: string) => `电感：${hz} 时感抗只剩 ${xl}，对这么低的频率它近乎一根导线，1 V 就推出 ${amps} 的电流。相位关系不变，电流仍然滞后 90°。`,
    l: (hz: string, xl: string, amps: string) => `电感：电流比电压晚四分之一个周期到达波峰（滞后 90°）。${hz} 时感抗 ${xl}，电流峰值 ${amps}。`,
    rcCapacitive: (xc: string, z: string, lead: string) => `容抗 ${xc} 比电阻大得多，总阻抗 ${z} 主要由电容决定。电流超前 ${lead}°，整体更像一只电容。`,
    rcResistive: (xc: string, z: string, lead: string) => `容抗只有 ${xc}，比电阻小得多，总阻抗 ${z} 几乎就是电阻。电流只超前 ${lead}°，整体更像一只电阻。`,
    rcMiddle: (sum: React.ReactNode, naive: string, lead: string) => (
      <>
        串联后的阻抗是 {sum}，不是直接相加的 {naive}。电流超前 {lead}°，落在电阻的 0° 和电容的 90° 之间。
      </>
    ),
    title: "电压和电流，谁先到波峰",
    hint: "换一种元件接到交流信号源上，对比两条曲线的波峰（圆点）谁在前。再拖频率，看电流大小和相位各自怎么变。",
    circuit: "交流信号源接着被测元件的回路",
    source: "信号源",
    sourcePeak: "峰值 1 V",
    xLabel: "时间 (周期)",
    yLabel: "电压和电流（各按自身峰值缩放）",
    voltage: (v: string) => `电压，峰值 ${v}`,
    current: (i: string) => `电流，峰值 ${i}`,
    part: "接在信号源上的元件",
    resistor: "电阻",
    capacitor: "电容",
    inductor: "电感",
    rc: "RC 串联",
    frequency: "频率 f",
    z: "阻抗大小 |Z|",
    xc: "容抗 Xc",
    xl: "感抗 XL",
    rValue: "电阻 R",
    peakCurrent: "电流峰值",
    phaseLabel: "相位",
    together: "波峰同时到",
    first: "电流的波峰先到",
    later: "电流的波峰后到",
  },
  en: {
    inPhase: "In phase",
    phase: (lead: boolean, deg: string) => `Current ${lead ? "leads" : "lags"} ${deg}°`,
    r: (r: string, amps: string) => `Resistor: the current and the voltage reach their crests together. Whatever the frequency, the impedance is ${r} and the peak current is ${amps}.`,
    cShort: (hz: string, xc: string, amps: string) => `Capacitor: at ${hz} the capacitive reactance is down to ${xc}. At a frequency this high it's nearly a short circuit, and 1 V drives ${amps} of current. The phase relation doesn't change: the current still leads by 90°.`,
    c: (hz: string, xc: string, amps: string) => `Capacitor: the current reaches its crest a quarter period before the voltage (it leads by 90°). At ${hz} the capacitive reactance is ${xc} and the peak current is ${amps}.`,
    lShort: (hz: string, xl: string, amps: string) => `Inductor: at ${hz} the inductive reactance is down to ${xl}. At a frequency this low it's nearly a plain wire, and 1 V drives ${amps} of current. The phase relation doesn't change: the current still lags by 90°.`,
    l: (hz: string, xl: string, amps: string) => `Inductor: the current reaches its crest a quarter period after the voltage (it lags by 90°). At ${hz} the inductive reactance is ${xl} and the peak current is ${amps}.`,
    rcCapacitive: (xc: string, z: string, lead: string) => `The capacitive reactance, ${xc}, is much larger than the resistance, so the capacitor sets most of the total impedance of ${z}. The current leads by ${lead}°, and the pair acts more like a capacitor.`,
    rcResistive: (xc: string, z: string, lead: string) => `The capacitive reactance is only ${xc}, much smaller than the resistance, so the total impedance of ${z} is almost just the resistor. The current leads by only ${lead}°, and the pair acts more like a resistor.`,
    rcMiddle: (sum: React.ReactNode, naive: string, lead: string) => (
      <>
        In series, the impedance is {sum}, not the {naive} you'd get by adding them directly. The current leads by {lead}°, between the resistor's 0° and the capacitor's 90°.
      </>
    ),
    title: "Voltage or current: which peaks first",
    hint: "Connect a different part to the AC source and compare which curve reaches its crest (the dot) first. Then drag the frequency and see how the current's size and phase each change.",
    circuit: "A loop of an AC signal source and the part under test",
    source: "Source",
    sourcePeak: "1 V peak",
    xLabel: "Time (periods)",
    yLabel: "Voltage and current (each scaled to its own peak)",
    voltage: (v: string) => `Voltage, peak ${v}`,
    current: (i: string) => `Current, peak ${i}`,
    part: "Part across the source",
    resistor: "Resistor",
    capacitor: "Capacitor",
    inductor: "Inductor",
    /* "RC series" makes the four options too wide for a phone; the drawing shows the two in series. */
    rc: "RC",
    frequency: "Frequency f",
    z: "Impedance |Z|",
    xc: "Capacitive reactance Xc",
    xl: "Inductive reactance XL",
    rValue: "Resistance R",
    peakCurrent: "Peak current",
    phaseLabel: "Phase",
    together: "Crests arrive together",
    first: "Current's crest comes first",
    later: "Current's crest comes later",
  },
}

/** One element across an AC source: who peaks first, the voltage or the current, and by how much. */
export function ImpedancePhaseLab() {
  const t = useCopy(COPY)
  const [kind, setKind] = React.useState<Kind>("c")
  const [freq, setFreq] = React.useState(1000)

  const xc = 1 / (TAU * freq * C)
  const xl = TAU * freq * L
  // |Z| and how far the current runs ahead of the voltage (degrees; negative = behind)
  const z = kind === "r" ? R : kind === "c" ? xc : kind === "l" ? xl : Math.hypot(R, xc)
  const lead = kind === "r" ? 0 : kind === "c" ? 90 : kind === "l" ? -90 : (Math.atan2(xc, R) * 180) / Math.PI
  const ip = VP / z

  const { v, i } = React.useMemo(() => {
    const v: [number, number][] = []
    const i: [number, number][] = []
    const rad = (lead * Math.PI) / 180
    for (let k = 0; k <= N; k++) {
      const x = (2 * k) / N // time in periods
      v.push([x, Math.sin(TAU * x)])
      i.push([x, I_DRAWN * Math.sin(TAU * x + rad)])
    }
    return { v, i }
  }, [lead])

  const hz = formatSI(freq, "Hz")
  const amps = formatSI(ip, "A")
  const phaseText = lead === 0 ? t.inPhase : t.phase(lead > 0, fixed(Math.abs(lead), kind === "rc" ? 1 : 0))
  const nearShort = z < 5

  let note: React.ReactNode
  if (kind === "r") {
    note = t.r(ohms(R), amps)
  } else if (kind === "c") {
    note = nearShort
      ? t.cShort(hz, ohms(xc), amps)
      : t.c(hz, ohms(xc), amps)
  } else if (kind === "l") {
    note = nearShort
      ? t.lShort(hz, ohms(xl), amps)
      : t.l(hz, ohms(xl), amps)
  } else {
    note =
      xc > 3 * R
        ? t.rcCapacitive(ohms(xc), ohms(z), fixed(lead, 1))
        : xc < R / 3
          ? t.rcResistive(ohms(xc), ohms(z), fixed(lead, 1))
          : t.rcMiddle(<Tex>{String.raw`\sqrt{R^2 + X_C^2} = ${tex.si(z, "Ω")}`}</Tex>, ohms(R + xc), fixed(lead, 1))
  }

  /*
   * Schematic, 250 × 185. Loop: top wire y=50, bottom wire y=170.
   *   source  centre (40, 110) rot 90 → terminals (40, 80) and (40, 140); labels to its right, inside the loop (x ≥ 62)
   *   element centre (180, 110) rot 90 → terminals (180, 80) and (180, 140); labels to its right (x ≥ 195)
   *   RC only: R centre (110, 50) → terminals (80, 50) and (140, 50); labels above (baselines y=20 and 35)
   */
  const element =
    kind === "l" ? (
      <Inductor x={180} y={110} rot={90} label="L" value={formatSI(L, "H")} />
    ) : kind === "r" ? (
      <Resistor x={180} y={110} rot={90} label="R" value={ohms(R)} />
    ) : (
      <Capacitor x={180} y={110} rot={90} label="C" value={formatSI(C, "F")} />
    )

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setKind("c")
        setFreq(1000)
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          <Schematic width={250} height={185} label={t.circuit}>
            {kind === "rc" ? (
              <>
                <Wire
                  points={[
                    [40, 80],
                    [40, 50],
                    [80, 50],
                  ]}
                />
                <Wire
                  points={[
                    [140, 50],
                    [180, 50],
                    [180, 80],
                  ]}
                />
                <Resistor x={110} y={50} label="R" value={ohms(R)} />
              </>
            ) : (
              <Wire
                points={[
                  [40, 80],
                  [40, 50],
                  [180, 50],
                  [180, 80],
                ]}
              />
            )}
            <Wire
              points={[
                [180, 140],
                [180, 170],
                [40, 170],
                [40, 140],
              ]}
            />
            <Source x={40} y={110} rot={90} kind="ac" label={t.source} value={t.sourcePeak} />
            {element}
          </Schematic>
          <Plot
            height={220}
            x={{ min: 0, max: 2, label: t.xLabel, ticks: [0, 0.5, 1, 1.5, 2] }}
            y={{ min: -1.25, max: 1.25, label: t.yLabel, ticks: [-1, 0, 1] }}
            series={[
              { points: v, label: t.voltage(formatSI(VP, "V")), color: trace.voltage },
              { points: i, label: t.current(amps), color: trace.current, dashed: true },
            ]}
            markers={[
              { x: 1.25, y: 1, color: trace.voltage },
              { x: 1.25 - lead / 360, y: I_DRAWN, color: trace.current },
            ]}
          />
        </div>
      </LabStage>
      <LabControls>
        <ControlField label={t.part}>
          <Segmented
            aria-label={t.part}
            value={kind}
            onValueChange={setKind}
            options={[
              { value: "r", label: t.resistor },
              { value: "c", label: t.capacitor },
              { value: "l", label: t.inductor },
              { value: "rc", label: t.rc },
            ]}
          />
        </ControlField>
        <SliderField label={t.frequency} value={freq} onChange={setFreq} min={10} max={1e6} log unit="Hz" />
      </LabControls>
      <LabReadouts>
        <Readout label={t.z} value={ohms(z)} sub={kind === "rc" ? <Tex>{String.raw`\sqrt{R^2 + X_C^2}`}</Tex> : kind === "c" ? t.xc : kind === "l" ? t.xl : t.rValue} />
        <Readout label={t.peakCurrent} value={amps} sub={<Tex>{String.raw`1\,\mathrm{V} / |Z|`}</Tex>} color={trace.current} />
        <Readout label={t.phaseLabel} value={phaseText} sub={lead === 0 ? t.together : lead > 0 ? t.first : t.later} />
      </LabReadouts>
      <LabNote tone={nearShort ? "warn" : "neutral"}>{note}</LabNote>
    </Lab>
  )
}
