import * as React from "react"
import { Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, SliderField, fixed, formatSI, percent, sig, trace } from "@/lab"
import { useCopy } from "@/i18n/react"
import { DURATION, V_CUTOFF, formatHours, openCircuitVoltage } from "./battery-model"

const STEPS = 400
const CAPACITY_MAX = 5000

interface Discharge {
  /** [discharged capacity in mAh, volts] */
  open: [number, number][]
  loaded: [number, number][]
  /** Capacity delivered before the terminal voltage reaches the cut-off, mAh. */
  delivered: number
  /** Energy delivered, Wh. */
  energy: number
}

/*
 * Terminal voltage = open-circuit voltage(state of charge) − I × r, followed
 * from full until it reaches the cut-off voltage. The area under the loaded
 * curve is the energy the load actually gets.
 */
function discharge(capacity: number, current: number, r: number): Discharge {
  const open: [number, number][] = []
  const loaded: [number, number][] = []
  let delivered = 0
  let energy = 0
  let done = false
  let prevV = 0
  let prevX = 0
  for (let k = 0; k <= STEPS; k++) {
    const soc = 1 - k / STEPS
    const ocv = openCircuitVoltage(soc)
    const v = ocv - current * r
    const x = (1 - soc) * capacity
    open.push([x, ocv])
    if (!done) {
      if (v <= V_CUTOFF) {
        if (k > 0) {
          // the exact point where the curve crosses the cut-off line
          const xCut = prevX + ((prevV - V_CUTOFF) / (prevV - v)) * (x - prevX)
          loaded.push([xCut, V_CUTOFF])
          energy += (((prevV + V_CUTOFF) / 2) * (xCut - prevX)) / 1000
          delivered = xCut
        }
        done = true
      } else {
        loaded.push([x, v])
        if (k > 0) energy += (((prevV + v) / 2) * (x - prevX)) / 1000
        delivered = x
      }
    }
    prevV = v
    prevX = x
  }
  return { open, loaded, delivered, energy }
}

const COPY = {
  zh: {
    duration: DURATION.zh,
    dead: (i: string, r: string, sag: string, cutoff: string) => `${i} 流过 ${r} 的内阻，压降就有 ${sag}。一接上负载，端电压立刻低于 ${cutoff} V 的截止电压，保护板会马上切断，一点电也放不出来。`,
    early: (sag: string, share: string) => `内阻上的压降 ${sag} 让端电压提前碰到截止线，只放出了标称容量的 ${share}。剩下的电还在电池里，只是这么大的电流取不出来。`,
    fast: (c: string, heat: string) => `${c}C 放电，超过了容量型电芯常见的 1C–2C 上限，要用动力型电芯才行。内阻发热 ${heat}，电池会明显发烫。`,
    normal: (sag: string, heat: string, cutoff: string, share: string) => `带上负载后，端电压整体比空载低 ${sag}（内阻发热 ${heat}）。到 ${cutoff} V 截止时放出了标称容量的 ${share}。`,
    title: "锂电池放电曲线",
    hint: "加大负载电流或内阻，看端电压曲线怎么整体下沉，又在哪里提前碰到 3.0 V 截止线。",
    xLabel: "已放出的容量 (mAh)",
    yLabel: "电压 (V)",
    open: "空载电压（开路）",
    loaded: "带负载的端电压",
    cutoff: (v: string) => `截止电压 ${v} V`,
    current: "负载电流",
    currentValue: (i: string, c: string) => `${i}（${c}C）`,
    capacity: "电池容量",
    r: "电池内阻",
    runtime: "续航时间",
    delivered: "放出的容量",
    share: (p: string) => `标称容量的 ${p}`,
    average: "平均电压",
    energy: "放出的能量",
    energySub: "平均电压 × 容量",
  },
  en: {
    duration: DURATION.en,
    dead: (i: string, r: string, sag: string, cutoff: string) =>
      `${i} through the ${r} internal resistance drops ${sag}. As soon as the load is connected, the terminal voltage falls below the ${cutoff} V cut-off, the protection board disconnects at once, and no charge comes out at all.`,
    early: (sag: string, share: string) =>
      `The ${sag} drop across the internal resistance makes the terminal voltage hit the cut-off line early, so only ${share} of the rated capacity comes out. The rest is still in the battery; it just can't be drawn at this current.`,
    fast: (c: string, heat: string) => `A ${c}C discharge is beyond the 1C–2C limit typical of high-capacity cells; you'd need a high-drain (power) cell. The internal resistance dissipates ${heat}, and the battery gets noticeably hot.`,
    normal: (sag: string, heat: string, cutoff: string, share: string) =>
      `Under load, the whole terminal voltage curve sits ${sag} below the no-load curve (the internal resistance dissipates ${heat}). By the ${cutoff} V cut-off, ${share} of the rated capacity has come out.`,
    title: "Lithium cell discharge curve",
    hint: "Increase the load current or the internal resistance and watch the terminal voltage curve sink, and where it hits the 3.0 V cut-off line early.",
    xLabel: "Capacity drawn (mAh)",
    yLabel: "Voltage (V)",
    open: "No-load voltage (open circuit)",
    loaded: "Terminal voltage under load",
    cutoff: (v: string) => `Cut-off ${v} V`,
    current: "Load current",
    currentValue: (i: string, c: string) => `${i} (${c}C)`,
    capacity: "Battery capacity",
    r: "Internal resistance",
    runtime: "Runtime",
    delivered: "Capacity delivered",
    share: (p: string) => `${p} of rated capacity`,
    average: "Average voltage",
    energy: "Energy delivered",
    energySub: "average voltage × capacity",
  },
}

/** A lithium-ion cell discharging into a constant-current load: terminal voltage against capacity drawn. */
export function BatteryLab() {
  const t = useCopy(COPY)
  const [current, setCurrent] = React.useState(1)
  const [capacity, setCapacity] = React.useState(2500)
  const [r, setR] = React.useState(0.08)

  const sim = React.useMemo(() => discharge(capacity, current, r), [capacity, current, r])
  const cRate = current / (capacity / 1000)
  const sag = current * r
  const heat = current * current * r
  const fraction = sim.delivered / capacity
  const hours = sim.delivered / 1000 / current
  const dead = sim.delivered <= 0
  const average = dead ? 0 : sim.energy / (sim.delivered / 1000)

  let tone: "neutral" | "warn" | "bad" = "neutral"
  let note: string
  if (dead) {
    tone = "bad"
    note = t.dead(formatSI(current, "A"), formatSI(r, "Ω"), formatSI(sag, "V"), fixed(V_CUTOFF, 1))
  } else if (fraction < 0.9) {
    tone = "warn"
    note = t.early(formatSI(sag, "V"), percent(fraction))
  } else if (cRate > 2) {
    tone = "warn"
    note = t.fast(sig(cRate, 2), formatSI(heat, "W"))
  } else {
    note = t.normal(formatSI(sag, "V"), formatSI(heat, "W"), fixed(V_CUTOFF, 1), percent(fraction))
  }

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setCurrent(1)
        setCapacity(2500)
        setR(0.08)
      }}
    >
      <LabStage>
        <Plot
          height={250}
          x={{ min: 0, max: CAPACITY_MAX, label: t.xLabel, ticks: [0, 1000, 2000, 3000, 4000, 5000], format: (v) => String(Math.round(v)) }}
          y={{ min: 2.8, max: 4.4, label: t.yLabel, format: (v) => fixed(v, 2) }}
          series={[
            { points: sim.open, label: t.open, color: trace.ref, dashed: true, width: 1.5 },
            { points: sim.loaded, label: t.loaded, color: trace.voltage },
          ]}
          lines={[{ y: V_CUTOFF, label: t.cutoff(fixed(V_CUTOFF, 1)), color: trace.power }]}
          markers={dead ? [] : [{ x: sim.delivered, y: V_CUTOFF, label: `${Math.round(sim.delivered)} mAh`, color: trace.voltage }]}
        />
      </LabStage>
      <LabControls columns={3}>
        <SliderField
          label={t.current}
          value={current}
          onChange={setCurrent}
          min={0.05}
          max={10}
          log
          color={trace.current}
          format={(v) => t.currentValue(formatSI(v, "A"), sig(v / (capacity / 1000), 2))}
        />
        <SliderField label={t.capacity} value={capacity} onChange={setCapacity} min={500} max={CAPACITY_MAX} step={100} format={(v) => `${Math.round(v)} mAh`} />
        <SliderField label={t.r} value={r} onChange={setR} min={0.02} max={0.5} log unit="Ω" />
      </LabControls>
      <LabReadouts>
        <Readout label={t.runtime} value={formatHours(hours, t.duration)} />
        <Readout label={t.delivered} value={`${Math.round(sim.delivered)} mAh`} sub={t.share(percent(fraction))} />
        <Readout label={t.average} value={dead ? "—" : `${fixed(average, 2)} V`} color={trace.voltage} />
        <Readout label={t.energy} value={formatSI(sim.energy, "Wh")} sub={t.energySub} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
