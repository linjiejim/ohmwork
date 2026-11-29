import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Ground, Junction, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Plot, Port, Rail, Readout, Resistor, Schematic, SliderField, Wire, fixed, formatSI, sig, trace } from "@/lab"

/** The classic part: 10 kΩ at 25 °C, B = 3950 K. */
const R25 = 10_000
const B = 3950
const T25 = 298.15
const VCC = 3.3
/** 12-bit ADC referenced to the same 3.3 V. */
const LEVELS = 4096

const T_MIN = -20
const T_MAX = 100

/** NTC resistance at `tc` °C, from the B-parameter equation. */
const ntc = (tc: number) => R25 * Math.exp(B * (1 / (tc + 273.15) - 1 / T25))
/** Temperature in °C at which the NTC has resistance `r`: the same equation, inverted. */
const tempOf = (r: number) => 1 / (1 / T25 + Math.log(r / R25) / B) - 273.15
/** Divider output: NTC on top, fixed resistor to ground, so the voltage rises with temperature. */
const divider = (tc: number, rf: number) => (VCC * rf) / (ntc(tc) + rf)

const R_COLOR = trace.second

const COPY = {
  zh: {
    steep: (perDeg: string, res: string) => `这一段最灵敏：温度变 1 °C，ADC 读数变 ${perDeg} 个码，能分辨约 ${res} °C。`,
    enough: (perDeg: string, tEqual: string) => `温度变 1 °C，读数变 ${perDeg} 个码，够用。离「NTC = R」的温度（${tEqual} °C）越远，曲线越平。`,
    flat: (perDeg: string, res: string, r: string) => `曲线在这里已经变平：1 °C 只对应 ${perDeg} 个码，分辨率掉到约 ${res} °C。想在这个温度附近测得细，固定电阻要换成接近 NTC 此刻阻值（${r}）的。`,
    heat: (p: string) => `另外 NTC 自己在耗散 ${p}：固定电阻太小，电流大，自热会把读数抬高。`,
    title: "NTC 测温实验台",
    hint: "拖温度，看阻值和分压输出怎么走。再换一换固定电阻 R，看 S 形曲线最陡的那一段搬到哪里。",
    circuit: "NTC 在上、固定电阻在下的分压电路，中点接 ADC",
    temp: "温度 (°C)",
    resistance: "阻值 (Ω)",
    ntcSeries: "NTC 阻值（纵轴是对数）",
    fixed: "固定电阻 R",
    outLabel: "分压输出 (V)",
    out: "分压输出",
    tempSlider: "温度",
    ntcR: "NTC 阻值",
    adc: "ADC 读数（12 位）",
    back: (t: string) => `反算温度 ${t} °C`,
    sensitivity: "这里的灵敏度",
    perDeg: (n: string) => `${n} 码/°C`,
    oneCode: (t: string) => `1 个码 ≈ ${t} °C`,
    selfHeat: "NTC 自热功率",
  },
  en: {
    steep: (perDeg: string, res: string) => `This is the most sensitive part: a 1 °C change moves the ADC reading by ${perDeg} codes, enough to resolve about ${res} °C.`,
    enough: (perDeg: string, tEqual: string) => `A 1 °C change moves the reading by ${perDeg} codes, which is enough. The farther you get from the “NTC = R” temperature (${tEqual} °C), the flatter the curve.`,
    flat: (perDeg: string, res: string, r: string) => `The curve has flattened out here: 1 °C is only ${perDeg} codes, and the resolution falls to about ${res} °C. To measure finely around this temperature, change the fixed resistor to one close to the NTC's present resistance (${r}).`,
    heat: (p: string) => ` Also, the NTC itself is dissipating ${p}: the fixed resistor is too small, the current is large, and self-heating will push the reading up.`,
    title: "NTC thermometer bench",
    hint: "Drag the temperature and watch the resistance and the divider output. Then try other fixed resistors R and see where the steepest part of the S-curve moves.",
    circuit: "A divider with the NTC on top and a fixed resistor below; the midpoint goes to the ADC",
    temp: "Temperature (°C)",
    resistance: "Resistance (Ω)",
    ntcSeries: "NTC resistance (log scale)",
    fixed: "Fixed resistor R",
    outLabel: "Divider output (V)",
    out: "Divider output",
    tempSlider: "Temperature",
    ntcR: "NTC resistance",
    adc: "ADC reading (12-bit)",
    back: (t: string) => `Back-calculated: ${t} °C`,
    sensitivity: "Sensitivity here",
    perDeg: (n: string) => `${n} codes/°C`,
    oneCode: (t: string) => `1 code ≈ ${t} °C`,
    selfHeat: "NTC self-heating",
  },
}

/**
 * NTC thermistor in a divider: the B equation, the S-shaped output, and why
 * the fixed resistor should match the NTC near the temperature you care about.
 */
export function NtcLab() {
  const t = useCopy(COPY)
  const [temp, setTemp] = React.useState(25)
  const [rf, setRf] = React.useState(10_000)

  const r = ntc(temp)
  const v = divider(temp, rf)
  const i = VCC / (r + rf)
  const code = Math.min(LEVELS - 1, Math.floor((v / VCC) * LEVELS))
  // what the firmware does: code → resistance → temperature
  const rBack = rf * (LEVELS / Math.max(code, 1) - 1)
  const tBack = tempOf(rBack)
  // slope of the output here, in volts per °C, then in ADC codes per °C
  const tk = temp + 273.15
  const slope = (VCC * rf * r * (B / (tk * tk))) / (r + rf) ** 2
  const codesPerDeg = slope / (VCC / LEVELS)
  const selfHeat = i * i * r
  // the temperature where the NTC equals the fixed resistor (output = half the supply)
  const tEqual = tempOf(rf)

  // one way of printing the sensitivity, so the readout and the sentence below always agree
  const perDeg = codesPerDeg >= 10 ? fixed(codesPerDeg, 0) : sig(codesPerDeg, 2)
  const hot = selfHeat > 0.5e-3
  const tone = codesPerDeg < 10 || hot ? "warn" : codesPerDeg >= 30 ? "good" : "neutral"
  const main =
    codesPerDeg >= 30
      ? t.steep(perDeg, sig(1 / codesPerDeg, 2))
      : codesPerDeg >= 10
        ? t.enough(perDeg, fixed(tEqual, 0))
        : t.flat(perDeg, sig(1 / codesPerDeg, 2), formatSI(r, "Ω"))
  const heat = hot ? t.heat(formatSI(selfHeat, "W")) : ""

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setTemp(25)
        setRf(10_000)
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          {/*
            Layout (190 × 228), everything on the line x = 70:
            rail (70, 34) · NTC centre (70, 70), terminals (70, 40) / (70, 100) · node (70, 120)
            fixed R centre (70, 170), terminals (70, 140) / (70, 200) · ground at (70, 200)
            output wire (70, 120) → port (130, 120); part labels on the left, output on the right.
          */}
          <Schematic width={190} height={228} label={t.circuit}>
            <Rail x={70} y={34} label="3.3 V" />
            <Wire points={[[70, 34], [70, 40]]} current={i} scale={0.002} />
            <Resistor x={70} y={70} rot={90} label="NTC" value={formatSI(r, "Ω")} labelSide="left" color={R_COLOR} />
            {/* thermistor mark: a slanted line with a flat tail */}
            <path d="M60 81L82 59H89" stroke={R_COLOR} />
            <Wire points={[[70, 100], [70, 140]]} current={i} scale={0.002} />
            <Wire points={[[70, 120], [130, 120]]} />
            <Junction x={70} y={120} />
            <Port x={130} y={120} label="ADC" />
            <Label x={102} y={111} color={trace.voltage}>
              {fixed(v, 2)} V
            </Label>
            <Resistor x={70} y={170} rot={90} label="R" value={formatSI(rf, "Ω")} labelSide="left" />
            <Ground x={70} y={200} />
          </Schematic>
          <div className="grid min-w-0 gap-3">
            <Plot
              height={180}
              x={{ min: T_MIN, max: T_MAX, label: t.temp }}
              y={{ min: 300, max: 300_000, log: true, label: t.resistance }}
              series={[
                { fn: ntc, label: t.ntcSeries, color: R_COLOR },
                { fn: () => rf, label: t.fixed, color: trace.ref, dashed: true },
              ]}
              markers={[{ x: temp, y: r, label: formatSI(r, "Ω"), color: R_COLOR }]}
            />
            <Plot
              height={180}
              x={{ min: T_MIN, max: T_MAX, label: t.temp }}
              y={{ min: 0, max: VCC, ticks: [0, 1, 2, 3], label: t.outLabel }}
              series={[{ fn: (tc) => divider(tc, rf), label: t.out, color: trace.voltage }]}
              lines={[{ x: tEqual, label: "NTC = R" }]}
              markers={[{ x: temp, y: v, label: `${fixed(v, 2)} V`, color: trace.voltage }]}
            />
          </div>
        </div>
      </LabStage>
      <LabControls>
        <SliderField label={t.tempSlider} value={temp} onChange={setTemp} min={T_MIN} max={T_MAX} step={1} format={(v) => `${fixed(v, 0)} °C`} />
        <SliderField label={t.fixed} value={rf} onChange={setRf} min={1000} max={100_000} log snap="E12" unit="Ω" />
      </LabControls>
      <LabReadouts>
        <Readout label={t.ntcR} value={formatSI(r, "Ω")} color={R_COLOR} />
        <Readout label={t.out} value={`${fixed(v, 3)} V`} color={trace.voltage} />
        <Readout label={t.adc} value={String(code)} sub={t.back(fixed(tBack, 2))} />
        <Readout label={t.sensitivity} value={t.perDeg(perDeg)} sub={t.oneCode(sig(1 / codesPerDeg, 2))} />
        <Readout label={t.selfHeat} value={formatSI(selfHeat, "W")} color={trace.power} />
      </LabReadouts>
      <LabNote tone={tone}>
        {main}
        {heat}
      </LabNote>
    </Lab>
  )
}
