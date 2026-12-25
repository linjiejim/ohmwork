import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, SliderField, fixed, formatSI, trace } from "@/lab"
import { STALL_A, STALL_KGCM, respond } from "./servo"

const INITIAL = { full: 15, inertia: 1, load: 0 }
const TARGET = 90

const COPY = {
  zh: {
    title: "过冲、偏差和抖动",
    hint: "0 s 时让它从 0° 转到 90°。先加负载，看它停在哪；再让它更急，看偏差怎么变；最后把臂上的东西加重。",
    aria: "舵机角度随时间的变化，虚线是目标 90°",
    x: "时间 (s)",
    y: "角度 (°)",
    angle: "实际角度",
    target: "目标 90°",
    full: "误差多大使全力",
    inertia: "臂上的东西",
    load: "一直往回压的力",
    bare: "空臂",
    times: (n: string) => `惯量 ${n} 倍`,
    over: "过冲",
    rest: "停在",
    swinging: "停不下来",
    settle: "稳定用了",
    current: "稳住时的电流",
    ok: "转得快，停得也稳，几乎没有偏差。",
    sag: (d: string) => `停在差 ${d} 的地方就不动了。要顶住负载就得一直出力，要出力就得有误差：偏差是它用来换力气的。`,
    over_: (d: string) => `冲过头 ${d} 再退回来。臂上的东西有惯性，到了目标还刹不住。`,
    hunt: "在目标两边来回抖。差一点点就使全力，冲过去，再使全力拉回来，永远停不住，还一直费电发热。",
    weak: "负载超过了堵转转矩，顶不住，被压了回去，电流停在堵转值。塑料齿轮和电机都撑不了多久。",
  },
  en: {
    title: "Overshoot, droop and jitter",
    hint: "At 0 s it is told to go from 0° to 90°. Add a load and see where it stops, then make it more eager and see what happens to the gap. Finally, put something heavier on the arm.",
    aria: "The servo's angle over time; the dashed line is the 90° target",
    x: "Time (s)",
    y: "Angle (°)",
    angle: "Actual angle",
    target: "Target 90°",
    full: "Full power at an error of",
    inertia: "On the arm",
    load: "Steady push back",
    bare: "Nothing",
    times: (n: string) => `${n}× the inertia`,
    over: "Overshoot",
    rest: "Comes to rest at",
    swinging: "Never",
    settle: "Settles in",
    current: "Current while holding",
    ok: "Quick to arrive, steady when it gets there, and hardly any gap.",
    sag: (d: string) => `It stops ${d} short and stays there. Holding a load takes effort, and effort takes an error: the gap is the price of the force.`,
    over_: (d: string) => `It runs ${d} past the target and comes back. What is on the arm has inertia and can't stop in time.`,
    hunt: "It shakes back and forth around the target. The slightest error calls for full power, it shoots past, and full power pulls it back. It never settles, and it keeps burning current.",
    weak: "The load is more than the stall torque. The servo is pushed back and sits at its stall current; neither the plastic gears nor the motor will take that for long.",
  },
}

/** One step from 0° to 90°: what eagerness, inertia and a load do to a servo's loop. */
export function ServoLoopLab() {
  const t = useCopy(COPY)
  const [full, setFull] = React.useState(INITIAL.full)
  const [inertia, setInertia] = React.useState(INITIAL.inertia)
  const [load, setLoad] = React.useState(INITIAL.load)
  const r = React.useMemo(() => respond({ from: 0, target: TARGET, full, inertia, load }), [full, inertia, load])
  const weak = load >= STALL_KGCM * 0.96
  const hunting = !weak && r.swing > 3
  const gap = Math.abs(TARGET - r.rest)

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setFull(INITIAL.full)
        setInertia(INITIAL.inertia)
        setLoad(INITIAL.load)
      }}
    >
      <LabStage>
        <Plot
          height={260}
          ariaLabel={t.aria}
          x={{ min: 0, max: 1, label: t.x }}
          y={{ min: -10, max: 130, label: t.y, ticks: [0, 30, 60, 90, 120] }}
          series={[{ points: r.points, label: t.angle, color: trace.second }]}
          lines={[{ y: TARGET, label: t.target, color: trace.voltage }]}
        />
      </LabStage>
      <LabControls columns={3}>
        <SliderField label={t.load} value={load} onChange={setLoad} min={0} max={2} step={0.05} format={(v) => `${fixed(v, 2)} kg·cm`} />
        <SliderField label={t.full} value={full} onChange={setFull} min={3} max={60} log format={(v) => `${fixed(v, 0)}°`} />
        <SliderField label={t.inertia} value={inertia} onChange={setInertia} min={1} max={10} step={0.5} format={(v) => (v === 1 ? t.bare : t.times(String(v)))} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.rest} value={hunting ? t.swinging : `${fixed(r.rest, 1)}°`} color={trace.second} />
        <Readout label={t.over} value={`${fixed(r.over, 1)}°`} />
        <Readout label={t.settle} value={r.settled == null || weak ? "—" : formatSI(r.settled, "s", 2)} />
        <Readout label={t.current} value={formatSI(Math.min(1, r.hold) * STALL_A, "A", 2)} color={trace.current} />
      </LabReadouts>
      <LabNote tone={weak || hunting ? "bad" : r.over > 6 || gap > 3 ? "warn" : "good"}>{weak ? t.weak : hunting ? t.hunt : gap > 3 ? t.sag(`${fixed(gap, 1)}°`) : r.over > 6 ? t.over_(`${fixed(r.over, 1)}°`) : t.ok}</LabNote>
    </Lab>
  )
}
