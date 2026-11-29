import * as React from "react"
import { useCopy } from "@/i18n/react"
import { ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, Segmented, SliderField, Tex, formatSI, sig, tex, trace } from "@/lab"

/** Typical cells, same numbers as the table in the lesson. */
const PRESETS = [
  { value: "cr2032", cap: 220, volt: 3 },
  { value: "aa", cap: 2500, volt: 1.5 },
  { value: "18650", cap: 3000, volt: 3.7 },
  { value: "bank", cap: 10000, volt: 3.7 },
] as const

const HOURS_PER_YEAR = 8760

/** A unit's name for a number already formatted ("1" → "hour" in English). */
type Unit = (n: string) => string
const plural = (one: string, many: string): Unit => (n) => (n === "1" ? one : many)

const COPY = {
  zh: {
    presets: { cr2032: "CR2032", aa: "5 号", "18650": "18650", bank: "充电宝" },
    units: { minutes: (_n: string) => "分钟", hours: (_n: string) => "小时", days: (_n: string) => "天", years: (_n: string) => "年" },
    /** Labels for TIME_TICKS, in the same order. */
    ticks: ["1 分钟", "1 小时", "1 天", "30 天", "1 年", "10 年", "100 年"],
    coinCell: (sum: React.ReactNode) => (
      <>
        {sum}，但这只是照公式算的。纽扣电池内阻大，只适合平均电流很小（几 mA 以内）的负载。电流这么大，电压会被拉低，实际放出的容量远小于标称值。
      </>
    ),
    fast: (sum: React.ReactNode) => (
      <>
        {sum}。不到 1 小时就放完。放电这么急，多数电池实际能放出的容量比标称值少，还会明显发热。
      </>
    ),
    tooLong: (sum: React.ReactNode) => (
      <>
        {sum}。这只是算出来的数：电池放着不用也会慢慢掉电（自放电），实际撑不了这么久。
      </>
    ),
    normal: (sum: React.ReactNode, energy: string, power: string) => (
      <>
        {sum}。电池里一共存着 {energy} 的能量，负载每小时用掉 {power}。
      </>
    ),
    title: "电池续航估算",
    hint: "选一种电池，再拖动负载电流。电流每小 10 倍，续航就长 10 倍。",
    xLabel: "负载电流 (mA)",
    yLabel: "续航时间",
    series: (cap: string) => `${cap} mAh 电池的续航`,
    batteries: "常见电池",
    load: "负载电流",
    capacity: "电池容量",
    voltage: "电池电压",
    runtime: "续航 = 容量 ÷ 电流",
    inHours: (n: string) => `${n} 小时`,
    energy: "电池能量 = 容量 × 电压",
    power: "负载功率 = 电压 × 电流",
  },
  en: {
    presets: { cr2032: "CR2032", aa: "AA", "18650": "18650", bank: "Power bank" },
    units: { minutes: plural("minute", "minutes"), hours: plural("hour", "hours"), days: plural("day", "days"), years: plural("year", "years") },
    ticks: ["1 min", "1 h", "1 d", "30 d", "1 yr", "10 yr", "100 yr"],
    coinCell: (sum: React.ReactNode) => (
      <>
        {sum}, but that's only what the formula says. A coin cell has a high internal resistance and suits only loads with a very small average current (a few mA at most). At a current this large its voltage sags, and it delivers far less than its rated capacity.
      </>
    ),
    fast: (sum: React.ReactNode) => (
      <>
        {sum}. Flat in under an hour. Drained this fast, most batteries deliver less than their rated capacity and get noticeably warm.
      </>
    ),
    tooLong: (sum: React.ReactNode) => (
      <>
        {sum}. That's only on paper: a battery slowly loses charge even when it sits unused (self-discharge), so it won't really last this long.
      </>
    ),
    normal: (sum: React.ReactNode, energy: string, power: string) => (
      <>
        {sum}. The battery holds {energy} of energy in all, and the load uses {power} every hour.
      </>
    ),
    title: "Battery runtime estimate",
    hint: "Pick a battery, then drag the load current. Cut the current to a tenth and the runtime grows ten times.",
    xLabel: "Load current (mA)",
    yLabel: "Runtime",
    series: (cap: string) => `Runtime of a ${cap} mAh battery`,
    batteries: "Common batteries",
    load: "Load current",
    capacity: "Battery capacity",
    voltage: "Battery voltage",
    runtime: "Runtime = capacity ÷ current",
    inHours: (n: string) => `${n} hours`,
    energy: "Battery energy = capacity × voltage",
    power: "Load power = voltage × current",
  },
}

/** Hours as the unit a person would say, as [number, unit]: minutes, hours, days or years. */
function durationParts(hours: number, units: Record<"minutes" | "hours" | "days" | "years", Unit>): [string, string] {
  const say = (n: string, unit: Unit): [string, string] => [n, unit(n)]
  if (hours < 1) return say(sig(hours * 60, 3), units.minutes)
  if (hours < 48) return say(sig(hours, 3), units.hours)
  if (hours < HOURS_PER_YEAR) return say(sig(hours / 24, 3), units.days)
  return say(sig(hours / HOURS_PER_YEAR, 3), units.years)
}

/** The time axis is logarithmic; its ticks sit on durations people know by heart (labels in COPY.ticks). */
const TIME_TICKS = [1 / 60, 1, 24, 720, 8760, 87600, 876000]

/** Runtime = capacity ÷ load current, energy = capacity × voltage. The line on the log–log plot is the whole trade-off. */
export function BatteryLifeLab() {
  const t = useCopy(COPY)
  const duration = (hours: number) => durationParts(hours, t.units).join(" ")
  const timeLabel = (hours: number) => {
    const k = TIME_TICKS.findIndex((tick) => Math.abs(hours / tick - 1) < 1e-9)
    return k >= 0 ? t.ticks[k] : duration(hours)
  }
  const [cap, setCap] = React.useState(3000) // mAh
  const [volt, setVolt] = React.useState(3.7) // V
  const [load, setLoad] = React.useState(0.1) // A

  const hours = cap / (load * 1000)
  const energy = (cap / 1000) * volt // Wh
  const power = volt * load // W
  const preset = PRESETS.find((b) => b.cap === cap && b.volt === volt)
  const [n, unit] = durationParts(hours, t.units)
  const sum = (
    <>
      <Tex>{`\\frac{${tex.num(sig(cap, 3))}\\,\\mathrm{mAh}}{${tex.si(load, "A")}} = ${tex.num(n)}`}</Tex> {unit}
    </>
  )

  let tone: "neutral" | "warn" = "neutral"
  let note: React.ReactNode
  if (preset?.value === "cr2032" && load > 0.003) {
    // the ideal formula is furthest from the truth here: a coin cell's internal resistance is far too high for this
    tone = "warn"
    note = t.coinCell(sum)
  } else if (hours < 1) {
    tone = "warn"
    note = t.fast(sum)
  } else if (hours > 5 * HOURS_PER_YEAR) {
    tone = "warn"
    note = t.tooLong(sum)
  } else {
    note = t.normal(sum, formatSI(energy, "Wh"), formatSI(power, "Wh"))
  }

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setCap(3000)
        setVolt(3.7)
        setLoad(0.1)
      }}
    >
      <LabStage>
        <Plot
          height={230}
          x={{ min: 0.01, max: 2000, log: true, label: t.xLabel, format: (x) => sig(x, 3) }}
          y={{ min: 1 / 60, max: 3e6, log: true, label: t.yLabel, ticks: TIME_TICKS, format: timeLabel }}
          series={[{ fn: (x) => cap / x, label: t.series(sig(cap, 3)), color: trace.second }]}
          markers={[{ x: load * 1000, y: hours, label: duration(hours), color: trace.second }]}
        />
      </LabStage>
      <LabControls columns={3}>
        {/* four options don't fit a half-width column on mid-size screens, so the presets get a row of their own */}
        <div className="col-span-full">
          <ControlField label={t.batteries}>
            <Segmented
              aria-label={t.batteries}
              size="sm"
              value={preset?.value ?? ""}
              onValueChange={(id) => {
                const b = PRESETS.find((x) => x.value === id)
                if (!b) return
                setCap(b.cap)
                setVolt(b.volt)
              }}
              options={PRESETS.map((b) => ({ value: b.value, label: t.presets[b.value] }))}
            />
          </ControlField>
        </div>
        <SliderField label={t.load} value={load} onChange={setLoad} min={0.00001} max={2} log unit="A" color={trace.current} />
        <SliderField label={t.capacity} value={cap} onChange={setCap} min={100} max={20000} log format={(c) => `${sig(c, 3)} mAh`} />
        <SliderField label={t.voltage} value={volt} onChange={setVolt} min={1.2} max={12} step={0.1} unit="V" color={trace.voltage} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.runtime} value={duration(hours)} sub={hours >= 48 ? t.inHours(sig(hours, 3)) : undefined} />
        <Readout label={t.energy} value={formatSI(energy, "Wh")} />
        <Readout label={t.power} value={formatSI(power, "W")} color={trace.power} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
