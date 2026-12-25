import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Plot, Readout, Schematic, SliderField, fixed, percent, trace } from "@/lab"
import { DEAD_US, angleOf, effort, pulseOf } from "./servo"

const INITIAL = { ms: 1.5, shaft: 45 }
/** Full power once the error reaches this many degrees, as in the loop lab's starting state. */
const FULL = 15

const COPY = {
  zh: {
    title: "舵机怎么读脉冲",
    hint: "先改脉宽，看误差那一条往哪边伸。再拖「轴现在的角度」，把误差消掉：这就是电机替你做的事。",
    circuit: "舵机的输出轴，实线是现在的角度，虚线是脉冲要求的角度",
    aria: "收到的脉冲、舵机内部自己产生的脉冲，以及两者之差",
    x: "时间 (ms)",
    incoming: "收到的脉冲",
    own: "内部的脉冲（电位器定宽度）",
    error: "误差",
    ms: "脉冲宽度",
    shaft: "轴现在的角度",
    target: "要求的角度",
    inner: "内部脉冲",
    diff: "误差",
    power: "电机出力",
    more: (us: string, p: string) => `收到的脉冲比内部的长 ${us}：角度不够，H 桥让电机往大角度转，出力 ${p}。`,
    less: (us: string, p: string) => `收到的脉冲比内部的短 ${us}：转过头了，H 桥反向，出力 ${p}。`,
    dead: `两个脉冲一样长（相差不到 ${DEAD_US} μs），落在死区里，电机断电。轴停在这里。`,
  },
  en: {
    title: "How a servo reads a pulse",
    hint: "Change the pulse width and see which way the error reaches. Then drag “Shaft is at” until the error is gone: that is the motor's job.",
    circuit: "The servo's output shaft: solid is where it is, dashed is where the pulse wants it",
    aria: "The incoming pulse, the pulse the servo makes for itself, and the difference between them",
    x: "Time (ms)",
    incoming: "Incoming pulse",
    own: "Its own pulse (timed by the potentiometer)",
    error: "Error",
    ms: "Pulse width",
    shaft: "Shaft is at",
    target: "Wanted angle",
    inner: "Its own pulse",
    diff: "Error",
    power: "Motor effort",
    more: (us: string, p: string) => `The incoming pulse is ${us} longer than its own: not far enough yet. The H-bridge drives the motor toward larger angles at ${p}.`,
    less: (us: string, p: string) => `The incoming pulse is ${us} shorter than its own: it has gone too far. The H-bridge reverses, at ${p}.`,
    dead: `The two pulses match (within ${DEAD_US} μs). That is inside the dead band, so the motor is off and the shaft stays here.`,
  },
}

/** The comparison inside a servo: one pulse from outside, one timed by the shaft's own potentiometer. */
export function ServoPulseLab() {
  const t = useCopy(COPY)
  const [ms, setMs] = React.useState(INITIAL.ms)
  const [shaft, setShaft] = React.useState(INITIAL.shaft)
  const target = angleOf(ms)
  const own = pulseOf(shaft)
  const error = target - shaft
  const us = (ms - own) * 1000
  const u = effort(error, FULL)

  const pulse = (from: number, to: number, y: number): [number, number][] => [
    [0, y + (from <= 0 ? 0.7 : 0)],
    ...(from > 0 ? ([[from, y + 0.7]] as [number, number][]) : []),
    [to, y],
    [3, y],
  ]
  const arm = (deg: number, r: number) => [150 - r * Math.cos((deg * Math.PI) / 180), 128 - r * Math.sin((deg * Math.PI) / 180)] as const
  const [tx, ty] = arm(target, 96)
  const [lx, ly] = arm(target, 112)

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setMs(INITIAL.ms)
        setShaft(INITIAL.shaft)
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          {/* Shaft (150, 128); 0° points left, 180° right, over the top. */}
          <Schematic width={300} height={180} label={t.circuit}>
            <path d="M54 128a96 96 0 0 1 192 0" stroke="var(--border)" />
            {[0, 45, 90, 135, 180].map((d) => {
              const [a, b] = arm(d, 96)
              const [c, e] = arm(d, 90)
              return <path key={d} d={`M${a} ${b}L${c} ${e}`} stroke="var(--muted-foreground)" />
            })}
            <rect x={100} y={128} width={100} height={40} rx={5} fill="var(--background)" />
            <path d={`M150 128L${tx} ${ty}`} stroke={trace.voltage} strokeWidth={2} strokeDasharray="5 5" />
            <g transform={`rotate(${shaft} 150 128)`}>
              <path d="M150 128H72" stroke={trace.second} strokeWidth={9} />
            </g>
            <circle cx={150} cy={128} r={8} fill="var(--background)" />
            <Label x={lx} y={ly + 4} color={trace.voltage}>
              {`${Math.round(target)}°`}
            </Label>
          </Schematic>
          <Plot
            height={230}
            ariaLabel={t.aria}
            hover={false}
            x={{ min: 0, max: 3, label: t.x, ticks: [0, 0.5, 1, 1.5, 2, 2.5, 3] }}
            y={{ min: 0, max: 3, ticks: [], label: "" }}
            series={[
              { points: pulse(0, ms, 2.1), label: t.incoming, color: trace.voltage, step: true },
              { points: pulse(0, own, 1.1), label: t.own, color: trace.second, step: true },
              { points: pulse(Math.min(ms, own), Math.max(ms, own), 0.1), label: t.error, color: trace.power, step: true },
            ]}
            lines={[{ x: ms }, { x: own }]}
          />
        </div>
      </LabStage>
      <LabControls>
        <SliderField label={t.ms} value={ms} onChange={setMs} min={0.5} max={2.5} step={0.01} format={(v) => `${fixed(v, 2)} ms`} color={trace.voltage} />
        <SliderField label={t.shaft} value={shaft} onChange={setShaft} min={0} max={180} step={1} format={(v) => `${v}°`} color={trace.second} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.target} value={`${Math.round(target)}°`} color={trace.voltage} />
        <Readout label={t.inner} value={`${fixed(own, 2)} ms`} color={trace.second} />
        <Readout label={t.diff} value={`${fixed(us, 0)} μs`} color={trace.power} />
        <Readout label={t.power} value={percent(Math.abs(u), 0)} />
      </LabReadouts>
      <LabNote tone={u === 0 ? "good" : "neutral"}>{u === 0 ? t.dead : (u > 0 ? t.more : t.less)(`${fixed(Math.abs(us), 0)} μs`, percent(Math.abs(u), 0))}</LabNote>
    </Lab>
  )
}
