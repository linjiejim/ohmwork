import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Button, ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Plot, Readout, Schematic, Segmented, SliderField, fixed, percent, trace } from "@/lab"
import { FINE, HOLDING, PAIRS, RATED_A, fieldAngle, increment, phases, settle, vector } from "./stepper"

type Micro = "1" | "2" | "4" | "16"

const INITIAL = { micro: "1" as Micro, friction: 0.2, n: 0, rotor: 45 }

const COPY = {
  zh: {
    title: "一步一步走",
    hint: "先用整步点几下「前进」。再换 1/16，带着摩擦走，看转子是不是每一下都跟着动。最后点「后退」。",
    circuit: "步进电机示意图：四个磁极围着一块磁铁转子。橙色箭头是线圈合成的磁场方向，紫色是转子",
    micro: "步长",
    full: "整步",
    half: "半步",
    friction: "摩擦（占保持转矩）",
    move: "走一步",
    forward: "前进",
    back: "后退",
    field: "磁场",
    rotor: "转子",
    aria: "两相电流随步数的变化，竖线是现在的位置",
    x: "走过的整步数",
    y: "电流 (A)",
    phaseA: "A 相",
    phaseB: "B 相",
    want: "指令位置",
    got: "实际位置",
    diff: "落后",
    gain: "这一步加的转矩",
    ofHolding: (t: string) => `${t} N·cm`,
    start: "两相各通 71% 的电流，磁场停在两极正中间，转子也停在那里。",
    moved: (d: string) => `磁场往前转，把转子拉过去，停在落后 ${d} 的地方：这点偏差产生的拉力，刚好抵住摩擦。`,
    free: "没有摩擦，转子紧跟磁场，指令到哪就停在哪。",
    stuck: (g: string, f: string) => `没动。这一小步只多出 ${g} 的转矩，还顶不过 ${f} 的摩擦，要再攒几步。`,
    slip: "摩擦比保持转矩还大，怎么走都带不动。走满四个整步，磁场又回到原处，这几步就全丢了，电机自己不知道。",
  },
  en: {
    title: "One step at a time",
    hint: "Start with full steps and click “Forward” a few times. Then switch to 1/16 with some friction and see whether the rotor follows every click. Finally try “Back”.",
    circuit: "A stepper in outline: four poles around a magnet rotor. The orange arrow is the direction of the coils' combined field, purple is the rotor",
    micro: "Step size",
    full: "Full",
    half: "Half",
    friction: "Friction (of holding torque)",
    move: "Take a step",
    forward: "Forward",
    back: "Back",
    field: "Field",
    rotor: "Rotor",
    aria: "Current in the two phases against steps taken; the vertical line is where it is now",
    x: "Full steps taken",
    y: "Current (A)",
    phaseA: "Phase A",
    phaseB: "Phase B",
    want: "Commanded",
    got: "Actual",
    diff: "Behind by",
    gain: "Torque this step adds",
    ofHolding: (t: string) => `${t} N·cm`,
    start: "Both phases carry 71% of the current, the field points midway between two poles, and the rotor rests there too.",
    moved: (d: string) => `The field turned and pulled the rotor along. It stopped ${d} behind, where the pull from that gap just balances the friction.`,
    free: "With no friction the rotor follows the field exactly and stops where it is told.",
    stuck: (g: string, f: string) => `It didn't move. This little step adds only ${g} of torque, not enough to beat ${f} of friction. It takes a few more.`,
    slip: "The friction is greater than the holding torque, so nothing moves it. After four full steps the field is back where it began: those steps are lost, and the motor doesn't know.",
  },
}

/** A field that turns in steps, a rotor that follows it, and what friction does to small steps. */
export function StepperLab() {
  const t = useCopy(COPY)
  const [micro, setMicro] = React.useState<Micro>(INITIAL.micro)
  const [friction, setFriction] = React.useState(INITIAL.friction)
  // n: sixteenths of a step commanded; rotor: electrical degrees, 45° at the start
  const [pos, setPos] = React.useState({ n: INITIAL.n, rotor: INITIAL.rotor, moved: null as boolean | null })
  const size = FINE / Number(micro)

  const step = (dir: 1 | -1) =>
    setPos((p) => {
      const n = p.n + dir * size
      const rotor = settle(p.rotor, fieldAngle(n), friction)
      return { n, rotor, moved: Math.abs(rotor - p.rotor) > 1e-6 }
    })
  const changeFriction = (f: number) => {
    setFriction(f)
    setPos((p) => ({ ...p, rotor: settle(p.rotor, fieldAngle(p.n), f) }))
  }
  const changeMicro = (m: Micro) => {
    const s = FINE / Number(m)
    setMicro(m)
    // a coarser step can only stand on its own grid
    setPos((p) => {
      const n = Math.round(p.n / s) * s
      return { n, rotor: settle(p.rotor, fieldAngle(n), friction), moved: null }
    })
  }

  const { a, b } = phases(pos.n)
  const field = fieldAngle(pos.n)
  // mechanical degrees from the start: one electrical turn is a fiftieth of a real one
  const want = (field - 45) / PAIRS
  const got = (pos.rotor - 45) / PAIRS
  const gain = increment(Number(micro))
  const slip = friction >= 1

  // the plot follows along, four full steps at a time
  const now = pos.n / FINE
  const from = Math.floor(now / 4) * 4
  const wave = (k: "a" | "b") => {
    const pts: [number, number][] = []
    for (let i = 0; i <= 4 * FINE; i += size) pts.push([from + i / FINE, RATED_A * phases(from * FINE + i)[k]])
    return pts
  }

  const [fx, fy] = vector(field, 46)
  const pole = (angle: number, name: string, current: number) => {
    const [x, y] = vector(angle, 84)
    const [lx, ly] = vector(angle, 112)
    const share = Math.abs(current)
    return (
      <g key={name}>
        <g transform={`translate(${130 + x} ${130 + y}) rotate(${-angle})`}>
          <rect x={-13} y={-20} width={26} height={40} rx={4} fill={current > 0 ? trace.fourth : trace.third} fillOpacity={0.85 * share} />
        </g>
        <Label x={130 + lx} y={130 + ly + 4.5}>
          {name}
        </Label>
      </g>
    )
  }

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setMicro(INITIAL.micro)
        setFriction(INITIAL.friction)
        setPos({ n: INITIAL.n, rotor: INITIAL.rotor, moved: null })
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          {/* Centre (130, 130). Poles at radius 84 (A right, B up, A′ left, B′ down), the rotor magnet 56 long each way. */}
          <Schematic width={260} height={260} label={t.circuit}>
            <circle cx={130} cy={130} r={62} stroke="var(--border)" />
            {pole(0, "A", a)}
            {pole(90, "B", b)}
            {pole(180, "A′", -a)}
            {pole(270, "B′", -b)}
            <g transform={`translate(130 130) rotate(${-pos.rotor})`} stroke={trace.second}>
              <rect x={-50} y={-11} width={100} height={22} rx={4} fill="var(--background)" />
              <rect x={0} y={-11} width={50} height={22} rx={4} fill={trace.second} fillOpacity={0.75} />
            </g>
            <g stroke={trace.voltage} strokeWidth={2.5}>
              <path d={`M130 130l${fx.toFixed(2)} ${fy.toFixed(2)}`} />
              <path d="M-7 -4L0 0L-7 4" transform={`translate(${130 + fx} ${130 + fy}) rotate(${-field})`} />
            </g>
            <circle cx={130} cy={130} r={3.5} fill="var(--foreground)" stroke="none" />
          </Schematic>
          <div className="min-w-0">
            <Plot
              height={220}
              ariaLabel={t.aria}
              x={{ min: from, max: from + 4, label: t.x, ticks: [0, 1, 2, 3, 4].map((k) => from + k) }}
              y={{ min: -2, max: 2, label: t.y, ticks: [-1.68, 0, 1.68] }}
              series={[
                { points: wave("a"), label: t.phaseA, color: trace.current, step: true },
                { points: wave("b"), label: t.phaseB, color: trace.good, step: true, dashed: true },
              ]}
              lines={[{ x: now }, { y: 0 }]}
            />
            <p className="mt-1 flex flex-wrap gap-x-4 text-caption text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span aria-hidden className="size-2 rounded-full" style={{ background: trace.voltage }} />
                {t.field}
              </span>
              <span className="flex items-center gap-1.5">
                <span aria-hidden className="size-2 rounded-full" style={{ background: trace.second }} />
                {t.rotor}
              </span>
            </p>
          </div>
        </div>
      </LabStage>
      <LabControls columns={3}>
        <ControlField label={t.micro}>
          <Segmented
            aria-label={t.micro}
            value={micro}
            onValueChange={changeMicro}
            options={[
              { value: "1", label: t.full },
              { value: "2", label: t.half },
              { value: "4", label: "1/4" },
              { value: "16", label: "1/16" },
            ]}
          />
        </ControlField>
        <ControlField label={t.move}>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => step(-1)}>
              {t.back}
            </Button>
            <Button variant="primary" onClick={() => step(1)}>
              {t.forward}
            </Button>
          </div>
        </ControlField>
        <SliderField label={t.friction} value={friction} onChange={changeFriction} min={0} max={1.1} step={0.05} format={(v) => percent(v, 0)} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.want} value={`${fixed(want, 2)}°`} color={trace.voltage} />
        <Readout label={t.got} value={`${fixed(got, 2)}°`} color={trace.second} />
        <Readout label={t.diff} value={`${fixed(want - got, 2)}°`} />
        <Readout label={t.gain} value={percent(gain, 1)} sub={t.ofHolding(fixed(gain * HOLDING, 1))} />
      </LabReadouts>
      <LabNote tone={slip ? "bad" : pos.moved === false ? "warn" : pos.moved ? "good" : "neutral"}>
        {slip ? t.slip : pos.moved == null ? t.start : pos.moved ? (friction < 0.01 ? t.free : t.moved(`${fixed(Math.abs(want - got), 2)}°`)) : t.stuck(percent(gain, 1), percent(friction, 0))}
      </LabNote>
    </Lab>
  )
}
