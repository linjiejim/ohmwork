import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Capacitor, Inductor, Junction, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Plot, Readout, Schematic, SliderField, Source, Tex, Wire, formatSI, percent, rk4, tex, trace } from "@/lab"

/*
 * Simplified model of a chip's supply pin.
 *
 *   regulator (ideal 3.3 V) ── R_S ── L (supply trace) ──┬── node v (the chip's VDD pin)
 *                                                        ├── C_DIE (the chip's own capacitance)
 *                                                        ├── ESR ── C (decoupling capacitor)
 *                                                        └── i_chip(t) (the chip, a current pulse)
 *
 *   L di/dt = V0 − R_S·i − v
 *   C_DIE dv/dt = i − i_chip − (v − vc) / ESR
 *   C dvc/dt = (v − vc) / ESR
 *
 * Integrated with RK4 at 0.02 ns (the ESR × C_DIE corner is 0.06 ns), sampled every 1 ns.
 * The capacitor's own inductance (ESL) and the trace between it and the pin are left out.
 */
const V0 = 3.3
const R_S = 0.3
const C_DIE = 2e-9
const ESR = 0.03
/** The pulse: starts at 20 ns, 2 ns edges, 40 ns flat top. */
const T0 = 20e-9
const TR = 2e-9
const TW = 40e-9
const T_END = 300e-9
const H = 0.02e-9
const PER_SAMPLE = 50
/** Slider floor that means "no capacitor fitted". */
const NONE = 1e-9

function pulse(t: number, amp: number) {
  if (t < T0) return 0
  if (t < T0 + TR) return (amp * (t - T0)) / TR
  if (t < T0 + TR + TW) return amp
  if (t < T0 + 2 * TR + TW) return amp * (1 - (t - T0 - TR - TW) / TR)
  return 0
}

/** Pin voltage over time, in [ns, V] pairs, plus its lowest and highest value. */
function simulate(c: number, l: number, amp: number) {
  const f = (t: number, [i, v, vc]: number[]) => {
    const ic = c > 0 ? (v - vc) / ESR : 0
    return [(V0 - R_S * i - v) / l, (i - pulse(t, amp) - ic) / C_DIE, c > 0 ? ic / c : 0]
  }
  let y = [0, V0, V0]
  let t = 0
  let min = V0
  let max = V0
  const points: [number, number][] = [[0, V0]]
  const steps = Math.round(T_END / H)
  for (let k = 1; k <= steps; k++) {
    y = rk4(f, t, y, H)
    t = k * H
    min = Math.min(min, y[1])
    max = Math.max(max, y[1])
    if (k % PER_SAMPLE === 0) points.push([t * 1e9, y[1]])
  }
  return { points, min, max }
}

const COPY = {
  zh: {
    goodNone: (amp: string, l: string, drop: string) => `没装去耦电容，但脉冲只有 ${amp}、走线电感只有 ${l}，跌落 ${drop}，还在 5% 以内。电流再大一点就扛不住了。`,
    good: (c: string, drop: string, share: string) => `${c} 的电容把这口电流垫上了：电源脚只跌了 ${drop}（${share}），芯片感觉不到。`,
    warn: (drop: string, none: boolean) => `电源脚跌了 ${drop}，超过 3.3 V 的 5%。${none ? "装一只 100 nF 试试。" : "电容再大一些，或者让稳压器离芯片近一点。"}`,
    bad: (min: string, share: string, none: boolean) => `电源脚跌到 ${min}，少了 ${share}。${none ? "电流全靠走线送过来，被电感挡住了。" : "电容太小，垫不住这么大一口电流。"}芯片可能复位，ADC 读数也会乱。`,
    ring: (max: string) => ` 电流停下的瞬间，电压还会往上冲到 ${max}：这是走线电感和电容在来回振荡。`,
    title: "去耦电容仿真",
    hint: "芯片在 20 ns 时突然抽一口电流。把去耦电容拖到「不装」，再加大走线电感和电流，看电源脚上的电压。",
    circuit: "稳压器经走线电感给芯片供电，芯片电源脚旁接一只去耦电容到地",
    regulator: "稳压器",
    traceL: "走线电感",
    traceSlider: "走线电感",
    cap: "去耦电容",
    capSlider: "去耦电容",
    none: "不装",
    chip: "芯片",
    time: "时间 (ns)",
    pinV: "芯片电源脚电压 (V)",
    pinSeries: "电源脚电压",
    band: "±5% 界限",
    start: "开始抽电流",
    pulse: "脉冲电流",
    min: "最低电压",
    drop: "最大跌落",
    ofRail: (share: string) => `3.3 V 的 ${share}`,
    charge: "一次抽走的电荷 Q",
    rough: "粗估",
    noCap: "没有电容",
    capOnly: "只靠电容供电时的跌落",
  },
  en: {
    goodNone: (amp: string, l: string, drop: string) =>
      `No decoupling capacitor, but the pulse is only ${amp} and the trace inductance only ${l}, so the dip is ${drop}, still within 5%. A little more current and it won't hold.`,
    good: (c: string, drop: string, share: string) => `The ${c} capacitor covers this gulp of current: the supply pin dips only ${drop} (${share}), and the chip doesn't notice.`,
    warn: (drop: string, none: boolean) => `The supply pin dips ${drop}, more than 5% of 3.3 V. ${none ? "Try fitting a 100 nF." : "Use a bigger capacitor, or move the regulator closer to the chip."}`,
    bad: (min: string, share: string, none: boolean) =>
      `The supply pin falls to ${min}, ${share} low. ${none ? "All the current has to come down the trace, and the inductance holds it back." : "The capacitor is too small to cover this much current."} The chip may reset, and ADC readings go wrong too.`,
    ring: (max: string) => ` The moment the current stops, the voltage also overshoots to ${max}: the trace inductance and the capacitor are ringing.`,
    title: "Decoupling simulation",
    hint: "At 20 ns the chip suddenly draws a gulp of current. Drag the decoupling capacitor to “None”, then raise the trace inductance and the current, and watch the voltage on the supply pin.",
    circuit: "A regulator feeds a chip through a trace inductance, with a decoupling capacitor from the chip's supply pin to ground",
    regulator: "Regulator",
    traceL: "Trace L",
    traceSlider: "Trace inductance",
    cap: "Decap",
    capSlider: "Decoupling capacitor",
    none: "None",
    chip: "Chip",
    time: "Time (ns)",
    pinV: "Chip supply pin voltage (V)",
    pinSeries: "Supply pin voltage",
    band: "±5% limits",
    start: "Current pulse starts",
    pulse: "Pulse current",
    min: "Lowest voltage",
    drop: "Largest dip",
    ofRail: (share: string) => `${share} of 3.3 V`,
    charge: "Charge drawn per pulse Q",
    rough: "Rough estimate",
    noCap: "No capacitor",
    capOnly: "The dip if the capacitor alone supplied it",
  },
}

/** A chip draws a sudden current pulse; the decoupling capacitor and the supply trace decide how far its pin voltage dips. */
export function DecouplingLab() {
  const t = useCopy(COPY)
  const [cap, setCap] = React.useState(100e-9)
  const [l, setL] = React.useState(10e-9)
  const [amp, setAmp] = React.useState(0.1)

  const none = cap < NONE * 1.1
  const c = none ? 0 : cap
  const { points, min, max } = React.useMemo(() => simulate(c, l, amp), [c, l, amp])
  const drop = V0 - min
  const over = max - V0
  const share = drop / V0
  const charge = amp * (TW + TR)
  const tone = share <= 0.05 ? "good" : share <= 0.1 ? "warn" : "bad"

  let note: string
  if (tone === "good") {
    note = none ? t.goodNone(formatSI(amp, "A"), formatSI(l, "H"), formatSI(drop, "V")) : t.good(formatSI(c, "F"), formatSI(drop, "V"), percent(share, 1))
  } else if (tone === "warn") {
    note = t.warn(formatSI(drop, "V"), none)
  } else {
    note = t.bad(formatSI(Math.max(0, min), "V"), percent(share), none)
  }
  if (over > 0.05 * V0) note += t.ring(formatSI(max, "V"))

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setCap(100e-9)
        setL(10e-9)
        setAmp(0.1)
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @2xl:grid-cols-[auto_minmax(0,1fr)]">
          {/*
            Source (40, 95) rot 90: + at (40, 65), − at (40, 125); text right from x 62.
            Trace inductor (95, 40): (65…125); wires (40, 65)–(40, 40)–(65, 40) and (125, 40)–(250, 40)–(250, 65); junction (150, 40).
            Decoupling cap (150, 95): (150, 65…125), wire (150, 40)–(150, 65); text right from x 170.
            Chip as a current source (250, 95): (250, 65…125), arrow down; text right from x 272.
            Return wire (40, 125)–(40, 150)–(250, 150)–(250, 125), with (150, 125)–(150, 150) and a junction at (150, 150).
            "VDD" node name at (200, 32).
          */}
          <Schematic width={320} height={165} label={t.circuit}>
            <Wire points={[[40, 65], [40, 40], [65, 40]]} />
            <Wire points={[[125, 40], [250, 40], [250, 65]]} />
            <Junction x={150} y={40} />
            <Wire points={[[150, 40], [150, 65]]} dashed={none} />
            <Wire points={[[40, 125], [40, 150], [250, 150], [250, 125]]} />
            <Wire points={[[150, 125], [150, 150]]} dashed={none} />
            <Junction x={150} y={150} />
            <Source x={40} y={95} rot={90} label={t.regulator} value="3.3 V" />
            <Inductor x={95} y={40} label={t.traceL} value={formatSI(l, "H")} />
            <Capacitor x={150} y={95} rot={90} label={t.cap} value={none ? t.none : formatSI(c, "F")} dim={none} />
            <Source x={250} y={95} rot={90} kind="current" label={t.chip} value={formatSI(amp, "A")} />
            <Label x={200} y={32} color={trace.voltage} weight={500}>
              VDD
            </Label>
          </Schematic>
          <Plot
            height={220}
            x={{ min: 0, max: 300, label: t.time }}
            y={{ min: 2, max: 4.4, label: t.pinV }}
            series={[
              { points, label: t.pinSeries, color: trace.voltage },
              // the ±5% band as series, not labelled reference lines: a label would sit on the trace near 3.3 V
              { fn: () => V0 * 0.95, label: t.band, color: trace.ref, dashed: true, width: 1.25 },
              { fn: () => V0 * 1.05, color: trace.ref, dashed: true, width: 1.25 },
            ]}
            lines={[{ x: T0 * 1e9, label: t.start }]}
            markers={[{ x: points.reduce((best, p) => (p[1] < best[1] ? p : best), points[0])[0], y: min, color: trace.voltage }]}
          />
        </div>
      </LabStage>
      <LabControls columns={3}>
        <SliderField label={t.capSlider} value={cap} onChange={setCap} min={NONE} max={10e-6} log format={(v) => (v < NONE * 1.1 ? t.none : formatSI(v, "F"))} />
        <SliderField label={t.traceSlider} value={l} onChange={setL} min={1e-9} max={30e-9} log unit="H" />
        <SliderField label={t.pulse} value={amp} onChange={setAmp} min={0.01} max={0.3} step={0.01} unit="A" color={trace.current} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.min} value={formatSI(min, "V")} color={trace.voltage} />
        <Readout label={t.drop} value={formatSI(drop, "V")} sub={t.ofRail(percent(share, 1))} />
        <Readout label={t.charge} value={formatSI(charge, "C")} sub={<Tex>{String.raw`${tex.si(amp, "A")} \times 42\,\mathrm{ns}`}</Tex>} />
        <Readout label={<>{t.rough} <Tex>{"Q/C"}</Tex></>} value={none ? t.noCap : formatSI(charge / c, "V")} sub={t.capOnly} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
