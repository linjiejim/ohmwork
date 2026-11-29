import * as React from "react"
import { useCopy } from "@/i18n/react"
import { ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, Segmented, SliderField, Tex, formatSI, trace } from "@/lab"

const VDD = 3.3
/** The I²C spec measures rise time from 30 % to 70 % of VDD: t = RC · ln(0.7 / 0.3) ≈ 0.8473 · RC. */
const K_RISE = Math.log(0.7 / 0.3)
/** Low level the spec guarantees, and the current a standard / fast-mode device must be able to sink at it. */
const V_OL = 0.4
const I_SINK_MAX = 3e-3
/** Time window of the plot, ns. */
const T_MAX = 2000

const MODES = {
  std: { rate: "100 kHz", limit: 1000 },
  fast: { rate: "400 kHz", limit: 300 },
} as const

const COPY = {
  zh: {
    modes: { std: "标准模式", fast: "快速模式" },
    ok: (rise: string, name: string, limit: number, sink: string) => `上升时间 ${rise}，在${name}的 ${limit} ns 以内；拉低时灌电流 ${sink}，也没超过 3 mA。这组取值可以用。`,
    overload: (sink: string) => `上拉太小：器件拉低总线时要吸收 ${sink}，超过规范的 3 mA，低电平可能压不到 0.4 V 以下。`,
    slow: (rise: string, name: string, limit: number) => `上升时间 ${rise}，超过${name}的 ${limit} ns 上限：电平还没爬过高电平门限，时钟就该变了。减小上拉电阻，或者降低速率。`,
    title: "上拉电阻与上升沿",
    hint: "器件一松手，上拉电阻就给总线电容充电。调电阻和电容，看上升沿有多慢。",
    time: "时间 (ns)",
    voltage: "SCL 电压 (V)",
    edge: "松手后的上升沿",
    deadline: "最迟在这里到 70%",
    caption: "两个圆点是电压升到 30% 和 70% 的时刻，它们之间的间隔就是上升时间。",
    pullup: "上拉电阻",
    cap: "总线电容",
    rate: "速率",
    rise: "上升时间",
    limit: (name: string) => `${name}上限`,
    over: "超了",
    within: "满足",
    sink: "拉低时的灌电流",
    sinkOver: "超过 3 mA",
    sinkMax: "上限 3 mA",
  },
  en: {
    modes: { std: "Standard mode", fast: "Fast mode" },
    ok: (rise: string, name: string, limit: number, sink: string) => `The rise time is ${rise}, within the ${limit} ns that ${name.toLowerCase()} allows, and pulling low sinks ${sink}, also under 3 mA. These values work.`,
    overload: (sink: string) => `The pull-up is too small: a device pulling the bus low has to sink ${sink}, more than the spec's 3 mA, and the low level may not get below 0.4 V.`,
    slow: (rise: string, name: string, limit: number) => `The rise time is ${rise}, over the ${limit} ns limit of ${name.toLowerCase()}: the clock is due to change before the level has climbed past the high threshold. Use a smaller pull-up resistor or a lower speed.`,
    title: "Pull-up resistors and the rising edge",
    hint: "As soon as a device lets go, the pull-up resistor charges the bus capacitance. Adjust the resistor and the capacitance and see how slow the rising edge gets.",
    time: "Time (ns)",
    voltage: "SCL voltage (V)",
    edge: "Rising edge after letting go",
    deadline: "70% deadline",
    caption: "The two dots mark when the voltage reaches 30% and 70%; the time between them is the rise time.",
    pullup: "Pull-up resistor",
    cap: "Bus capacitance",
    rate: "Speed",
    rise: "Rise time",
    limit: (name: string) => `${name} limit`,
    over: "Exceeded",
    within: "Met",
    sink: "Sink current when pulling low",
    sinkOver: "Over 3 mA",
    sinkMax: "Limit 3 mA",
  },
}

/**
 * The rising edge of an I²C line: the pull-up charges the bus capacitance, so
 * the edge is an RC curve. Rise time (30 % → 70 %) must stay under the limit
 * of the chosen speed; too small a resistor instead overloads the drivers.
 */
export function I2cPullupLab() {
  const t = useCopy(COPY)
  const [r, setR] = React.useState(4700)
  const [cPf, setCPf] = React.useState(100)
  const [mode, setMode] = React.useState<keyof typeof MODES>("std")

  const { limit } = MODES[mode]
  const name = t.modes[mode]
  const tau = r * cPf * 1e-3 // ns: Ω × pF = 1e-12 s
  const t30 = -Math.log(0.7) * tau
  const t70 = -Math.log(0.3) * tau
  const rise = K_RISE * tau
  const sink = (VDD - V_OL) / r
  const slow = rise > limit
  const overload = sink > I_SINK_MAX

  let tone: "good" | "warn" | "bad" = "good"
  let note = t.ok(formatSI(rise * 1e-9, "s"), name, limit, formatSI(sink, "A"))
  if (overload) {
    tone = "bad"
    note = t.overload(formatSI(sink, "A"))
  } else if (slow) {
    tone = "warn"
    note = t.slow(formatSI(rise * 1e-9, "s"), name, limit)
  }

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setR(4700)
        setCPf(100)
        setMode("std")
      }}
    >
      <LabStage>
        <Plot
          height={220}
          x={{ min: 0, max: T_MAX, label: t.time, format: (v) => String(Math.round(v)) }}
          y={{ min: 0, max: 4.2, label: t.voltage, ticks: [0, 1, 2, 3, 4] }}
          series={[{ fn: (ns) => VDD * (1 - Math.exp(-ns / tau)), label: t.edge, color: trace.voltage }]}
          lines={[
            { y: 0.7 * VDD, label: "70%" },
            { y: 0.3 * VDD, label: "30%" },
            { x: t30 + limit, label: t.deadline, color: slow ? trace.power : trace.good },
          ]}
          markers={[
            { x: t30, y: 0.3 * VDD, color: trace.voltage },
            { x: t70, y: 0.7 * VDD, color: trace.voltage },
          ]}
        />
        <p className="mt-2 text-caption text-muted-foreground">{t.caption}</p>
      </LabStage>
      <LabControls columns={3}>
        <SliderField label={t.pullup} value={r} onChange={setR} min={470} max={22000} log snap="E12" unit="Ω" />
        <SliderField label={t.cap} value={cPf} onChange={setCPf} min={10} max={400} step={10} format={(v) => `${v} pF`} />
        <ControlField label={t.rate}>
          <Segmented
            aria-label={t.rate}
            value={mode}
            onValueChange={setMode}
            options={[
              { value: "std", label: "100 kHz" },
              { value: "fast", label: "400 kHz" },
            ]}
          />
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={<>{t.rise} <Tex>{String.raw`\approx 0.8473\,RC`}</Tex></>} value={formatSI(rise * 1e-9, "s")} color={trace.voltage} />
        <Readout label={t.limit(name)} value={`${limit} ns`} color={slow ? trace.power : trace.good} sub={slow ? t.over : t.within} />
        <Readout label={t.sink} value={formatSI(sink, "A")} color={trace.current} sub={overload ? t.sinkOver : t.sinkMax} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
