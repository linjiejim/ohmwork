import * as React from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, ChevronRight, CircleAlert, RotateCcw } from "lucide-react"
import { Button, IconButton } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Page, PageHeader } from "@/components/ui/page"
import { Segmented } from "@/components/ui/segmented"
import { StateView } from "@/components/ui/state"
import { LESSONS, lessonPath, lessonText } from "@/curriculum/curriculum"
import { useCopy, useLocale, useLocalePath } from "@/i18n/react"
import { fixed, formatSI, parseSI, sig } from "@/lab/format"
import { useKeptState } from "@/lab/hooks"
import { nearestE, parallel } from "@/lab/math"
import { Tex } from "@/lab/Tex"
import { cn } from "@/lib/utils"
import { TOOL_GROUPS, TOOLS, toolGroupLabel, toolPath, toolText, type ToolMeta } from "@/site/tools"
import { ColorCodeLab } from "@/widgets/components/ColorCodeLab"

/*
 * The toolbox as a list–detail page: the tools on the left, one tool on the right. At lg and up the
 * page is exactly the window's height and each column scrolls on its own; every tool is laid out to
 * fit a 1280 × 720 window without scrolling. Below lg it is one column: the list, or one tool with
 * a back button. Each tool has its own URL (/tools/<id>) and keeps what you set for the rest of the visit.
 */

interface InputDef {
  key: string
  label: string
  initial: string
  /** Zero and negative values are fine (a level in dBm). Default: must be > 0. */
  anySign?: boolean
}

interface Result {
  label: string
  /** A symbol or formula set after the label, as TeX. */
  tex?: string
  value: string
}

interface Variant {
  id: string
  label: string
  inputs: InputDef[]
  /** The results, or one sentence saying why these inputs can't work. */
  compute: (v: Record<string, number>) => Result[] | string
}

interface CalcDef {
  formula: React.ReactNode
  variants: Variant[]
}

/** The smallest E24 value that is not below `value`: a resistor that keeps current at or under the target. */
function ceilE24(value: number) {
  const r = nearestE(value, "E24")
  // The nearest value fell below: take the one above it. ×1.1 is past the middle of every E24 step (the widest,
  // 1.3 → 1.5, has its middle at ×1.074) and short of the middle of the step after it (×1.13 at the closest).
  return r < value * 0.9999 ? nearestE(r * 1.1, "E24") : r
}

const C0 = 299_792_458

const COPY = {
  zh: {
    shorthand: "输入框认识工程写法：4.7k、100n、2.4G、20mA、4k7 都可以。",
    back: "返回工具列表",
    reset: "恢复初始值",
    mode: "计算方式",
    needNumber: "填一个数字",
    needPositive: "填一个大于 0 的数，例如 4.7k",
    taughtIn: "讲它的课：",
    missing: "找不到这个工具",
    backToTools: "回到工具箱",
    list: "工具",
    toolbox: "工具箱",
    /** Two formulas side by side. */
    pair: (a: React.ReactNode, b: React.ReactNode) => (
      <>
        {a}，{b}
      </>
    ),
    ohm: { findI: "求电流", findV: "求电压", findR: "求电阻", voltage: "电压", current: "电流", resistance: "电阻", power: "功率" },
    led: {
      supply: "电源电压",
      vf: "LED 压降 Vf",
      target: "目标电流",
      tooLow: "电源电压要高于 LED 压降",
      exact: "计算阻值",
      standard: "选用标准值（E24）",
      actual: "实际电流",
      dissipation: "电阻功耗",
    },
    divider: {
      findOut: "求输出",
      pick: "选电阻",
      vin: "输入电压",
      r1: "上电阻 R1",
      r2: "下电阻 R2",
      vout: "想要的输出",
      out: "输出电压",
      current: "流过分压器的电流",
      zout: "输出阻抗（R1 ∥ R2）",
      cantStepUp: "分压器只能降压，输出要低于输入",
      r1Exact: "R1 计算值",
      r1Standard: "R1 选用标准值（E24）",
      actual: "实际输出",
    },
    rc: { resistance: "电阻", capacitance: "电容", tau: "时间常数 τ", full: "基本充满（5τ）", cutoff: "截止频率" },
    lc: { inductance: "电感", capacitance: "电容", f0: "谐振频率", z0: "特性阻抗" },
    seriesParallel: {
      formula: (parallel: React.ReactNode) => <>串联相加；并联 {parallel}</>,
      series: "串联",
      parallel: "并联",
    },
    battery: {
      formula: "时间 = 容量 / 平均电流",
      capacity: "容量（mAh）",
      current: "平均电流",
      days: (n: string) => `${n} 天`,
      hours: (n: string) => `${n} 小时`,
      minutes: (n: string) => `${n} 分钟`,
      ideal: "理论续航",
      derated: "按 80% 可用容量估算",
    },
    decibel: {
      formula: (voltage: React.ReactNode, power: React.ReactNode, dbm: React.ReactNode) => (
        <>
          电压比 {voltage}，功率比 {power}；{dbm}
        </>
      ),
      toDb: "倍数 → dB",
      fromDb: "dB → 倍数",
      fromDbm: "dBm → 功率",
      ratio: "倍数",
      asVoltage: "当作电压比",
      asPower: "当作功率比",
      db: "分贝值",
      voltageRatio: "电压比",
      powerRatio: "功率比",
      times: (n: string) => `${n} 倍`,
      dbm: "功率（dBm）",
      power: "功率",
      rms50: "50 Ω 上的有效值电压",
    },
    wavelength: { frequency: "频率", lambda: "波长 λ", half: "半波长（偶极子总长）", quarter: "四分之一波长（单极子）" },
    adc: { vref: "参考电压", bits: "位数", steps: "台阶数", lsb: "每个台阶（1 LSB）" },
    astable: { frequency: "频率", high: "高电平时间", low: "低电平时间", duty: "占空比" },
  },
  en: {
    shorthand: "The fields understand engineering notation: 4.7k, 100n, 2.4G, 20mA and 4k7 all work.",
    back: "Back to the tool list",
    reset: "Reset",
    mode: "What to calculate",
    needNumber: "Enter a number",
    needPositive: "Enter a number above 0, like 4.7k",
    taughtIn: "Lesson: ",
    missing: "There's no such tool",
    backToTools: "Back to the toolbox",
    list: "Tools",
    toolbox: "Toolbox",
    pair: (a: React.ReactNode, b: React.ReactNode) => (
      <>
        {a}, {b}
      </>
    ),
    ohm: { findI: "Find I", findV: "Find V", findR: "Find R", voltage: "Voltage", current: "Current", resistance: "Resistance", power: "Power" },
    led: {
      supply: "Supply voltage",
      vf: "LED drop Vf",
      target: "Target current",
      tooLow: "The supply voltage has to be higher than the LED's drop",
      exact: "Calculated value",
      standard: "Standard value (E24)",
      actual: "Actual current",
      dissipation: "Resistor power",
    },
    divider: {
      findOut: "Find output",
      pick: "Pick R1",
      vin: "Input voltage",
      r1: "Top resistor R1",
      r2: "Bottom resistor R2",
      vout: "Wanted output",
      out: "Output voltage",
      current: "Divider current",
      zout: "Output Z (R1 ∥ R2)",
      cantStepUp: "A divider can only step down: the output has to be lower than the input",
      r1Exact: "R1, calculated",
      r1Standard: "R1, standard (E24)",
      actual: "Actual output",
    },
    rc: { resistance: "Resistance", capacitance: "Capacitance", tau: "Time constant τ", full: "Nearly full (5τ)", cutoff: "Cutoff frequency" },
    lc: { inductance: "Inductance", capacitance: "Capacitance", f0: "Resonant frequency", z0: "Impedance Z₀" },
    seriesParallel: {
      formula: (parallel: React.ReactNode) => <>In series they add; in parallel {parallel}</>,
      series: "Series",
      parallel: "Parallel",
    },
    battery: {
      formula: "Time = capacity / average current",
      capacity: "Capacity (mAh)",
      current: "Average current",
      days: (n: string) => `${n} ${n === "1" ? "day" : "days"}`,
      hours: (n: string) => `${n} ${n === "1" ? "hour" : "hours"}`,
      minutes: (n: string) => `${n} ${n === "1" ? "minute" : "minutes"}`,
      ideal: "Runtime in theory",
      derated: "At 80% capacity",
    },
    decibel: {
      formula: (voltage: React.ReactNode, power: React.ReactNode, dbm: React.ReactNode) => (
        <>
          Voltage ratio {voltage}, power ratio {power}; {dbm}
        </>
      ),
      toDb: "Ratio → dB",
      fromDb: "dB → ratio",
      fromDbm: "dBm → W",
      ratio: "Ratio",
      asVoltage: "As a voltage ratio",
      asPower: "As a power ratio",
      db: "Decibels",
      voltageRatio: "Voltage ratio",
      powerRatio: "Power ratio",
      times: (n: string) => `${n}×`,
      dbm: "Power (dBm)",
      power: "Power",
      rms50: "RMS voltage into 50 Ω",
    },
    wavelength: { frequency: "Frequency", lambda: "Wavelength λ", half: "λ/2, whole dipole", quarter: "λ/4, monopole" },
    adc: { vref: "Reference voltage", bits: "Bits", steps: "Steps", lsb: "Each step (1 LSB)" },
    astable: { frequency: "Frequency", high: "Time high", low: "Time low", duty: "Duty cycle" },
  },
}

type Words = typeof COPY.zh

/** The calculators, by tool id (see tools.ts for names and order), in the page's language. */
function makeCalcs(t: Words): Record<string, CalcDef> {
  return {
    ohm: {
      formula: t.pair(<Tex>{"I = V/R"}</Tex>, <Tex>{"P = VI"}</Tex>),
      variants: [
        {
          id: "i",
          label: t.ohm.findI,
          inputs: [
            { key: "v", label: t.ohm.voltage, initial: "5" },
            { key: "r", label: t.ohm.resistance, initial: "1k" },
          ],
          compute: ({ v, r }) => [
            { label: t.ohm.current, value: formatSI(v / r, "A") },
            { label: t.ohm.power, value: formatSI((v * v) / r, "W") },
          ],
        },
        {
          id: "v",
          label: t.ohm.findV,
          inputs: [
            { key: "i", label: t.ohm.current, initial: "20m" },
            { key: "r", label: t.ohm.resistance, initial: "150" },
          ],
          compute: ({ i, r }) => [
            { label: t.ohm.voltage, value: formatSI(i * r, "V") },
            { label: t.ohm.power, value: formatSI(i * i * r, "W") },
          ],
        },
        {
          id: "r",
          label: t.ohm.findR,
          inputs: [
            { key: "v", label: t.ohm.voltage, initial: "3.3" },
            { key: "i", label: t.ohm.current, initial: "1m" },
          ],
          compute: ({ v, i }) => [
            { label: t.ohm.resistance, value: formatSI(v / i, "Ω") },
            { label: t.ohm.power, value: formatSI(v * i, "W") },
          ],
        },
      ],
    },
    led: {
      formula: <Tex>{"R = (V_s - V_f)/I_f"}</Tex>,
      variants: [
        {
          id: "led",
          label: "",
          inputs: [
            { key: "vs", label: t.led.supply, initial: "5" },
            { key: "vf", label: t.led.vf, initial: "2.0" },
            { key: "i", label: t.led.target, initial: "10m" },
          ],
          compute: ({ vs, vf, i }) => {
            if (vs <= vf) return t.led.tooLow
            const exact = (vs - vf) / i
            const std = ceilE24(exact)
            const actual = (vs - vf) / std
            return [
              { label: t.led.exact, value: formatSI(exact, "Ω") },
              { label: t.led.standard, value: formatSI(std, "Ω") },
              { label: t.led.actual, value: formatSI(actual, "A") },
              { label: t.led.dissipation, value: formatSI(actual * actual * std, "W") },
            ]
          },
        },
      ],
    },
    divider: {
      formula: <Tex>{String.raw`V_{\mathrm{out}} = V_{\mathrm{in}} \times R_2/(R_1 + R_2)`}</Tex>,
      variants: [
        {
          id: "out",
          label: t.divider.findOut,
          inputs: [
            { key: "vin", label: t.divider.vin, initial: "12" },
            { key: "r1", label: t.divider.r1, initial: "30k" },
            { key: "r2", label: t.divider.r2, initial: "10k" },
          ],
          compute: ({ vin, r1, r2 }) => [
            { label: t.divider.out, value: formatSI((vin * r2) / (r1 + r2), "V") },
            { label: t.divider.current, value: formatSI(vin / (r1 + r2), "A") },
            { label: t.divider.zout, value: formatSI(parallel(r1, r2), "Ω") },
          ],
        },
        {
          id: "pick",
          label: t.divider.pick,
          inputs: [
            { key: "vin", label: t.divider.vin, initial: "12" },
            { key: "vout", label: t.divider.vout, initial: "3.3" },
            { key: "r2", label: t.divider.r2, initial: "10k" },
          ],
          compute: ({ vin, vout, r2 }) => {
            if (vout >= vin) return t.divider.cantStepUp
            const exact = r2 * (vin / vout - 1)
            const std = nearestE(exact, "E24")
            return [
              { label: t.divider.r1Exact, value: formatSI(exact, "Ω") },
              { label: t.divider.r1Standard, value: formatSI(std, "Ω") },
              { label: t.divider.actual, value: formatSI((vin * r2) / (std + r2), "V") },
            ]
          },
        },
      ],
    },
    rc: {
      formula: t.pair(<Tex>{String.raw`\tau = RC`}</Tex>, <Tex>{String.raw`f_c = 1/(2\pi RC)`}</Tex>),
      variants: [
        {
          id: "rc",
          label: "",
          inputs: [
            { key: "r", label: t.rc.resistance, initial: "10k" },
            { key: "c", label: t.rc.capacitance, initial: "100n" },
          ],
          compute: ({ r, c }) => [
            { label: t.rc.tau, value: formatSI(r * c, "s") },
            { label: t.rc.full, value: formatSI(5 * r * c, "s") },
            { label: t.rc.cutoff, value: formatSI(1 / (2 * Math.PI * r * c), "Hz") },
          ],
        },
      ],
    },
    lc: {
      formula: <Tex>{String.raw`f_0 = 1/(2\pi\sqrt{LC})`}</Tex>,
      variants: [
        {
          id: "lc",
          label: "",
          inputs: [
            { key: "l", label: t.lc.inductance, initial: "10u" },
            { key: "c", label: t.lc.capacitance, initial: "100p" },
          ],
          compute: ({ l, c }) => [
            { label: t.lc.f0, value: formatSI(1 / (2 * Math.PI * Math.sqrt(l * c)), "Hz") },
            { label: t.lc.z0, tex: String.raw`\sqrt{L/C}`, value: formatSI(Math.sqrt(l / c), "Ω") },
          ],
        },
      ],
    },
    "series-parallel": {
      formula: t.seriesParallel.formula(<Tex>{"1/R = 1/R_1 + 1/R_2"}</Tex>),
      variants: [
        {
          id: "combine",
          label: "",
          inputs: [
            { key: "r1", label: "R1", initial: "10k" },
            { key: "r2", label: "R2", initial: "4.7k" },
          ],
          compute: ({ r1, r2 }) => [
            { label: t.seriesParallel.series, value: formatSI(r1 + r2, "Ω") },
            { label: t.seriesParallel.parallel, value: formatSI(parallel(r1, r2), "Ω") },
          ],
        },
      ],
    },
    battery: {
      formula: t.battery.formula,
      variants: [
        {
          id: "battery",
          label: "",
          inputs: [
            { key: "cap", label: t.battery.capacity, initial: "2000" },
            { key: "i", label: t.battery.current, initial: "15m" },
          ],
          compute: ({ cap, i }) => {
            const hours = cap / 1000 / i
            const text = (h: number) => (h >= 48 ? t.battery.days(sig(h / 24)) : h >= 1 ? t.battery.hours(sig(h)) : t.battery.minutes(sig(h * 60)))
            return [
              { label: t.battery.ideal, value: text(hours) },
              { label: t.battery.derated, value: text(hours * 0.8) },
            ]
          },
        },
      ],
    },
    decibel: {
      formula: t.decibel.formula(<Tex>{String.raw`20\log`}</Tex>, <Tex>{String.raw`10\log`}</Tex>, <Tex>{String.raw`0\,\mathrm{dBm} = 1\,\mathrm{mW}`}</Tex>),
      variants: [
        {
          id: "ratio",
          label: t.decibel.toDb,
          inputs: [{ key: "x", label: t.decibel.ratio, initial: "10" }],
          compute: ({ x }) => [
            { label: t.decibel.asVoltage, value: `${fixed(20 * Math.log10(x), 2)} dB` },
            { label: t.decibel.asPower, value: `${fixed(10 * Math.log10(x), 2)} dB` },
          ],
        },
        {
          id: "db",
          label: t.decibel.fromDb,
          inputs: [{ key: "db", label: t.decibel.db, initial: "-3", anySign: true }],
          compute: ({ db }) => [
            { label: t.decibel.voltageRatio, value: t.decibel.times(sig(10 ** (db / 20), 4)) },
            { label: t.decibel.powerRatio, value: t.decibel.times(sig(10 ** (db / 10), 4)) },
          ],
        },
        {
          id: "dbm",
          label: t.decibel.fromDbm,
          inputs: [{ key: "dbm", label: t.decibel.dbm, initial: "20", anySign: true }],
          compute: ({ dbm }) => {
            const w = 10 ** (dbm / 10) / 1000
            return [
              { label: t.decibel.power, value: formatSI(w, "W") },
              { label: t.decibel.rms50, value: formatSI(Math.sqrt(w * 50), "V") },
            ]
          },
        },
      ],
    },
    wavelength: {
      formula: <Tex>{String.raw`\lambda = c/f`}</Tex>,
      variants: [
        {
          id: "wave",
          label: "",
          inputs: [{ key: "f", label: t.wavelength.frequency, initial: "2.4G" }],
          compute: ({ f }) => [
            { label: t.wavelength.lambda, value: formatSI(C0 / f, "m") },
            { label: t.wavelength.half, value: formatSI(C0 / f / 2, "m") },
            { label: t.wavelength.quarter, value: formatSI(C0 / f / 4, "m") },
          ],
        },
      ],
    },
    adc: {
      formula: <Tex>{String.raw`1\,\mathrm{LSB} = V_{\mathrm{ref}}/2^N`}</Tex>,
      variants: [
        {
          id: "adc",
          label: "",
          inputs: [
            { key: "vref", label: t.adc.vref, initial: "3.3" },
            { key: "bits", label: t.adc.bits, initial: "12" },
          ],
          compute: ({ vref, bits }) => {
            const n = Math.min(32, Math.max(1, Math.round(bits)))
            return [
              { label: t.adc.steps, value: (2 ** n).toLocaleString("en-US") },
              { label: t.adc.lsb, value: formatSI(vref / 2 ** n, "V") },
            ]
          },
        },
      ],
    },
    "555": {
      formula: <Tex>{String.raw`f = 1.44/\big((R_A + 2R_B) \times C\big)`}</Tex>,
      variants: [
        {
          id: "555",
          label: "",
          inputs: [
            { key: "ra", label: "RA", initial: "10k" },
            { key: "rb", label: "RB", initial: "47k" },
            { key: "c", label: "C", initial: "10u" },
          ],
          compute: ({ ra, rb, c }) => {
            const high = Math.LN2 * (ra + rb) * c
            const low = Math.LN2 * rb * c
            return [
              { label: t.astable.frequency, value: formatSI(1 / (high + low), "Hz") },
              { label: t.astable.high, value: formatSI(high, "s") },
              { label: t.astable.low, value: formatSI(low, "s") },
              { label: t.astable.duty, value: `${fixed((high / (high + low)) * 100, 1)}%` },
            ]
          },
        },
      ],
    },
  }
}

const CALCS = { zh: makeCalcs(COPY.zh), en: makeCalcs(COPY.en) }

/** Tools that are a lesson widget rather than a calculator. They take a key to keep their state under. */
const WIDGETS: Record<string, React.ComponentType<{ keepAs?: string }>> = {
  "color-code": ColorCodeLab,
}

interface CalcState {
  variant: string
  /** What is typed in each field, by "variant.input". */
  text: Record<string, string>
}

const startState = (def: CalcDef): CalcState => ({
  variant: def.variants[0].id,
  text: Object.fromEntries(def.variants.flatMap((v) => v.inputs.map((i) => [`${v.id}.${i.key}`, i.initial]))),
})

/** The result labels with no values, for while an input can't be read. */
function blankResults(v: Variant): Result[] {
  const r = v.compute(Object.fromEntries(v.inputs.map((i) => [i.key, parseSI(i.initial)])))
  return Array.isArray(r) ? r.map((x) => ({ ...x, value: "—" })) : []
}

/** Tool name as the page title; below lg, a back button to the list sits left of it. */
function ToolHeader({ tool, info, actions }: { tool: ToolMeta; info?: React.ReactNode; actions?: React.ReactNode }) {
  const t = useCopy(COPY)
  const locale = useLocale()
  const navigate = useNavigate()
  const to = useLocalePath()
  return (
    <PageHeader
      back={
        <IconButton label={t.back} className="lg:hidden" onClick={() => navigate(to("/tools"))}>
          <ArrowLeft />
        </IconButton>
      }
      title={toolText(tool, locale).title}
      info={info}
      actions={actions}
    />
  )
}

function LessonLink({ lessonKey }: { lessonKey?: string }) {
  const t = useCopy(COPY)
  const locale = useLocale()
  const to = useLocalePath()
  const ref = LESSONS.find((l) => l.key === lessonKey)
  if (!ref) return null
  return (
    <p className="mt-3 text-small text-muted-foreground">
      {t.taughtIn}
      <Link to={to(lessonPath(ref.key))} className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">
        {lessonText(ref.key, ref.lesson, locale).title}
      </Link>
    </p>
  )
}

/*
 * One calculator, in the lab widgets' shape: the formula where a widget has its picture, then the
 * inputs, then the results. Inputs and results share one grid (4 columns from 576 wide, else 2), so
 * the results line up with the fields above them.
 */
function Calc({ tool, def }: { tool: ToolMeta; def: CalcDef }) {
  const t = useCopy(COPY)
  const locale = useLocale()
  const [state, setState] = useKeptState(`tools.${tool.id}`, () => startState(def))
  const variant = def.variants.find((v) => v.id === state.variant) ?? def.variants[0]
  const field = (key: string) => `${variant.id}.${key}`
  const parsed = variant.inputs.map((input) => {
    const value = parseSI(state.text[field(input.key)] ?? "")
    const bad = !Number.isFinite(value) || (!input.anySign && value <= 0)
    return { input, value, bad }
  })
  const out = parsed.some((p) => p.bad) ? null : variant.compute(Object.fromEntries(parsed.map((p) => [p.input.key, p.value])))
  const problem = typeof out === "string" ? out : null
  const results = Array.isArray(out) ? out : blankResults(variant)
  return (
    <>
      <ToolHeader
        tool={tool}
        info={t.shorthand}
        actions={
          <IconButton label={t.reset} className="text-muted-foreground" onClick={() => setState(startState(def))}>
            <RotateCcw />
          </IconButton>
        }
      />
      <section aria-label={toolText(tool, locale).title} className="@container divide-y overflow-hidden rounded-lg border">
        <p className="bg-sunken px-4 py-4 text-center text-heading">{def.formula}</p>
        <div className="flex flex-col gap-3 px-4 py-4">
          {def.variants.length > 1 && (
            <Segmented
              aria-label={t.mode}
              className="self-start"
              value={variant.id}
              onValueChange={(v) => setState((s) => ({ ...s, variant: v }))}
              options={def.variants.map((v) => ({ value: v.id, label: v.label }))}
            />
          )}
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 @xl:grid-cols-4">
            {parsed.map(({ input, bad }) => (
              <Field key={field(input.key)} label={input.label} error={bad ? (input.anySign ? t.needNumber : t.needPositive) : undefined}>
                <Input
                  inputMode="text"
                  autoComplete="off"
                  spellCheck={false}
                  className="tabular"
                  value={state.text[field(input.key)] ?? ""}
                  onChange={(e) => {
                    const value = e.target.value
                    setState((s) => ({ ...s, text: { ...s.text, [field(input.key)]: value } }))
                  }}
                />
              </Field>
            ))}
          </div>
        </div>
        <div aria-live="polite">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-4 @xl:grid-cols-4">
            {results.map((r) => (
              <div key={r.label} className="min-w-0">
                <dt className="text-small text-muted-foreground">
                  {r.label}
                  {r.tex && (
                    <>
                      {" "}
                      <Tex>{r.tex}</Tex>
                    </>
                  )}
                </dt>
                <dd className="tabular text-title font-semibold">{r.value}</dd>
              </div>
            ))}
          </dl>
          {problem && (
            <p className="flex items-start gap-1.5 border-t px-4 py-2.5 text-small text-warning">
              <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              {problem}
            </p>
          )}
        </div>
      </section>
      <LessonLink lessonKey={tool.lesson} />
    </>
  )
}

function ToolDetail({ tool }: { tool: ToolMeta }) {
  const calc = CALCS[useLocale()][tool.id]
  if (calc) return <Calc tool={tool} def={calc} />
  const Widget = WIDGETS[tool.id]
  if (!Widget) return <Missing />
  return (
    <>
      <ToolHeader tool={tool} />
      {/* the widget brings the margins it has in a lesson; here the page header spaces it */}
      <div className="*:my-0">
        <Widget keepAs={`tools.${tool.id}`} />
      </div>
      <LessonLink lessonKey={tool.lesson} />
    </>
  )
}

function Missing() {
  const t = useCopy(COPY)
  const navigate = useNavigate()
  const to = useLocalePath()
  return <StateView kind="empty" title={t.missing} action={<Button onClick={() => navigate(to("/tools"))}>{t.backToTools}</Button>} />
}

const WIDE = "(min-width: 64rem)" // Tailwind's lg, where the page splits into two columns

function useMediaQuery(query: string) {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const mq = window.matchMedia(query)
      mq.addEventListener("change", onChange)
      return () => mq.removeEventListener("change", onChange)
    },
    [query],
  )
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}

const itemClass = cn(
  "flex h-(--nav-item-h) w-full items-center gap-2 rounded-md px-2 text-body text-muted-foreground",
  "transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground [&_svg]:size-4 [&_svg]:shrink-0",
)
// the current tool looks like the current page in the sidebar (NavItem): fill and full-strength text, no bar
const currentClass = "bg-pressed font-medium text-foreground hover:bg-pressed"

/** Everyday calculators and the colour-code reader, one at a time. */
export function ToolsPage() {
  const t = useCopy(COPY)
  const locale = useLocale()
  const to = useLocalePath()
  const { toolId } = useParams()
  const navigate = useNavigate()
  const wide = useMediaQuery(WIDE)
  // a wide screen has room for a tool beside the list, so /tools opens the first one; a narrow one shows the list
  const tool = toolId === undefined ? (wide ? TOOLS[0] : undefined) : TOOLS.find((t) => t.id === toolId)
  const showDetail = tool !== undefined || toolId !== undefined
  React.useEffect(() => {
    if (toolId === undefined && wide) navigate(to(toolPath(TOOLS[0].id)), { replace: true })
  }, [toolId, wide, navigate, to])

  const list = React.useRef<HTMLElement>(null)
  const detail = React.useRef<HTMLDivElement>(null)
  const refocus = React.useRef(false)

  // ↑ / ↓ or K / J step through the tools, as in every list–detail view. Keys typed into a field,
  // held with ⌘ / Ctrl / Alt, or meant for a control or a layer above the page are left alone.
  const index = tool ? TOOLS.indexOf(tool) : -1
  React.useEffect(() => {
    if (index < 0) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return
      const step = e.key === "ArrowDown" || e.key === "j" ? 1 : e.key === "ArrowUp" || e.key === "k" ? -1 : 0
      if (!step) return
      const target = e.target instanceof HTMLElement ? e.target : null
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return
      if (target?.closest('[role="listbox"], [role="menu"]') || document.querySelector('[role="dialog"], [role="alertdialog"]')) return
      const next = TOOLS[index + step]
      if (!next) return
      e.preventDefault()
      refocus.current = !!list.current?.contains(document.activeElement)
      // stepping replaces the history entry: Back leaves the toolbox instead of replaying every step
      navigate(to(toolPath(next.id)), { replace: true })
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [index, navigate, to])

  // a new tool starts at its top, its row stays in view in the list, and focus follows a key press made in the list
  React.useEffect(() => {
    if (detail.current) detail.current.scrollTop = 0
    const row = list.current?.querySelector<HTMLElement>('[aria-current="page"]')
    row?.scrollIntoView({ block: "nearest" })
    if (refocus.current) row?.focus()
    refocus.current = false
  }, [tool?.id])

  return (
    <Page width="full" fill className="flex-row p-0 max-sm:p-0">
      <nav
        ref={list}
        aria-label={t.list}
        className={cn(
          "w-full overflow-y-auto px-(--space-page) pb-10 pt-(--space-page) max-sm:px-4 max-sm:pt-4",
          "lg:w-60 lg:shrink-0 lg:border-r lg:px-2 lg:pb-3",
          showDetail && "max-lg:hidden",
        )}
      >
        {/* on a wide screen the sidebar already says where you are and the tool's name is the title */}
        <PageHeader title={t.toolbox} className="lg:hidden" />
        {TOOL_GROUPS.map((group, g) => (
          <div key={group.label} className="mt-4 first-of-type:mt-0">
            <div id={`tool-group-${g}`} className="mb-1 px-2 text-caption font-medium text-faint-foreground">
              {toolGroupLabel(group, locale)}
            </div>
            <ul aria-labelledby={`tool-group-${g}`} className="flex flex-col gap-px">
              {group.tools.map((item) => (
                <li key={item.id}>
                  <Link to={to(toolPath(item.id))} aria-current={item === tool ? "page" : undefined} className={cn(itemClass, item === tool && currentClass)}>
                    <item.icon aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{toolText(item, locale).title}</span>
                    <ChevronRight aria-hidden className="text-faint-foreground lg:hidden" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {showDetail && (
        <div ref={detail} className="min-w-0 flex-1 overflow-y-auto px-(--space-page) py-(--space-page) max-sm:px-4 max-sm:pt-4">
          <div className="mx-auto max-w-[720px]">{tool ? <ToolDetail key={tool.id} tool={tool} /> : <Missing />}</div>
        </div>
      )}
    </Page>
  )
}
