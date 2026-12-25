import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, SliderField, fixed, formatSI, trace } from "@/lab"
import { DATASHEET, RATED_A, STEPS, pullOut } from "./stepper"

const INITIAL = { v: 24, rpm: 300, load: 12 }
const RPM_MAX = 1500

const COPY = {
  zh: {
    title: "转得越快，越没力气",
    hint: "把转速慢慢拖高，直到负载跑到曲线外面。然后只提高电源电压，看能不能救回来。",
    aria: "步进电机能输出的最大转矩随转速变化的曲线",
    x: "转速 (r/min)",
    y: "转矩 (N·cm)",
    model: (v: string) => `能带动的最大转矩（${v}）`,
    sheet: "手册实测，24 V",
    load: "负载",
    v: "电源电压",
    rpm: "转速",
    loadT: "负载转矩",
    pps: "每秒整步数",
    amps: "能灌进去的电流",
    ofLimit: "限流 1.68 A",
    torque: "能给的转矩",
    margin: "余量",
    slow: "转得慢，电流有时间升到限流值，转矩是满的。电源电压再高也没用。",
    limited: (a: string) => `每一步的时间太短，加上反电动势顶着，电流只能升到 ${a}，转矩跟着掉。现在还带得动，但余量在变小。`,
    thin: (m: string) => `余量只剩 ${m}。加速、摩擦变大、皮带一紧，都会丢步。留一半余量才放心。`,
    lost: (a: string) => `带不动了：电流只有 ${a}，转矩小于负载，转子跟不上磁场，停在原地嗡嗡响。脉冲照发，步数全丢。`,
  },
  en: {
    title: "Faster means weaker",
    hint: "Drag the speed up until the load falls outside the curve. Then raise only the supply voltage and see whether that saves it.",
    aria: "The most torque a stepper can deliver against its speed",
    x: "Speed (r/min)",
    y: "Torque (N·cm)",
    model: (v: string) => `Pull-out torque (${v})`,
    sheet: "Datasheet, measured at 24 V",
    load: "Load",
    v: "Supply voltage",
    rpm: "Speed",
    loadT: "Load torque",
    pps: "Full steps per second",
    amps: "Current it can push",
    ofLimit: "Limit 1.68 A",
    torque: "Torque available",
    margin: "Margin",
    slow: "At this speed the current has time to reach the limit, so the torque is full. More supply voltage changes nothing.",
    limited: (a: string) => `Each step is too short, and the back-EMF pushes against the supply, so the current only gets to ${a} and the torque falls with it. It still copes, with less to spare.`,
    thin: (m: string) => `Only ${m} to spare. Accelerating, a little more friction or a tight belt will lose steps. Keep half in reserve.`,
    lost: (a: string) => `It can't cope: with only ${a} the torque is below the load, the rotor loses the field and buzzes on the spot. The pulses keep coming and every step is lost.`,
  },
}

/** Pull-out torque against speed, from the winding's R and L and the back-EMF, beside the maker's own measurement. */
export function StepperTorqueLab() {
  const t = useCopy(COPY)
  const [v, setV] = React.useState(INITIAL.v)
  const [rpm, setRpm] = React.useState(INITIAL.rpm)
  const [load, setLoad] = React.useState(INITIAL.load)
  const now = pullOut(v, rpm)
  const margin = now.torque - load
  const lost = margin <= 0
  const thin = !lost && margin < load * 0.5

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setV(INITIAL.v)
        setRpm(INITIAL.rpm)
        setLoad(INITIAL.load)
      }}
    >
      <LabStage>
        <Plot
          height={260}
          ariaLabel={t.aria}
          x={{ min: 0, max: RPM_MAX, label: t.x }}
          y={{ min: 0, max: 35, label: t.y, ticks: [0, 10, 20, 30] }}
          series={[
            { fn: (n) => pullOut(v, n).torque, label: t.model(`${v} V`), color: trace.second, area: true },
            { points: DATASHEET, label: t.sheet, color: trace.ref, dashed: true },
          ]}
          markers={[{ x: rpm, y: load, label: t.load, color: lost ? trace.power : trace.good }]}
          lines={[{ x: rpm }]}
        />
      </LabStage>
      <LabControls columns={3}>
        <SliderField label={t.rpm} value={rpm} onChange={setRpm} min={0} max={RPM_MAX} step={10} format={(n) => `${n} r/min`} color={trace.second} />
        <SliderField label={t.v} value={v} onChange={setV} min={8} max={36} step={1} format={(x) => `${x} V`} color={trace.voltage} />
        <SliderField label={t.loadT} value={load} onChange={setLoad} min={0} max={30} step={0.5} format={(x) => `${fixed(x, 1)} N·cm`} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.pps} value={String(Math.round((rpm * STEPS) / 60))} />
        <Readout label={t.amps} value={formatSI(now.amps, "A")} sub={now.amps < RATED_A ? t.ofLimit : undefined} color={trace.current} />
        <Readout label={t.torque} value={`${fixed(now.torque, 1)} N·cm`} color={trace.second} />
        <Readout label={t.margin} value={`${fixed(margin, 1)} N·cm`} color={lost ? trace.power : trace.good} />
      </LabReadouts>
      <LabNote tone={lost ? "bad" : thin ? "warn" : "good"}>{lost ? t.lost(formatSI(now.amps, "A")) : thin ? t.thin(`${fixed(margin, 1)} N·cm`) : now.limited ? t.limited(formatSI(now.amps, "A")) : t.slow}</LabNote>
    </Lab>
  )
}
