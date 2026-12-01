import * as React from "react"
import { useCopy } from "@/i18n/react"
import { catVar } from "jim-learn/kit/lib"
import { cn } from "@/lib/utils"
import { ControlField, Gate, Ground, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Led, Readout, Resistor, Schematic, Select, SwitchField, Tex, Wire, trace } from "@/lab"

type Kind = "and" | "or" | "not" | "nand" | "nor" | "xor" | "xnor"

/** The Boolean expression of each gate is TeX: \overline is the "NOT" bar. */
const GATES: Record<Kind, { english: string; expr: string; chip: string; fn: (a: boolean, b: boolean) => boolean }> = {
  and: { english: "AND", expr: String.raw`A \cdot B`, chip: "74HC08", fn: (a, b) => a && b },
  or: { english: "OR", expr: "A + B", chip: "74HC32", fn: (a, b) => a || b },
  not: { english: "NOT", expr: String.raw`\overline{A}`, chip: "74HC04", fn: (a) => !a },
  nand: { english: "NAND", expr: String.raw`\overline{A \cdot B}`, chip: "74HC00", fn: (a, b) => !(a && b) },
  nor: { english: "NOR", expr: String.raw`\overline{A + B}`, chip: "74HC02", fn: (a, b) => !(a || b) },
  xor: { english: "XOR", expr: String.raw`A \oplus B`, chip: "74HC86", fn: (a, b) => a !== b },
  xnor: { english: "XNOR", expr: String.raw`\overline{A \oplus B}`, chip: "74HC7266", fn: (a, b) => a === b },
}

const COPY = {
  zh: {
    gates: {
      and: { name: "与门", rule: "两个输入都是 1，输出才是 1" },
      or: { name: "或门", rule: "只要有一个输入是 1，输出就是 1" },
      not: { name: "非门", rule: "输出总是和输入相反" },
      nand: { name: "与非门", rule: "与门的结果再取反：只有两个输入都是 1 时输出 0" },
      nor: { name: "或非门", rule: "或门的结果再取反：只有两个输入都是 0 时输出 1" },
      xor: { name: "异或门", rule: "两个输入不一样时输出 1" },
      xnor: { name: "同或门", rule: "两个输入一样时输出 1" },
    } satisfies Record<Kind, { name: string; rule: string }>,
    option: (name: string, english: string) => `${name} ${english}`,
    flip: (name: string, on: number) => `翻转输入 ${name}，现在是 ${on}`,
    title: "逻辑门实验台",
    hint: "换一种门，拨动输入 A 和 B（图上的输入也能点）。橙色的线是高电平，LED 亮表示输出 1。",
    circuit: (name: string, single: boolean) => `${name}：输入 A${single ? "" : "、B"}，输出经过限流电阻点亮一颗 LED`,
    table: (name: string) => `${name}的真值表`,
    currentRow: "当前行",
    current: "当前",
    gate: "逻辑门",
    inA: "输入 A",
    inB: "输入 B",
    high: "高电平（1）",
    low: "低电平（0）",
    expr: "表达式",
    out: "输出 Y",
    outValue: (y: number, high: boolean) => `${y}（${high ? "高" : "低"}电平）`,
    chip: "74HC 系列型号",
    note: (name: string, rule: string, a: number, b: number | null, y: number, lit: boolean) =>
      `${name}：${rule}。现在 A = ${a}${b === null ? "" : `、B = ${b}`}，所以 Y = ${y}，LED ${lit ? "点亮" : "熄灭"}。`,
  },
  en: {
    gates: {
      and: { name: "AND gate", rule: "the output is 1 only when both inputs are 1" },
      or: { name: "OR gate", rule: "the output is 1 as soon as either input is 1" },
      not: { name: "NOT gate", rule: "the output is always the opposite of the input" },
      nand: { name: "NAND gate", rule: "an AND gate with its result inverted: the output is 0 only when both inputs are 1" },
      nor: { name: "NOR gate", rule: "an OR gate with its result inverted: the output is 1 only when both inputs are 0" },
      xor: { name: "XOR gate", rule: "the output is 1 when the two inputs differ" },
      xnor: { name: "XNOR gate", rule: "the output is 1 when the two inputs are the same" },
    },
    option: (name: string, _english: string) => name,
    flip: (name: string, on: number) => `Flip input ${name}, now ${on}`,
    title: "Logic gate bench",
    hint: "Pick a gate and flip inputs A and B (you can also click the inputs in the drawing). Orange wires are high, and a lit LED means the output is 1.",
    circuit: (name: string, single: boolean) => `${name}: input${single ? " A" : "s A and B"}, the output lights an LED through a current-limiting resistor`,
    table: (name: string) => `${name} truth table`,
    currentRow: "Current row",
    current: "now",
    gate: "Logic gate",
    inA: "Input A",
    inB: "Input B",
    high: "High (1)",
    low: "Low (0)",
    expr: "Expression",
    out: "Output Y",
    outValue: (y: number, high: boolean) => `${y} (${high ? "high" : "low"})`,
    chip: "74HC part",
    note: (name: string, rule: string, a: number, b: number | null, y: number, lit: boolean) =>
      `${name}: ${rule}. Now A = ${a}${b === null ? "" : ` and B = ${b}`}, so Y = ${y} and the LED is ${lit ? "on" : "off"}.`,
  },
}

const bit = (on: boolean) => (on ? 1 : 0)

/** A clickable logic input drawn on the schematic: a pill that reads "A = 1". Its right edge is at (x + 24, y). */
function InputPad({ x, y, name, on, onClick }: { x: number; y: number; name: string; on: boolean; onClick: () => void }) {
  const t = useCopy(COPY)
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={t.flip(name, bit(on))}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onClick()
        }
      }}
      className="cursor-pointer outline-none focus-visible:[&_rect]:stroke-ring"
    >
      <rect x={x - 24} y={y - 13} width={48} height={26} rx={6} fill={on ? catVar("orange", true) : "var(--background)"} stroke={on ? trace.voltage : "var(--input)"} />
      <Label x={x} y={y + 4.5} weight={600}>
        {name} = {bit(on)}
      </Label>
    </g>
  )
}

/**
 * One gate on the bench: flip A and B, watch the leads light up and the LED
 * follow the output, with the truth table tracking the current row.
 *
 * Layout (300 × 150): input pads end at x = 60; gate at (130, 60) with inputs
 * (100, 52) / (100, 68) — or (100, 60) for NOT — and output (160, 60);
 * 1 kΩ resistor (180…240, 60); LED standing at (262, 90), anode (262, 60),
 * cathode (262, 120) on ground.
 */
export function LogicGateLab() {
  const t = useCopy(COPY)
  const [kind, setKind] = React.useState<Kind>("and")
  const [a, setA] = React.useState(true)
  const [b, setB] = React.useState(false)
  const g = { ...GATES[kind], ...t.gates[kind] }
  const options = (Object.keys(GATES) as Kind[]).map((k) => ({ value: k, label: t.option(t.gates[k].name, GATES[k].english) }))
  const single = kind === "not"
  const y = g.fn(a, b)
  // 5 V supply, about 2 V across a red LED, 1 kΩ in series
  const iLed = y ? (5 - 2) / 1000 : 0
  const hot = (on: boolean) => (on ? { color: trace.voltage, width: 2.25 } : {})
  const rows: boolean[][] = single
    ? [[false], [true]]
    : [
        [false, false],
        [false, true],
        [true, false],
        [true, true],
      ]
  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setKind("and")
        setA(true)
        setB(false)
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-8 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          <Schematic width={300} height={150} label={t.circuit(g.name, single)}>
            {single ? (
              <Wire points={[[60, 36], [80, 36], [80, 60], [100, 60]]} {...hot(a)} />
            ) : (
              <>
                <Wire points={[[60, 36], [80, 36], [80, 52], [100, 52]]} {...hot(a)} />
                <Wire points={[[60, 84], [80, 84], [80, 68], [100, 68]]} {...hot(b)} />
              </>
            )}
            <Wire points={[[160, 60], [180, 60]]} current={iLed} scale={0.004} {...hot(y)} />
            <Wire points={[[240, 60], [262, 60]]} current={iLed} scale={0.004} />
            <Gate x={130} y={60} type={kind} a={a} b={b} out={y} label={g.name} />
            <Resistor x={210} y={60} value="1 kΩ" />
            <Led x={262} y={90} rot={90} color="red" brightness={y ? 1 : 0} label="LED" labelSide="left" />
            <Ground x={262} y={120} />
            <Label x={170} y={50} color={y ? trace.voltage : undefined} muted={!y}>
              Y = {bit(y)}
            </Label>
            <InputPad x={36} y={36} name="A" on={a} onClick={() => setA((v) => !v)} />
            {!single && <InputPad x={36} y={84} name="B" on={b} onClick={() => setB((v) => !v)} />}
          </Schematic>
          <table className="tabular mx-auto w-full max-w-60 border-collapse text-center text-body">
            <caption className="mb-1.5 text-caption text-muted-foreground">{t.table(g.name)}</caption>
            <thead>
              <tr className="border-b text-small text-muted-foreground">
                <th scope="col" className="px-3 py-1.5 font-medium">
                  A
                </th>
                {!single && (
                  <th scope="col" className="px-3 py-1.5 font-medium">
                    B
                  </th>
                )}
                <th scope="col" className="px-3 py-1.5 font-medium">
                  Y
                </th>
                <th scope="col" className="w-12 px-1 py-1.5 font-medium">
                  <span className="sr-only">{t.currentRow}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([ra, rb = false]) => {
                const current = ra === a && (single || rb === b)
                return (
                  <tr key={`${bit(ra)}${bit(rb)}`} aria-current={current ? "true" : undefined} className={cn("border-b last:border-b-0", current ? "bg-selected font-semibold" : "text-muted-foreground")}>
                    <td className="px-3 py-1.5">{bit(ra)}</td>
                    {!single && <td className="px-3 py-1.5">{bit(rb)}</td>}
                    <td className="px-3 py-1.5">{bit(g.fn(ra, rb))}</td>
                    <td className="px-1 py-1.5 text-caption font-normal text-muted-foreground">{current ? t.current : ""}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </LabStage>
      <LabControls columns={3}>
        <ControlField label={t.gate}>
          <Select options={options} value={kind} onValueChange={(v) => setKind(v as Kind)} aria-label={t.gate} />
        </ControlField>
        <SwitchField label={t.inA} checked={a} onChange={setA} hint={a ? t.high : t.low} />
        {!single && <SwitchField label={t.inB} checked={b} onChange={setB} hint={b ? t.high : t.low} />}
      </LabControls>
      <LabReadouts>
        <Readout label={t.expr} value={<Tex>{`Y = ${g.expr}`}</Tex>} />
        <Readout label={t.out} value={t.outValue(bit(y), y)} color={y ? trace.voltage : undefined} />
        <Readout label={t.chip} value={g.chip} />
      </LabReadouts>
      <LabNote>{t.note(g.name, g.rule, bit(a), single ? null : bit(b), bit(y), y)}</LabNote>
    </Lab>
  )
}
