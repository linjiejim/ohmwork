import * as React from "react"
import { useCopy } from "@/i18n/react"
import { ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, Segmented, SliderField, fixed, percent, sig, trace } from "@/lab"
import type { Regulator } from "@/widgets/power/ldo"
import { CELL, PROPOSED, daily, lasts, rail, type Part } from "./review"

const PARTS: Part[] = ["regulator", "mcu", "pump", "divider", "sleep"]
const PART_COLOR: Record<Part, string> = { regulator: trace.power, mcu: trace.current, pump: trace.third, divider: trace.second, sleep: trace.fourth }

const COPY = {
  zh: {
    title: "改一个零件，再算一遍",
    hint: "先只换稳压器，看续航和 3.3 V 各变了多少。再调醒来的间隔，看哪一项最值得省。",
    reg: "稳压器",
    old: "AMS1117",
    modern: "低静态 LDO",
    every: "每隔多久醒一次",
    minutes: (n: number) => `${n} 分钟`,
    awake: "每次醒多久",
    water: "每天浇水",
    seconds: (n: string) => `${n} s`,
    parts: { regulator: "稳压器自己", mcu: "ESP32 醒着", pump: "水泵", divider: "分压电阻", sleep: "ESP32 睡觉" } as Record<Part, string>,
    perDay: "mAh / 天",
    aria: "3.3 V 电源随电池电压的变化",
    x: "电池电压 (V)",
    y: "稳压器输出 (V)",
    out: "稳压器输出",
    target: "需要 3.3 V",
    total: "每天耗电",
    days: "续航",
    unit: (d: number) => `${d} 天`,
    low: "电池 3.7 V 时输出",
    bad: (share: string, days: number) => `稳压器自己吃掉了 ${share} 的电，而且整条放电曲线上都给不出 3.3 V。这一个零件，让其他省电的功夫全白费：续航 ${days} 天。`,
    good: (name: string, share: string, days: number) => `现在最费电的是「${name}」，占 ${share}。续航 ${days} 天。接着往下省，就从它开始。`,
  },
  en: {
    title: "Change one part, do the sums again",
    hint: "Swap only the regulator first and see what happens to the battery life and to the 3.3 V. Then change the wake interval and find what is most worth saving.",
    reg: "Regulator",
    old: "AMS1117",
    modern: "Micropower LDO",
    every: "Wake up every",
    minutes: (n: number) => `${n} min`,
    awake: "Awake each time",
    water: "Watering per day",
    seconds: (n: string) => `${n} s`,
    parts: { regulator: "The regulator itself", mcu: "ESP32 awake", pump: "Pump", divider: "Divider", sleep: "ESP32 asleep" },
    perDay: "mAh / day",
    aria: "The 3.3 V supply against battery voltage",
    x: "Battery voltage (V)",
    y: "Regulator output (V)",
    out: "Regulator output",
    target: "3.3 V wanted",
    total: "Used per day",
    days: "Battery life",
    unit: (d: number) => `${d} days`,
    low: "Output at 3.7 V",
    bad: (share: string, days: number) => `The regulator itself takes ${share} of the energy, and it can't deliver 3.3 V anywhere on the discharge curve. This one part undoes every other saving: ${days} days.`,
    good: (name: string, share: string, days: number) => `The biggest consumer is now “${name}”, at ${share}. The battery lasts ${days} days. That is where to save next.`,
  },
}

/** The waterer's energy a day, part by part, and what its regulator can still deliver as the cell runs down. */
export function WatererBudgetLab() {
  const t = useCopy(COPY)
  const [reg, setReg] = React.useState<Regulator>(PROPOSED.reg)
  const [every, setEvery] = React.useState(PROPOSED.every)
  const [awake, setAwake] = React.useState(PROPOSED.awake)
  const [water, setWater] = React.useState(PROPOSED.water)
  const plan = { reg, every, awake, water }
  const use = daily(plan)
  const { perDay, days } = lasts(plan)
  const top = PARTS.reduce((a, b) => (use[b] > use[a] ? b : a))
  const most = Math.max(...PARTS.map((p) => use[p]))

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setReg(PROPOSED.reg)
        setEvery(PROPOSED.every)
        setAwake(PROPOSED.awake)
        setWater(PROPOSED.water)
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-8 gap-y-5 @xl:grid-cols-2">
          <dl className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 text-small">
            {PARTS.map((p) => (
              <React.Fragment key={p}>
                <dt>{t.parts[p]}</dt>
                <dd aria-hidden className="h-3 rounded-sm bg-muted">
                  <div className="h-full rounded-sm" style={{ width: `${Math.max(0.5, (100 * use[p]) / most)}%`, background: PART_COLOR[p] }} />
                </dd>
                <dd className="tabular text-right font-medium">{sig(use[p], 2)}</dd>
              </React.Fragment>
            ))}
            <dt className="col-span-3 text-right text-caption text-muted-foreground">{t.perDay}</dt>
          </dl>
          <Plot
            height={210}
            ariaLabel={t.aria}
            x={{ min: CELL.empty, max: CELL.full, label: t.x, ticks: [3, 3.3, 3.6, 3.9, 4.2] }}
            y={{ min: 1.5, max: 3.6, label: t.y, ticks: [1.5, 2, 2.5, 3, 3.3] }}
            series={[{ fn: (v) => rail(v, reg), label: t.out, color: trace.voltage }]}
            lines={[{ y: 3.3, label: t.target, color: trace.good }]}
          />
        </div>
      </LabStage>
      <LabControls>
        <ControlField label={t.reg}>
          <Segmented
            aria-label={t.reg}
            value={reg}
            onValueChange={setReg}
            options={[
              { value: "ams1117", label: t.old },
              { value: "modern", label: t.modern },
            ]}
          />
        </ControlField>
        <SliderField label={t.every} value={every} onChange={setEvery} min={1} max={120} step={1} format={t.minutes} />
        <SliderField label={t.awake} value={awake} onChange={setAwake} min={0.5} max={15} step={0.5} format={(v) => t.seconds(fixed(v, 1))} color={trace.current} />
        <SliderField label={t.water} value={water} onChange={setWater} min={0} max={600} step={10} format={(v) => t.seconds(String(v))} color={trace.third} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.days} value={t.unit(Math.round(days))} color={trace.good} />
        <Readout label={t.total} value={`${sig(perDay, 3)} mAh`} />
        <Readout label={t.low} value={`${fixed(rail(CELL.mid, reg), 1)} V`} color={trace.voltage} />
      </LabReadouts>
      <LabNote tone={reg === "ams1117" ? "bad" : "good"}>{reg === "ams1117" ? t.bad(percent(use.regulator / perDay, 0), Math.round(days)) : t.good(t.parts[top], percent(use[top] / perDay, 0), Math.round(days))}</LabNote>
    </Lab>
  )
}
