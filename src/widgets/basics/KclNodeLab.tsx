import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Arrow, Junction, Lab, LabControls, LabNote, LabReadouts, LabStage, Port, Readout, Schematic, SliderField, Tex, Wire, formatSI, trace } from "@/lab"

const COPY = {
  zh: {
    title: "节点上的电流",
    hint: "调 I1 和 I2，I3 会自己变成让进出相等的那个值。",
    circuit: "一个节点连着三条支路：一条流入，两条流出",
    allZero: "三条支路都没有电流。0 = 0 + 0，定律照样成立。",
    noI3: (i1: string) => `流进 ${i1}，全部从支路 2 流走，支路 3 上没有电流。`,
    noI2: (i1: string) => `支路 2 上没有电流，流进来的 ${i1} 全部从支路 3 流走。`,
    leadZero: (i2: string) => `I1 是 0，支路 2 却要流走 ${i2}。这些电流`,
    leadMore: (i2: string, i1: string, missing: string) => `支路 2 要流走 ${i2}，比 I1 送来的 ${i1} 还多。差的 ${missing} `,
    reversed: (lead: string) => `${lead}只能由支路 3 补进来：I3 算出来是负数，说明它的实际方向和图上假设的相反，是流进节点的。`,
    balanced: (i1: string, i2: string, i3: string) => `流进节点 ${i1}，流出 ${i2} + ${i3}。进多少，出多少，节点上不会攒下电荷。`,
    inflow: (i: string) => `流入 ${i}`,
    in1: "流进节点的 I1",
    out2: "支路 2 流走的 I2",
    i1: "I1（流入）",
    i2: "I2（流出）",
    negative: "负号：实际是流入",
    out: "流出",
  },
  en: {
    title: "Currents at a node",
    hint: "Set I1 and I2. I3 takes whatever value makes the current in equal the current out.",
    circuit: "One node with three branches: one flowing in, two flowing out",
    allZero: "No current in any of the three branches. 0 = 0 + 0, so the law still holds.",
    noI3: (i1: string) => `${i1} comes in and all of it leaves through branch 2. Branch 3 carries no current.`,
    noI2: (i1: string) => `Branch 2 carries no current, so all ${i1} coming in leaves through branch 3.`,
    leadZero: (i2: string) => `I1 is 0, yet branch 2 takes away ${i2}. That current `,
    leadMore: (i2: string, i1: string, missing: string) => `Branch 2 takes away ${i2}, more than the ${i1} that I1 brings in. The missing ${missing} `,
    reversed: (lead: string) => `${lead}can only come in through branch 3: I3 works out negative, which means its real direction is the opposite of the one assumed in the picture. It flows into the node.`,
    balanced: (i1: string, i2: string, i3: string) => `${i1} flows into the node and ${i2} + ${i3} flows out. What goes in comes out; no charge piles up on the node.`,
    inflow: (i: string) => `${i} in`,
    in1: "I1 into the node",
    out2: "I2 out through branch 2",
    i1: "I1 (in)",
    i2: "I2 (out)",
    negative: "negative: it actually flows in",
    out: "flows out",
  },
}

/** Current that reads as "fast" on the wires. The sliders stop at 10 mA. */
const SCALE = 0.005

/**
 * One node, three branches. Set the current coming in (I1) and the current one
 * branch takes away (I2); KCL fixes the third: I3 = I1 − I2. When I2 is the
 * larger, I3 turns negative: its real direction is into the node.
 */
export function KclNodeLab() {
  const t = useCopy(COPY)
  // sliders work in mA so the steps stay exact (0.5 mA), the model in amps
  const [in1, setIn1] = React.useState(5)
  const [out2, setOut2] = React.useState(3)
  const i1 = in1 / 1000
  const i2 = out2 / 1000
  const i3 = i1 - i2
  const reversed = i3 < 0
  const mA = (v: number) => formatSI(v / 1000, "A")

  let note: string
  if (i1 === 0 && i2 === 0) note = t.allZero
  else if (i3 === 0) note = t.noI3(formatSI(i1, "A"))
  else if (i2 === 0) note = t.noI2(formatSI(i1, "A"))
  else if (reversed) {
    const lead = i1 === 0 ? t.leadZero(formatSI(i2, "A")) : t.leadMore(formatSI(i2, "A"), formatSI(i1, "A"), formatSI(-i3, "A"))
    note = t.reversed(lead)
  } else note = t.balanced(formatSI(i1, "A"), formatSI(i2, "A"), formatSI(i3, "A"))

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setIn1(5)
        setOut2(3)
      }}
    >
      <LabStage>
        {/*
          Node at (140, 75). I1 arrives from (30, 75); I2 leaves along the top to (270, 30); I3 along the bottom to (270, 120).
          Arrows with their values: I1 under its wire (y = 89), I2 and I3 inside the fork (y = 42 and y = 108).
        */}
        <Schematic width={300} height={150} label={t.circuit}>
          <Wire points={[[30, 75], [140, 75]]} current={i1} scale={SCALE} />
          <Wire points={[[140, 75], [140, 30], [270, 30]]} current={i2} scale={SCALE} />
          <Wire points={[[140, 75], [140, 120], [270, 120]]} current={i3} scale={SCALE} />
          <Junction x={140} y={75} />
          <Port x={30} y={75} />
          <Port x={270} y={30} />
          <Port x={270} y={120} />
          <Arrow from={[55, 89]} to={[115, 89]} label={`I1 = ${formatSI(i1, "A")}`} color={trace.current} />
          <Arrow from={[175, 42]} to={[235, 42]} label={`I2 = ${formatSI(i2, "A")}`} color={trace.current} />
          {reversed ? (
            <Arrow from={[235, 108]} to={[175, 108]} label={t.inflow(formatSI(-i3, "A"))} color={trace.current} />
          ) : (
            <Arrow from={[175, 108]} to={[235, 108]} label={`I3 = ${formatSI(i3, "A")}`} color={trace.current} labelSide={-1} />
          )}
        </Schematic>
      </LabStage>
      <LabControls>
        <SliderField label={t.in1} value={in1} onChange={setIn1} min={0} max={10} step={0.5} format={mA} color={trace.current} />
        <SliderField label={t.out2} value={out2} onChange={setOut2} min={0} max={10} step={0.5} format={mA} color={trace.current} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.i1} value={formatSI(i1, "A")} color={trace.current} />
        <Readout label={t.i2} value={formatSI(i2, "A")} color={trace.current} />
        <Readout label={<Tex>{"I_3 = I_1 - I_2"}</Tex>} value={formatSI(i3, "A")} color={trace.current} sub={reversed ? t.negative : t.out} />
      </LabReadouts>
      <LabNote tone={reversed ? "warn" : "neutral"}>{note}</LabNote>
    </Lab>
  )
}
