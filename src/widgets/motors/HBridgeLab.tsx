import * as React from "react"
import { useCopy } from "@/i18n/react"
import { ControlField, Ground, Junction, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Meter, Mosfet, Plot, Rail, Readout, Schematic, Segmented, SwitchField, Wire, fixed, formatSI, trace } from "@/lab"
import { COAST_STOP, PRESETS, change, drive, type Drive, type Gates } from "./bridge"
import { STALL_A } from "./dc"

type Preset = keyof typeof PRESETS

const COPY = {
  zh: {
    title: "H 桥",
    hint: "电机正在全速正转，0.1 s 时换成你选的状态。先比刹车和滑行，再试反转。也可以自己点四只管子，看哪些组合会出事。",
    circuit: "四只 MOSFET 接成 H 形，电机横在中间。Q1、Q3 在上，接电源；Q2、Q4 在下，接地",
    preset: "0.1 s 时换成",
    forward: "正转",
    reverse: "反转",
    brake: "刹车",
    coast: "滑行",
    short: "直通",
    gate: { q1: "Q1 左上", q2: "Q2 左下", q3: "Q3 右上", q4: "Q4 右下" },
    time: "时间 (s)",
    speed: "转速 (r/min)",
    current: "电流 (A)",
    speedAria: "换状态前后转速随时间的变化",
    currentAria: "换状态前后电机电流随时间的变化",
    state: "状态",
    peak: "切换后的电流",
    stop: "停下来要",
    never: "不停",
    seconds: (s: string) => `${s} s`,
    about: (s: string) => `约 ${s} s`,
    notes: {
      forward: "Q1、Q4 导通：电流从左往右穿过电机，继续全速正转。",
      reverse: "Q2、Q3 导通，电源反过来接。电机还在正转，反电动势这时和电源同方向，两个加在一起压在绕组上：电流冲到 10 A，是堵转的两倍。先刹停再反转，或者让芯片限流。",
      brake: "两个下管导通，把电机两端短接。电机变成发电机，自己的电流给自己刹车：电流方向反了，半秒内停住。",
      coast: "四只全关，电机两端悬空，没有电流，只靠摩擦慢慢停。",
      short: "同一侧上下两只一起导通，电源被直接短路，这叫直通。电流不经过电机，几十安起步，先烧的是管子。",
    } as Record<Drive, string>,
  },
  en: {
    title: "The H-bridge",
    hint: "The motor is running forward at full speed, and at 0.1 s it changes to the state you pick. Compare braking with coasting, then try reverse. Or click the four transistors yourself and find the combinations that go wrong.",
    circuit: "Four MOSFETs in an H with the motor as the crossbar. Q1 and Q3 on top go to the supply; Q2 and Q4 below go to ground",
    preset: "At 0.1 s, change to",
    forward: "Forward",
    reverse: "Reverse",
    brake: "Brake",
    coast: "Coast",
    short: "Shoot-through",
    gate: { q1: "Q1 top left", q2: "Q2 bottom left", q3: "Q3 top right", q4: "Q4 bottom right" },
    time: "Time (s)",
    speed: "Speed (r/min)",
    current: "Current (A)",
    speedAria: "Speed over time, before and after the change",
    currentAria: "Motor current over time, before and after the change",
    state: "State",
    peak: "Current after the change",
    stop: "Time to stop",
    never: "Keeps going",
    seconds: (s: string) => `${s} s`,
    about: (s: string) => `About ${s} s`,
    notes: {
      forward: "Q1 and Q4 are on: current crosses the motor from left to right, and it keeps running forward.",
      reverse: "Q2 and Q3 are on, so the supply is turned round. The motor is still going forward and its back-EMF now adds to the supply, both of them on the winding: the current jumps to 10 A, twice the stall current. Brake to a stop first, or let the chip limit the current.",
      brake: "Both low-side transistors are on and short the motor's terminals together. The motor becomes a generator and brakes itself with its own current: the current reverses and the shaft stops within half a second.",
      coast: "All four are off and the terminals hang free. No current flows, and only friction slows it down.",
      short: "The upper and lower transistors of one side are on together and short the supply. This is shoot-through. The current bypasses the motor, starts at tens of amperes, and the transistors burn first.",
    },
  },
}

/** Four switches around a motor: what each combination does to a motor already turning. */
export function HBridgeLab() {
  const t = useCopy(COPY)
  const [gates, setGates] = React.useState<Gates>(PRESETS.brake)
  const mode = drive(gates)
  const run = React.useMemo(() => change(mode), [mode])
  const preset = mode === "short" || (Object.keys(gates) as (keyof Gates)[]).some((k) => gates[k] !== PRESETS[mode as Preset][k]) ? undefined : (mode as Preset)
  const toggle = (k: keyof Gates) => setGates((g) => ({ ...g, [k]: !g[k] }))

  // the motor's current right after the change, + from left to right; the dots on the wires follow it
  const i = mode === "short" ? 0 : run.peak
  const { q1, q2, q3, q4 } = gates
  const braking = mode === "brake"
  const high = braking && q1 && q3
  const leftUp = mode === "forward" || high ? i : 0
  const rightUp = mode === "reverse" || high ? i : 0
  const leftDown = mode === "reverse" || (braking && !high) ? i : 0
  const rightDown = mode === "forward" || (braking && !high) ? i : 0
  const jam = { left: q1 && q2, right: q3 && q4 }
  const wire = (on: number, points: [number, number][], hot = false) => <Wire points={points} current={hot ? STALL_A * 1.5 : on} scale={STALL_A} dotColor={hot ? trace.power : undefined} color={hot ? trace.power : undefined} />
  const fet = (k: keyof Gates, x: number, y: number, hot: boolean) => (
    <Mosfet x={x} y={y} color={hot ? trace.power : gates[k] ? trace.voltage : undefined} dim={!gates[k]} onClick={() => toggle(k)} ariaLabel={t.gate[k]} />
  )

  return (
    <Lab title={t.title} hint={t.hint} onReset={() => setGates(PRESETS.brake)}>
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          {/*
            Rail y = 34, ground bar y = 226. Left leg x = 70: Q1 (56, 80) drain (70, 50) source (70, 110); Q2 (56, 180) drain (70, 150) source (70, 210).
            Right leg x = 210 is the mirror image: drawn in a group flipped about x = 140. Motor (140, 130): terminals (110, 130), (170, 130).
          */}
          <Schematic width={280} height={250} label={t.circuit}>
            {wire(leftUp, [[140, 34], [70, 34], [70, 50]], jam.left)}
            {wire(-rightUp, [[140, 34], [210, 34], [210, 50]], jam.right)}
            {wire(leftUp, [[70, 110], [70, 130]], jam.left)}
            {wire(-rightUp, [[210, 110], [210, 130]], jam.right)}
            {wire(mode === "coast" || mode === "short" ? 0 : i, [[70, 130], [110, 130]])}
            {wire(mode === "coast" || mode === "short" ? 0 : i, [[170, 130], [210, 130]])}
            {wire(-leftDown, [[70, 130], [70, 150]], jam.left)}
            {wire(rightDown, [[210, 130], [210, 150]], jam.right)}
            {wire(-leftDown, [[70, 210], [70, 226], [140, 226]], jam.left)}
            {wire(rightDown, [[210, 210], [210, 226], [140, 226]], jam.right)}
            {fet("q1", 56, 80, jam.left)}
            {fet("q2", 56, 180, jam.left)}
            <g transform="translate(280 0) scale(-1 1)">
              {fet("q3", 56, 80, jam.right)}
              {fet("q4", 56, 180, jam.right)}
            </g>
            <Junction x={70} y={130} />
            <Junction x={210} y={130} />
            <Rail x={140} y={34} label="12 V" color={trace.voltage} />
            <Ground x={140} y={226} />
            <Meter x={140} y={130} letter="M" />
            {(["Q1", "Q2"] as const).map((q, k) => (
              <Label key={q} x={96} y={85 + k * 100} color={gates[q === "Q1" ? "q1" : "q2"] ? trace.voltage : undefined} muted weight={600}>
                {q}
              </Label>
            ))}
            {(["Q3", "Q4"] as const).map((q, k) => (
              <Label key={q} x={184} y={85 + k * 100} color={gates[q === "Q3" ? "q3" : "q4"] ? trace.voltage : undefined} muted weight={600}>
                {q}
              </Label>
            ))}
          </Schematic>
          <div className="min-w-0 space-y-3">
            <Plot
              height={150}
              ariaLabel={t.speedAria}
              x={{ min: 0, max: 1, label: "" }}
              y={{ min: -9000, max: 9000, label: t.speed, ticks: [-8000, 0, 8000] }}
              series={[{ points: run.speed, color: trace.second }]}
              lines={[{ x: 0.1 }, { y: 0 }]}
            />
            <Plot
              height={160}
              ariaLabel={t.currentAria}
              x={{ min: 0, max: 1, label: t.time }}
              y={{ min: -12, max: 6, label: t.current, ticks: [-10, -5, 0, 5] }}
              series={[{ points: run.current, color: trace.current }]}
              lines={[{ x: 0.1 }, { y: 0 }]}
            />
          </div>
        </div>
      </LabStage>
      <LabControls columns={1}>
        <ControlField label={t.preset}>
          <Segmented
            aria-label={t.preset}
            value={(preset ?? "") as Preset}
            onValueChange={(p) => setGates(PRESETS[p])}
            options={(["forward", "reverse", "brake", "coast"] as const).map((value) => ({ value, label: t[value] }))}
          />
        </ControlField>
        <div className="grid grid-cols-2 gap-x-8 gap-y-2 @xl:grid-cols-4">
          {(["q1", "q3", "q2", "q4"] as const).map((k) => (
            <SwitchField key={k} label={t.gate[k]} checked={gates[k]} onChange={() => toggle(k)} />
          ))}
        </div>
      </LabControls>
      <LabReadouts>
        <Readout label={t.state} value={t[mode]} />
        <Readout label={t.peak} value={mode === "short" ? "—" : formatSI(run.peak, "A")} color={trace.current} />
        <Readout label={t.stop} value={mode === "forward" ? t.never : mode === "coast" || mode === "short" ? t.about(fixed(COAST_STOP, 1)) : t.seconds(fixed(run.stop ?? 0, 2))} color={trace.second} />
      </LabReadouts>
      <LabNote tone={mode === "short" ? "bad" : mode === "reverse" ? "warn" : mode === "brake" ? "good" : "neutral"}>{t.notes[mode]}</LabNote>
    </Lab>
  )
}
