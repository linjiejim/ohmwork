import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, SliderField, clamp, formatSI, percent, sig, trace } from "@/lab"
import { LEG, edge } from "./bridge"

const INITIAL = { dead: 0, tOff: 150e-9, f: 20e3 }
const ns = 1e-9
/** The window drawn: from 100 ns before the command to 700 ns after. */
const [FROM, TO] = [-100, 700]
const FLOOR = 1e-3

const COPY = {
  zh: {
    title: "死区时间",
    hint: "0 ns 时让上管关、下管开。先看两条带子重叠的那一段，再把死区加上去，直到不重叠；继续加，看损耗又怎么变。",
    high: "上管导通",
    low: "下管导通",
    time: "时间 (ns)",
    aria: "上管和下管实际导通的时间段",
    lossAria: "多出来的损耗随死区时间变化的曲线",
    dead: "死区时间",
    loss: "多出来的损耗 (W)",
    lossSeries: "直通加体二极管的损耗",
    tOff: "管子关断要",
    f: "PWM 频率",
    overlap: "同时导通",
    peak: "直通电流峰值",
    extra: "多出来的损耗",
    share: "死区占一个周期",
    bad: (o: string, a: string, w: string) => `上管还没关断，下管已经开了，重叠 ${o}。电流冲到 ${a}，每个周期两次，多烧 ${w}。`,
    good: (w: string) => `上管关断以后下管才开。死区里电流走体二极管，多出 ${w}，代价很小。`,
    long: (w: string, d: string) => `不会直通了，但死区太长：电流一直走压降 0.8 V 的体二极管，多出 ${w}，而且每个周期有 ${d} 的时间没在驱动。够用就行。`,
  },
  en: {
    title: "Dead time",
    hint: "At 0 ns the upper transistor is told to go off and the lower to go on. Look at where the two bars overlap, then add dead time until they don't. Keep adding and watch what the loss does.",
    high: "Upper on",
    low: "Lower on",
    time: "Time (ns)",
    aria: "When the upper and lower transistors actually conduct",
    lossAria: "Extra loss against dead time",
    dead: "Dead time",
    loss: "Extra loss (W)",
    lossSeries: "Shoot-through plus body-diode loss",
    tOff: "Turn-off takes",
    f: "PWM frequency",
    overlap: "Both on",
    peak: "Peak shoot-through",
    extra: "Extra loss",
    share: "Dead time per period",
    bad: (o: string, a: string, w: string) => `The lower transistor is on before the upper one is off: they overlap for ${o}. The current shoots up to ${a}, twice every period, and burns an extra ${w}.`,
    good: (w: string) => `The lower one turns on only after the upper one is off. During the dead time the current takes the body diode, which costs just ${w}.`,
    long: (w: string, d: string) => `No shoot-through, but the dead time is too long: the current keeps going through the body diode and its 0.8 V drop, costing ${w}, and for ${d} of every period nothing is driving the motor. Enough is enough.`,
  },
}

/** One leg changing over: how long both transistors conduct, and what too little or too much dead time costs. */
export function DeadTimeLab() {
  const t = useCopy(COPY)
  const [dead, setDead] = React.useState(INITIAL.dead)
  const [tOff, setTOff] = React.useState(INITIAL.tOff)
  const [f, setF] = React.useState(INITIAL.f)
  const e = edge(dead, tOff, f)
  const extra = e.shoot + e.diode
  const share = 2 * dead * f
  const off = tOff / ns
  const on = (dead + LEG.tOn) / ns
  const long = e.overlap === 0 && dead + LEG.tOn > tOff + 200 * ns

  // each transistor as a bar: a filled strip while it conducts
  const strip = (a: number, z: number, y: number): [number, number][] => [
    [a, y],
    [z, y],
  ]

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setDead(INITIAL.dead)
        setTOff(INITIAL.tOff)
        setF(INITIAL.f)
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-2">
          <Plot
            height={200}
            hover={false}
            ariaLabel={t.aria}
            x={{ min: FROM, max: TO, label: t.time, ticks: [0, 200, 400, 600] }}
            y={{ min: 0, max: 3, ticks: [], label: "" }}
            series={[
              { points: strip(FROM, off, 2), label: t.high, color: trace.voltage, width: 14 },
              { points: strip(on, TO, 1), label: t.low, color: trace.second, width: 14 },
            ]}
            lines={[...(e.overlap > 0 ? [{ x: on, color: trace.power }, { x: off, color: trace.power }] : [{ x: off }, { x: on }])]}
          />
          <Plot
            height={220}
            ariaLabel={t.lossAria}
            x={{ min: 0, max: 600, label: `${t.dead} (ns)` }}
            y={{ min: FLOOR, max: 200, log: true, label: t.loss, format: (v) => sig(v, 2) }}
            series={[
              {
                fn: (d) => {
                  const x = edge(d * ns, tOff, f)
                  return Math.max(FLOOR, x.shoot + x.diode)
                },
                label: t.lossSeries,
                color: trace.power,
              },
            ]}
            markers={[{ x: dead / ns, y: clamp(extra, FLOOR, 200), label: formatSI(extra, "W"), color: trace.power }]}
          />
        </div>
      </LabStage>
      <LabControls columns={3}>
        <SliderField label={t.dead} value={dead / ns} onChange={(v) => setDead(v * ns)} min={0} max={600} step={10} format={(v) => `${Math.round(v)} ns`} />
        <SliderField label={t.tOff} value={off} onChange={(v) => setTOff(v * ns)} min={50} max={400} step={10} format={(v) => `${Math.round(v)} ns`} color={trace.voltage} />
        <SliderField label={t.f} value={f} onChange={setF} min={5e3} max={1e5} log unit="Hz" />
      </LabControls>
      <LabReadouts>
        <Readout label={t.overlap} value={e.overlap > 0 ? `${Math.round(e.overlap / ns)} ns` : "0"} />
        <Readout label={t.peak} value={formatSI(e.peak, "A")} color={trace.current} />
        <Readout label={t.extra} value={formatSI(extra, "W")} color={trace.power} />
        <Readout label={t.share} value={percent(share, 1)} />
      </LabReadouts>
      <LabNote tone={e.overlap > 0 ? "bad" : long ? "warn" : "good"}>
        {e.overlap > 0 ? t.bad(`${Math.round(e.overlap / ns)} ns`, formatSI(e.peak, "A"), formatSI(extra, "W")) : long ? t.long(formatSI(extra, "W"), percent(share, 1)) : t.good(formatSI(extra, "W"))}
      </LabNote>
    </Lab>
  )
}
