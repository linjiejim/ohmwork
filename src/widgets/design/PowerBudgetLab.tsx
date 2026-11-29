import * as React from "react"
import { useCopy } from "@/i18n/react"
import { ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Readout, Select, SliderField, SwitchField, formatSI, percent, sig, trace, useWidth } from "@/lab"

/*
 * Power budget of the lesson's running project, a battery-powered
 * temperature / humidity logger. Every load is either working or idle:
 *
 *   I_avg = Σ ( I_work · d + I_idle · (1 − d) ),   d = t_on / T
 *
 * Loads that follow the wake cycle use d = t_on / T; an always-on load
 * (a power LED, an MCU that never sleeps) uses d = 1.
 * Runtime = capacity / I_avg. The currents are typical orders of magnitude.
 */
const MCU_RUN = 5e-3
const MCU_SLEEP = 2e-6
const SENSOR_RUN = 1e-3
const SENSOR_IDLE = 0.2e-6
const OLED_RUN = 15e-3
const OLED_IDLE = 10e-6
const RADIO_RUN = 80e-3
const RADIO_IDLE = 5e-6
const LED_RUN = 2e-3

const BATTERIES = [
  // a coin cell's internal resistance (ten ohms and up) limits the pulse it can deliver
  { value: "cr2032", mah: 220, pulse: 15e-3 },
  { value: "aa", mah: 2500, pulse: Infinity },
  { value: "18650", mah: 2600, pulse: Infinity },
] as const

type RowId = "mcu" | "sensor" | "oled" | "radio" | "led"

/** A unit's name for a number already formatted ("1" → "hour" in English). */
type Unit = (n: string) => string
const plural = (one: string, many: string): Unit => (n) => `${n} ${n === "1" ? one : many}`
/** "Microcontroller" → "microcontroller" inside a sentence; names that start with an acronym stay as they are. */
const inSentence = (name: string) => (/^[A-Z][a-z]/.test(name) ? name[0].toLowerCase() + name.slice(1) : name)

const COPY = {
  zh: {
    batteries: {
      cr2032: { label: "CR2032 纽扣电池（约 220 mAh）", name: "CR2032" },
      aa: { label: "两节 5 号电池（约 2500 mAh）", name: "两节 5 号电池" },
      "18650": { label: "18650 锂电池（约 2600 mAh）", name: "18650" },
    },
    rows: { mcu: "单片机", sensor: "温湿度传感器", oled: "OLED 屏幕", radio: "无线模块", led: "电源指示灯" } satisfies Record<RowId, string>,
    units: { minutes: (n: string) => `${n} 分钟`, hours: (n: string) => `${n} 小时`, days: (n: string) => `${n} 天`, years: (n: string) => `${n} 年` } as Record<"minutes" | "hours" | "days" | "years", Unit>,
    bars: "各模块占平均电流的比例",
    most: " · 最多",
    notFitted: "没装",
    work: "工作时花掉的",
    idle: "待机时花掉的",
    pulse: (peak: string) => `醒来时的峰值电流有 ${peak}。纽扣电池的内阻有十几欧以上，一般只供得出十几毫安的脉冲；电流再大，电压就被拉垮，单片机直接复位。要么换电池，要么关掉大电流的模块。`,
    awake: (share: string) => `单片机一直醒着，光它自己就要 5 mA，占平均电流的 ${share}。让它在两次测量之间休眠，是电池供电设计的第一步。`,
    led: (share: string) => `一颗常亮的指示灯要 2 mA，是单片机休眠电流的 1000 倍，占了平均电流的 ${share}。电池供电的板子上，指示灯只在需要时闪一下。`,
    radio: (tOn: string, share: string) => `无线模块每次只工作 ${tOn}，却占了平均电流的 ${share}。攒几次数据再一起发，或者缩短每次联网的时间，续航马上变长。`,
    oled: (share: string) => `屏幕点亮时要 15 mA，占平均电流的 ${share}。平时让它熄灭，有人按键时再亮几秒。`,
    idleNote: (share: string) => `现在大半的电花在待机上（占 ${share}）。再拉长唤醒间隔也省不了多少，该盯的是每个器件的待机电流，还有稳压器自己的静态电流。`,
    top: (name: string, tOn: string, share: string) => `耗电最多的是${name}醒着的那 ${tOn}，占平均电流的 ${share}。把唤醒间隔拉长，或者让每次工作更快结束，续航还能再涨。`,
    fiveYears: " 算出来超过 5 年：到这个程度，电池的自放电和寿命才是瓶颈，实际撑不了这么久。",
    title: "温湿度记录器的功耗预算",
    hint: "开关各个模块，调唤醒间隔和每次工作多久，看平均电流和续航怎么变。电流取的是典型量级。",
    period: "每隔多久醒来一次",
    tOn: "每次醒来工作多久",
    battery: "电池",
    sleep: "单片机空闲时休眠",
    sleepHint: "运行 5 mA，休眠 2 μA",
    sensor: "温湿度传感器",
    sensorHint: "测量 1 mA，待机 0.2 μA",
    oledSwitch: "OLED 屏幕（醒来时点亮）",
    oledHint: "点亮 15 mA，熄灭 10 μA",
    radioSwitch: "无线模块（醒来时联网）",
    radioHint: "收发 80 mA，休眠 5 μA（Wi-Fi 的量级）",
    ledSwitch: "电源指示灯（常亮）",
    ledHint: "2 mA，一直亮着",
    duty: "醒着的时间占比",
    avg: "平均电流",
    peak: "醒来时的峰值电流",
    runtime: (name: string) => `续航（${name}）`,
    margin: (d: string) => `留三成余量：${d}`,
  },
  en: {
    batteries: {
      cr2032: { label: "CR2032 coin cell (about 220 mAh)", name: "CR2032" },
      aa: { label: "Two AA cells (about 2500 mAh)", name: "2 × AA" },
      "18650": { label: "18650 lithium cell (about 2600 mAh)", name: "18650" },
    },
    rows: { mcu: "Microcontroller", sensor: "Temp/humidity sensor", oled: "OLED display", radio: "Radio module", led: "Power LED" },
    units: { minutes: plural("minute", "minutes"), hours: plural("hour", "hours"), days: plural("day", "days"), years: plural("year", "years") },
    bars: "Each module's share of the average current",
    most: " · largest",
    notFitted: "Not fitted",
    work: "Spent while working",
    idle: "Spent while idle",
    pulse: (peak: string) =>
      `The peak current when awake is ${peak}. A coin cell's internal resistance is ten-odd ohms or more, so it can usually deliver pulses of only ten-odd milliamps; draw more and the voltage collapses and the microcontroller resets. Either change the battery or turn off the high-current modules.`,
    awake: (share: string) => `The microcontroller never sleeps, and it alone draws 5 mA, ${share} of the average current. Letting it sleep between measurements is the first step in any battery-powered design.`,
    led: (share: string) => `An always-on LED draws 2 mA, 1000 times the microcontroller's sleep current, and takes ${share} of the average current. On a battery-powered board, an indicator should blink only when needed.`,
    radio: (tOn: string, share: string) => `The radio works for only ${tOn} each time, yet takes ${share} of the average current. Save up a few readings and send them together, or shorten each connection, and the battery lasts much longer.`,
    oled: (share: string) => `The display draws 15 mA while lit, ${share} of the average current. Keep it off, and light it for a few seconds when someone presses a button.`,
    idleNote: (share: string) => `Most of the energy now goes to idling (${share}). Stretching the wake interval further won't save much; what to watch is each part's idle current, and the regulator's own quiescent current.`,
    top: (name: string, tOn: string, share: string) => `Most of the energy goes to the ${tOn} the ${inSentence(name)} is awake each time, ${share} of the average current. Stretch the wake interval or finish each wake sooner, and the battery lasts longer still.`,
    fiveYears: " That works out to more than 5 years: at this point the battery's self-discharge and shelf life are the limit, and it won't really last that long.",
    title: "Power budget of the logger",
    hint: "Switch modules on and off, and set the wake interval and how long each wake lasts, to see how the average current and battery life change. The currents are typical orders of magnitude.",
    period: "Wake up every",
    tOn: "Stay awake for",
    battery: "Battery",
    sleep: "MCU sleeps when idle",
    sleepHint: "Running 5 mA, asleep 2 μA",
    sensor: "Temp/humidity sensor",
    sensorHint: "Measuring 1 mA, idle 0.2 μA",
    oledSwitch: "OLED display (lit while awake)",
    oledHint: "Lit 15 mA, off 10 μA",
    radioSwitch: "Radio (connects while awake)",
    radioHint: "Transmitting 80 mA, asleep 5 μA (Wi-Fi levels)",
    ledSwitch: "Power LED (always on)",
    ledHint: "2 mA, lit all the time",
    duty: "Share of time awake",
    avg: "Average current",
    peak: "Peak current when awake",
    runtime: (name: string) => `Battery life (${name})`,
    margin: (d: string) => `With 30% margin: ${d}`,
  },
}

type Copy = typeof COPY.zh

interface Row {
  id: RowId
  on: boolean
  /** Share of the average current spent working / idling, in amps. */
  work: number
  idle: number
  /** Current while working, for the peak. */
  peak: number
}

function duration(hours: number, u: Copy["units"]): string {
  if (hours < 1) return u.minutes(sig(hours * 60, 2))
  if (hours < 72) return u.hours(sig(hours, 3))
  const days = hours / 24
  if (days < 730) return u.days(sig(days, 3))
  return u.years(sig(days / 365, 3))
}

const fmtPeriod = (s: number, u: Copy["units"]) => (s < 60 ? `${sig(s, 3)} s` : s < 3600 ? u.minutes(sig(s / 60, 3)) : u.hours(sig(s / 3600, 3)))

const ROW_H = 38

/** Horizontal bars: each load's share of the average current, split into working and idle parts. */
function ShareBars({ rows, total }: { rows: Row[]; total: number }) {
  const t = useCopy(COPY)
  const [ref, width] = useWidth<HTMLDivElement>(560)
  const w = Math.max(200, width)
  const top = rows.reduce((best, r) => (r.on && r.work + r.idle > best.work + best.idle ? r : best), rows[0])
  return (
    <div ref={ref} className="mx-auto w-full max-w-xl min-w-0">
      <svg width={w} height={rows.length * ROW_H} viewBox={`0 0 ${w} ${rows.length * ROW_H}`} role="img" aria-label={t.bars} className="block max-w-full select-none">
        {rows.map((r, i) => {
          const y = i * ROW_H
          const sum = r.on ? r.work + r.idle : 0
          const workW = total > 0 ? (w * (r.on ? r.work : 0)) / total : 0
          const idleW = total > 0 ? (w * (r.on ? r.idle : 0)) / total : 0
          return (
            <g key={r.id} opacity={r.on ? 1 : 0.45}>
              <text x={0} y={y + 14} className="fill-foreground text-small">
                {t.rows[r.id]}
                {r.on && r.id === top.id ? t.most : ""}
              </text>
              <text x={w} y={y + 14} textAnchor="end" className="tabular fill-muted-foreground text-caption">
                {r.on ? `${formatSI(sum, "A")} · ${percent(total > 0 ? sum / total : 0)}` : t.notFitted}
              </text>
              <rect x={0} y={y + 21} width={w} height={9} rx={2} fill="var(--border)" />
              {workW > 0 && <rect x={0} y={y + 21} width={Math.max(1.5, workW)} height={9} rx={2} fill={trace.current} />}
              {idleW > 0 && <rect x={workW} y={y + 21} width={Math.max(1.5, Math.min(idleW, w - workW))} height={9} rx={2} fill={trace.current} opacity={0.4} />}
            </g>
          )
        })}
      </svg>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="h-2 w-4 rounded-xs" style={{ background: trace.current }} />
          {t.work}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="h-2 w-4 rounded-xs opacity-40" style={{ background: trace.current }} />
          {t.idle}
        </span>
      </p>
    </div>
  )
}

/** Duty-cycled loads on a small battery: who eats the average current, and how long the cell lasts. */
export function PowerBudgetLab() {
  const t = useCopy(COPY)
  const [period, setPeriod] = React.useState(60)
  const [tOn, setTOn] = React.useState(0.2)
  const [battery, setBattery] = React.useState("cr2032")
  const [sleep, setSleep] = React.useState(true)
  const [sensor, setSensor] = React.useState(true)
  const [oled, setOled] = React.useState(false)
  const [radio, setRadio] = React.useState(false)
  const [led, setLed] = React.useState(false)

  const d = Math.min(1, tOn / period)
  const rows: Row[] = [
    { id: "mcu", on: true, work: sleep ? MCU_RUN * d : MCU_RUN, idle: sleep ? MCU_SLEEP * (1 - d) : 0, peak: MCU_RUN },
    { id: "sensor", on: sensor, work: SENSOR_RUN * d, idle: SENSOR_IDLE * (1 - d), peak: SENSOR_RUN },
    { id: "oled", on: oled, work: OLED_RUN * d, idle: OLED_IDLE * (1 - d), peak: OLED_RUN },
    { id: "radio", on: radio, work: RADIO_RUN * d, idle: RADIO_IDLE * (1 - d), peak: RADIO_RUN },
    { id: "led", on: led, work: LED_RUN, idle: 0, peak: LED_RUN },
  ]
  const active = rows.filter((r) => r.on)
  const avg = active.reduce((s, r) => s + r.work + r.idle, 0)
  const peak = active.reduce((s, r) => s + r.peak, 0)
  const idleShare = active.reduce((s, r) => s + r.idle, 0) / avg
  const cell = BATTERIES.find((b) => b.value === battery) ?? BATTERIES[0]
  const hours = cell.mah / (avg * 1000)
  const top = active.reduce((best, r) => (r.work + r.idle > best.work + best.idle ? r : best), active[0])
  const share = percent((top.work + top.idle) / avg)

  let tone: "neutral" | "good" | "warn" | "bad" = hours >= 365 * 24 ? "good" : "neutral"
  let note: string
  if (peak > cell.pulse) {
    tone = "bad"
    note = t.pulse(formatSI(peak, "A"))
  } else if (top.id === "mcu" && !sleep) {
    tone = "warn"
    note = t.awake(share)
  } else if (top.id === "led") {
    tone = "warn"
    note = t.led(share)
  } else if (top.id === "radio") {
    note = t.radio(formatSI(tOn, "s"), share)
  } else if (top.id === "oled") {
    note = t.oled(share)
  } else if (idleShare > 0.5) {
    note = t.idleNote(percent(idleShare))
  } else {
    note = t.top(t.rows[top.id], formatSI(tOn, "s"), share)
  }
  if (tone !== "bad" && hours > 5 * 365 * 24) note += t.fiveYears

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setPeriod(60)
        setTOn(0.2)
        setBattery("cr2032")
        setSleep(true)
        setSensor(true)
        setOled(false)
        setRadio(false)
        setLed(false)
      }}
    >
      <LabStage>
        <ShareBars rows={rows} total={avg} />
      </LabStage>
      <LabControls columns={3}>
        <SliderField label={t.period} value={period} onChange={setPeriod} min={1} max={3600} log format={(v) => fmtPeriod(v, t.units)} />
        <SliderField label={t.tOn} value={tOn} onChange={setTOn} min={0.01} max={5} log unit="s" />
        <ControlField label={t.battery}>
          <Select aria-label={t.battery} className="w-full" value={battery} onValueChange={setBattery} options={BATTERIES.map((b) => ({ value: b.value, label: t.batteries[b.value].label }))} />
        </ControlField>
        <SwitchField label={t.sleep} hint={t.sleepHint} checked={sleep} onChange={setSleep} />
        <SwitchField label={t.sensor} hint={t.sensorHint} checked={sensor} onChange={setSensor} />
        <SwitchField label={t.oledSwitch} hint={t.oledHint} checked={oled} onChange={setOled} />
        <SwitchField label={t.radioSwitch} hint={t.radioHint} checked={radio} onChange={setRadio} />
        <SwitchField label={t.ledSwitch} hint={t.ledHint} checked={led} onChange={setLed} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.duty} value={percent(d, d < 0.1 ? 2 : 0)} />
        <Readout label={t.avg} value={formatSI(avg, "A")} color={trace.current} />
        <Readout label={t.peak} value={formatSI(peak, "A")} />
        <Readout label={t.runtime(t.batteries[cell.value].name)} value={duration(hours, t.units)} sub={t.margin(duration(hours * 0.7, t.units))} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
