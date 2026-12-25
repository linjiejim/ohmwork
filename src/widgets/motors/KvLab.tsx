import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, SliderField, Tex, fixed, formatSI, trace } from "@/lab"
import { spin, torquePerAmp } from "./brushless"

const INITIAL = { kv: 1000, cells: 3, pairs: 7, throttle: 60 }
/** A lithium cell, fully charged. */
const CELL = 4.2

const COPY = {
  zh: {
    title: "KV、电池和换相频率",
    hint: "把 KV 拖大，转速上去了，每安培的转矩却掉了。再看每秒要换相多少次。",
    aria: "空载转速随油门变化的直线，三条线是不同的电池节数",
    x: "油门 (%)",
    y: "空载转速 (r/min)",
    line: (s: number, v: string) => `${s}S（充满 ${v} V）`,
    kv: "KV 值",
    cells: "锂电池节数",
    cellsValue: (s: number) => `${s}S`,
    pairs: "磁铁",
    pairsValue: (p: number) => `${p * 2} 块（${p} 对极）`,
    throttle: "油门",
    rpm: "空载转速",
    rate: "每秒换相",
    times: (n: string) => `${n} 次`,
    each: "每一步只有",
    kt: "每安培的转矩",
    note: (n: string, us: string) => `电调每 ${us} 就要换一次接法，每秒 ${n} 次，而且次次都要踩准转子的位置。这就是为什么无刷电机后面一定跟着一块单片机。`,
    off: "油门为 0，不换相，电机不转。",
  },
  en: {
    title: "KV, battery and commutation rate",
    hint: "Raise KV: the speed goes up, but the torque per ampere comes down. Then see how many times a second the phases must switch.",
    aria: "No-load speed against throttle, a straight line for each battery",
    x: "Throttle (%)",
    y: "No-load speed (r/min)",
    line: (s: number, v: string) => `${s}S (${v} V full)`,
    kv: "KV rating",
    cells: "Lithium cells",
    cellsValue: (s: number) => `${s}S`,
    pairs: "Magnets",
    pairsValue: (p: number) => `${p * 2} (${p} pole pairs)`,
    throttle: "Throttle",
    rpm: "No-load speed",
    rate: "Commutations per second",
    times: (n: string) => n,
    each: "Each step lasts",
    kt: "Torque per ampere",
    note: (n: string, us: string) => `The controller changes the pattern every ${us}, ${n} times a second, and has to hit the rotor's position every time. That is why a brushless motor always comes with a microcontroller behind it.`,
    off: "No throttle, no commutation: the motor stands still.",
  },
}

/** What a KV number means: speed per volt one way, torque per ampere the other, and how fast the controller must switch. */
export function KvLab() {
  const t = useCopy(COPY)
  const [kv, setKv] = React.useState(INITIAL.kv)
  const [cells, setCells] = React.useState(INITIAL.cells)
  const [pairs, setPairs] = React.useState(INITIAL.pairs)
  const [throttle, setThrottle] = React.useState(INITIAL.throttle)
  const volts = cells * CELL
  const now = spin(kv, (volts * throttle) / 100, pairs)
  const kt = torquePerAmp(kv)
  const rate = String(Math.round(now.perSecond))
  // the neighbours of the chosen battery, for comparison
  const others = [cells - 1, cells + 1].filter((s) => s >= 1 && s <= 6)

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setKv(INITIAL.kv)
        setCells(INITIAL.cells)
        setPairs(INITIAL.pairs)
        setThrottle(INITIAL.throttle)
      }}
    >
      <LabStage>
        <Plot
          height={240}
          ariaLabel={t.aria}
          x={{ min: 0, max: 100, label: t.x }}
          y={{ min: 0, max: 40000, label: t.y, ticks: [0, 10000, 20000, 30000, 40000] }}
          series={[
            { fn: (x) => spin(kv, (volts * x) / 100, pairs).rpm, label: t.line(cells, fixed(volts, 1)), color: trace.second },
            ...others.map((s) => ({ fn: (x: number) => spin(kv, (s * CELL * x) / 100, pairs).rpm, label: t.line(s, fixed(s * CELL, 1)), color: trace.ref, dashed: true })),
          ]}
          markers={[{ x: throttle, y: now.rpm, label: `${Math.round(now.rpm)} r/min`, color: trace.second }]}
        />
      </LabStage>
      <LabControls>
        <SliderField label={t.kv} value={kv} onChange={setKv} min={300} max={2300} step={20} format={(v) => String(v)} color={trace.second} />
        <SliderField label={t.cells} value={cells} onChange={setCells} min={1} max={4} step={1} format={t.cellsValue} color={trace.voltage} />
        <SliderField label={t.throttle} value={throttle} onChange={setThrottle} min={0} max={100} step={1} format={(v) => `${v}%`} />
        <SliderField label={t.pairs} value={pairs} onChange={setPairs} min={1} max={14} step={1} format={t.pairsValue} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.rpm} value={`${Math.round(now.rpm)} r/min`} sub={<Tex>{"KV \\times V"}</Tex>} color={trace.second} />
        <Readout label={t.rate} value={t.times(rate)} />
        <Readout label={t.each} value={now.perSecond > 0 ? formatSI(1 / now.perSecond, "s") : "—"} />
        <Readout label={t.kt} value={`${fixed(kt * 1000, 1)} mN·m`} sub={<Tex>{"9.55 / KV"}</Tex>} />
      </LabReadouts>
      <LabNote>{now.perSecond > 0 ? t.note(rate, formatSI(1 / now.perSecond, "s")) : t.off}</LabNote>
    </Lab>
  )
}
