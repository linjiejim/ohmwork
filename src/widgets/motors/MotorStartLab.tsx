import * as React from "react"
import { useCopy } from "@/i18n/react"
import { ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, Segmented, SliderField, fixed, formatSI, trace } from "@/lab"
import { NO_LOAD_A, R, STALL_A, stallHeating, startUp } from "./dc"

type Mode = "start" | "stall"

const INITIAL = { mode: "start" as Mode, v: 12, j: 1e-5, ramp: 0 }
/** Seconds shown when starting, and when held still. */
const START_S = 1
const STALL_S = 30
/** Class B insulation is good to 130 °C. The catalogue doesn't give this motor's class. */
const LIMIT_C = 130

const COPY = {
  zh: {
    title: "起动和堵转",
    hint: "先看通电那一下的电流尖峰，把「缓起动」拉长再看。然后切到「卡住」，看绕组多久过热。",
    mode: "转子",
    start: "能转",
    stall: "卡住",
    v: "电压",
    j: "带的转盘",
    ramp: "缓起动时间",
    none: "不用",
    time: "时间 (s)",
    amps: "电流 (A)",
    degrees: "绕组温度 (°C)",
    current: "电流",
    temp: "绕组温度",
    startAria: "起动时电流随时间的变化",
    stallAria: "堵转时绕组温度随时间的变化",
    limit: "B 级绝缘上限 130 °C",
    stallLine: "堵转电流",
    peak: "电流峰值",
    settle: "稳定后的电流",
    ratio: (x: string) => `稳定时的 ${x} 倍`,
    heat: "开始时的发热",
    reach: "升到 130 °C",
    never: "30 s 内没到",
    seconds: (s: string) => `${s} s`,
    hard: (peak: string) => `刚通电时转子还没动，反电动势是 0，电流一下冲到 ${peak}，和堵转一样大。转起来以后反电动势升高，电流才降下去。`,
    soft: (peak: string, ramp: string) => `电压用 ${ramp} 慢慢升上去，反电动势跟得上，峰值降到 ${peak}。用 PWM 把占空比从 0 往上加就是这个效果。`,
    burn: (s: string, w: string) => `${w} 都闷在绕组的铜里，${s} 就到了绝缘的上限，漆皮开始坏，接着匝间短路。堵转要尽快断电。`,
    slow: (w: string) => `电压低，堵转发热只有 ${w}，烧得慢一些，但热量一直在积。`,
    wheel: (x: number): string => (x < 2e-6 ? "很小" : x < 2e-5 ? "中等" : "很沉"),
  },
  en: {
    title: "Starting and stalling",
    hint: "First look at the current spike at switch-on, then lengthen the soft start. Then switch to “Held” and see how soon the winding overheats.",
    mode: "Rotor",
    start: "Free",
    stall: "Held",
    v: "Voltage",
    j: "Wheel on the shaft",
    ramp: "Soft-start time",
    none: "None",
    time: "Time (s)",
    amps: "Current (A)",
    degrees: "Winding temperature (°C)",
    current: "Current",
    temp: "Winding temperature",
    startAria: "Current over time as the motor starts",
    stallAria: "Winding temperature over time with the rotor held",
    limit: "Class B limit, 130 °C",
    stallLine: "Stall current",
    peak: "Peak current",
    settle: "Current once running",
    ratio: (x: string) => `${x}× the running current`,
    heat: "Heat at first",
    reach: "Reaches 130 °C",
    never: "Not within 30 s",
    seconds: (s: string) => `${s} s`,
    hard: (peak: string) => `At switch-on the rotor hasn't moved, so there is no back-EMF and the current jumps to ${peak}, as high as in a stall. It falls only as the motor speeds up and the back-EMF grows.`,
    soft: (peak: string, ramp: string) => `The voltage climbs over ${ramp}, the back-EMF keeps up, and the peak drops to ${peak}. Raising a PWM duty cycle from 0 does exactly this.`,
    burn: (s: string, w: string) => `All ${w} stays in the winding's copper. After ${s} it reaches the insulation's limit; the enamel fails and turns short together. Cut the power quickly when a motor stalls.`,
    slow: (w: string) => `At this voltage a stall makes only ${w}. It burns more slowly, but the heat keeps piling up.`,
    wheel: (x: number): string => (x < 2e-6 ? "very light" : x < 2e-5 ? "medium" : "heavy"),
  },
}

/** What the first instant and a jammed shaft have in common: no back-EMF, so the winding resistance alone sets the current. */
export function MotorStartLab() {
  const t = useCopy(COPY)
  const [mode, setMode] = React.useState<Mode>(INITIAL.mode)
  const [v, setV] = React.useState(INITIAL.v)
  const [j, setJ] = React.useState(INITIAL.j)
  const [ramp, setRamp] = React.useState(INITIAL.ramp)
  const starting = mode === "start"

  const start = React.useMemo(() => startUp(v, j, ramp, START_S), [v, j, ramp])
  const hot = React.useMemo(() => stallHeating(v, STALL_S), [v])
  const reach = hot.temp.find(([, c]) => c >= LIMIT_C)?.[0]
  const heat = (v * v) / R

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setMode(INITIAL.mode)
        setV(INITIAL.v)
        setJ(INITIAL.j)
        setRamp(INITIAL.ramp)
      }}
    >
      <LabStage>
        {starting ? (
          <Plot
            height={230}
            ariaLabel={t.startAria}
            x={{ min: 0, max: START_S, label: t.time }}
            y={{ min: 0, max: 5.5, label: t.amps, ticks: [0, 1, 2, 3, 4, 5] }}
            series={[{ points: start.current, label: t.current, color: trace.current, area: true }]}
            lines={[{ y: v / R, label: t.stallLine }]}
          />
        ) : (
          <Plot
            height={230}
            ariaLabel={t.stallAria}
            x={{ min: 0, max: STALL_S, label: t.time }}
            y={{ min: 0, max: 400, label: t.degrees, ticks: [0, 100, 200, 300, 400] }}
            series={[{ points: hot.temp, label: t.temp, color: trace.power, area: true }]}
            lines={[{ y: LIMIT_C, label: t.limit }]}
            markers={reach == null ? undefined : [{ x: reach, y: LIMIT_C, label: t.seconds(fixed(reach, 1)), color: trace.power }]}
          />
        )}
      </LabStage>
      <LabControls>
        <ControlField label={t.mode}>
          <Segmented
            aria-label={t.mode}
            value={mode}
            onValueChange={setMode}
            options={[
              { value: "start", label: t.start },
              { value: "stall", label: t.stall },
            ]}
          />
        </ControlField>
        <SliderField label={t.v} value={v} onChange={setV} min={3} max={12} step={0.5} format={(x) => `${fixed(x, 1)} V`} color={trace.voltage} />
        <SliderField label={t.j} value={j} onChange={setJ} min={1e-6} max={5e-5} log format={t.wheel} disabled={!starting} />
        <SliderField label={t.ramp} value={ramp} onChange={setRamp} min={0} max={0.8} step={0.05} format={(x) => (x === 0 ? t.none : formatSI(x, "s"))} disabled={!starting} />
      </LabControls>
      {starting ? (
        <LabReadouts>
          <Readout label={t.peak} value={formatSI(start.peak, "A")} sub={t.ratio(fixed(start.peak / NO_LOAD_A, 0))} color={trace.current} />
          <Readout label={t.settle} value={formatSI(NO_LOAD_A, "A")} />
        </LabReadouts>
      ) : (
        <LabReadouts>
          <Readout label={t.stallLine} value={formatSI(v / R, "A")} color={trace.current} />
          <Readout label={t.heat} value={formatSI(heat, "W")} color={trace.power} />
          <Readout label={t.reach} value={reach == null ? t.never : t.seconds(fixed(reach, 1))} />
        </LabReadouts>
      )}
      <LabNote tone={starting ? (start.peak > 0.6 * STALL_A ? "warn" : "good") : reach != null && reach < STALL_S ? "bad" : "warn"}>
        {starting ? (ramp > 0 ? t.soft(formatSI(start.peak, "A"), formatSI(ramp, "s")) : t.hard(formatSI(start.peak, "A"))) : reach != null ? t.burn(t.seconds(fixed(reach, 1)), formatSI(heat, "W")) : t.slow(formatSI(heat, "W"))}
      </LabNote>
    </Lab>
  )
}
