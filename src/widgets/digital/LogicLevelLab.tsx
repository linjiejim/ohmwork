import * as React from "react"
import { useCopy } from "@/i18n/react"
import { catVar } from "jim-learn/kit/lib"
import { ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Readout, Schematic, Segmented, SliderField, fixed, trace } from "@/lab"

type Family = "cmos33" | "cmos5" | "ttl5"

/*
 * Guaranteed levels of the three families a beginner meets (the usual JEDEC /
 * TI logic-level chart): inputs must see ≤ VIL for 0 and ≥ VIH for 1; outputs
 * promise ≤ VOL and ≥ VOH. `limit` is where an input pin's protection gives up:
 * about VCC + 0.3 V for a pin that is not 5 V tolerant.
 */
const FAMILIES: Record<Family, { name: string; vcc: number; vil: number; vih: number; vol: number; voh: number; limit: number }> = {
  cmos33: { name: "3.3 V CMOS", vcc: 3.3, vil: 0.8, vih: 2.0, vol: 0.4, voh: 2.4, limit: 3.6 },
  cmos5: { name: "5 V CMOS", vcc: 5, vil: 1.5, vih: 3.5, vol: 0.5, voh: 4.44, limit: 5.5 },
  ttl5: { name: "5 V TTL", vcc: 5, vil: 0.8, vih: 2.0, vol: 0.4, voh: 2.4, limit: 5.5 },
}

const OPTIONS: { value: Family; label: string }[] = [
  { value: "cmos33", label: "3.3 V CMOS" },
  { value: "cmos5", label: "5 V CMOS" },
  { value: "ttl5", label: "5 V TTL" },
]

const V_MAX = 5
const LOW = catVar("gray")
const WARN = "var(--warning)"
const BAD = "var(--destructive)"

// canvas: 300 × 228. Voltage runs up the page: 0 V at y = 214, 5 V at y = 24.
const yOf = (v: number) => 214 - 38 * v
const OUT_X = 82 // output bar: x 82…118
const IN_X = 176 // input bar: x 176…212
const BAR_W = 36

/** "2.0 V", "4.44 V": one decimal unless the spec needs two. */
const volts = (v: number) => `${fixed(v, Math.abs(v * 10 - Math.round(v * 10)) < 1e-9 ? 1 : 2)} V`

/** A filled band of a level bar between two voltages. */
function Band({ x, from, to, color, text }: { x: number; from: number; to: number; color: string; text?: string }) {
  const top = yOf(to)
  const h = yOf(from) - top
  return (
    <>
      <rect x={x} y={top} width={BAR_W} height={h} fill={color} fillOpacity={0.24} stroke="none" />
      {text && h >= 16 && (
        <Label x={x + BAR_W / 2} y={top + h / 2 + 4.5} weight={600}>
          {text}
        </Label>
      )}
    </>
  )
}

const COPY = {
  zh: {
    verdict: { over: "超过上限", high: "逻辑 1", low: "逻辑 0", unsure: "不确定" },
    title: "逻辑电平刻度",
    hint: "拖动输入电压，看它被认作 0、1，还是落进不确定区。再换一个逻辑系列，门槛会跟着变。",
    chart: (name: string, v: string) => `${name} 的逻辑电平：输出保证的范围和输入认可的范围，以及当前输入电压 ${v} V`,
    outBar: "输出保证",
    inBar: "输入认作",
    undefinedBand: "不定",
    overBand: "超限",
    limit: (v: string) => `上限 ${v}`,
    vin: "输入电压",
    family: "接收这个电压的芯片",
    familyAria: "逻辑系列",
    readAs: "被认作",
    nmLow: "低电平噪声容限",
    nmHigh: "高电平噪声容限",
    noteOver: (v: string, limit: string) => `${v} V 超过了 ${limit} 的上限（电源电压加 0.3 V）。不耐 5 V 的引脚会被灌进电流，可能损坏。5 V 的信号要先分压或做电平转换。`,
    noteHigh: (v: string, vih: string, name: string) => `${v} V 不低于 VIH（${vih}），${name} 的输入保证把它认作 1。`,
    noteLow: (v: string, vil: string, name: string) => `${v} V 不高于 VIL（${vil}），${name} 的输入保证把它认作 0。`,
    noteMixed: (v: string, vih: string) => `${v} V 落在不确定区。3.3 V 芯片输出的高电平（2.4–3.3 V）正好在这里：5 V CMOS 的输入要 ${vih} 以上才保证认作 1。`,
    noteUnsure: (v: string) => `${v} V 落在 VIL 和 VIH 之间：芯片不保证认成 0 还是 1，输出可能乱跳，输入级还会额外耗电。`,
  },
  en: {
    verdict: { over: "Over the limit", high: "Logic 1", low: "Logic 0", unsure: "Indeterminate" },
    title: "Logic level scale",
    hint: "Drag the input voltage and see whether it reads as 0, as 1, or falls into the indeterminate region. Then switch logic families and watch the thresholds move.",
    chart: (name: string, v: string) => `${name} logic levels: the range an output guarantees, the range an input accepts, and the present input voltage, ${v} V`,
    outBar: "Output gives",
    inBar: "Input reads",
    undefinedBand: "?",
    overBand: "Over",
    limit: (v: string) => `Max ${v}`,
    vin: "Input voltage",
    family: "Chip receiving this voltage",
    familyAria: "Logic family",
    readAs: "Reads as",
    nmLow: "Low-level noise margin",
    nmHigh: "High-level noise margin",
    noteOver: (v: string, limit: string) =>
      `${v} V is above the ${limit} limit (the supply voltage plus 0.3 V). A pin that isn't 5 V tolerant gets current forced into it and may be damaged. Divide a 5 V signal down or level-shift it first.`,
    noteHigh: (v: string, vih: string, name: string) => `${v} V is at or above VIH (${vih}), so a ${name} input is guaranteed to read it as 1.`,
    noteLow: (v: string, vil: string, name: string) => `${v} V is at or below VIL (${vil}), so a ${name} input is guaranteed to read it as 0.`,
    noteMixed: (v: string, vih: string) =>
      `${v} V falls in the indeterminate region. That's exactly where a 3.3 V chip's high output (2.4–3.3 V) lands: a 5 V CMOS input needs ${vih} or more to guarantee a 1.`,
    noteUnsure: (v: string) => `${v} V is between VIL and VIH: the chip doesn't guarantee reading it as 0 or 1, its output may jitter, and its input stage draws extra power.`,
  },
}

/**
 * The logic-level chart as a live picture: what an output of the family
 * guarantees (left bar) against what its input accepts (right bar), with a
 * pointer for the voltage actually arriving at the input.
 */
export function LogicLevelLab() {
  const t = useCopy(COPY)
  const [v, setV] = React.useState(3.3)
  const [family, setFamily] = React.useState<Family>("cmos5")
  const f = FAMILIES[family]
  const verdict = v > f.limit ? "over" : v >= f.vih ? "high" : v <= f.vil ? "low" : "unsure"
  const pointer = { over: BAD, high: trace.voltage, low: "var(--foreground)", unsure: WARN }[verdict]
  const verdictText = t.verdict[verdict]
  const inTop = Math.min(f.limit, V_MAX)
  const py = yOf(v)
  // 3.3 V parts put out about 2.4–3.3 V for a 1: exactly the range a 5 V CMOS input cannot promise to read
  const mixed = family === "cmos5" && verdict === "unsure" && v >= 2.4
  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setV(3.3)
        setFamily("cmos5")
      }}
    >
      <LabStage>
        <Schematic width={300} height={228} label={t.chart(f.name, fixed(v, 2))}>
          <Label x={OUT_X + BAR_W / 2} y={14} muted>
            {t.outBar}
          </Label>
          <Label x={IN_X + BAR_W / 2} y={14} muted>
            {t.inBar}
          </Label>
          {/* output bar: 0…VCC, with the two guaranteed bands */}
          <Band x={OUT_X} from={0} to={f.vol} color={LOW} />
          <Band x={OUT_X} from={f.voh} to={f.vcc} color={trace.voltage} />
          <rect x={OUT_X} y={yOf(f.vcc)} width={BAR_W} height={yOf(0) - yOf(f.vcc)} stroke="var(--input)" />
          {[
            { at: f.vcc, text: `VCC ${fixed(f.vcc, f.vcc === 5 ? 0 : 1)} V` },
            { at: f.voh, text: `VOH ${volts(f.voh)}` },
            { at: f.vol, text: `VOL ${volts(f.vol)}` },
          ].map((m) => (
            <g key={m.text}>
              <path d={`M${OUT_X - 5} ${yOf(m.at)}H${OUT_X}`} />
              <Label x={OUT_X - 8} y={yOf(m.at) + 4.5} anchor="end" muted>
                {m.text}
              </Label>
            </g>
          ))}
          {/* input bar: 0…5 V, cut into "0", undefined, "1" and (for 3.3 V parts) the over-voltage zone */}
          <Band x={IN_X} from={0} to={f.vil} color={LOW} text="0" />
          <Band x={IN_X} from={f.vil} to={f.vih} color={WARN} text={t.undefinedBand} />
          <Band x={IN_X} from={f.vih} to={inTop} color={trace.voltage} text="1" />
          {inTop < V_MAX && <Band x={IN_X} from={inTop} to={V_MAX} color={BAD} text={t.overBand} />}
          <rect x={IN_X} y={yOf(V_MAX)} width={BAR_W} height={yOf(0) - yOf(V_MAX)} stroke="var(--input)" />
          {[
            ...(inTop < V_MAX ? [{ at: inTop, text: t.limit(volts(inTop)) }] : []),
            { at: f.vih, text: `VIH ${volts(f.vih)}` },
            { at: f.vil, text: `VIL ${volts(f.vil)}` },
          ].map((m) => (
            <g key={m.text}>
              <path d={`M${IN_X + BAR_W} ${yOf(m.at)}H${IN_X + BAR_W + 5}`} />
              <Label x={IN_X + BAR_W + 8} y={yOf(m.at) + 4.5} anchor="start" muted>
                {m.text}
              </Label>
            </g>
          ))}
          {/* the voltage arriving at the input: an arrow from the gap into the input bar */}
          <path d={`M124 ${py}H${IN_X - 7}`} stroke={pointer} strokeWidth={2.25} />
          <path d={`M${IN_X - 9} ${py - 5}L${IN_X} ${py}L${IN_X - 9} ${py + 5}Z`} fill={pointer} stroke={pointer} strokeWidth={1} />
          <Label x={146} y={py < 60 ? py + 17 : py - 7} color={pointer} weight={600}>
            {fixed(v, 2)} V
          </Label>
        </Schematic>
      </LabStage>
      <LabControls columns={1}>
        <SliderField label={t.vin} value={v} onChange={setV} min={0} max={V_MAX} step={0.05} format={(x) => `${fixed(x, 2)} V`} color={trace.voltage} />
        <ControlField label={t.family}>
          <Segmented size="sm" value={family} onValueChange={setFamily} options={OPTIONS} aria-label={t.familyAria} />
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={t.vin} value={`${fixed(v, 2)} V`} color={trace.voltage} />
        <Readout label={t.readAs} value={verdictText} />
        <Readout label={t.nmLow} value={`${fixed(f.vil - f.vol, 2)} V`} sub="VIL − VOL" />
        <Readout label={t.nmHigh} value={`${fixed(f.voh - f.vih, 2)} V`} sub="VOH − VIH" />
      </LabReadouts>
      <LabNote tone={verdict === "over" ? "bad" : verdict === "unsure" ? "warn" : "neutral"}>
        {verdict === "over"
          ? t.noteOver(fixed(v, 2), volts(f.limit))
          : verdict === "high"
            ? t.noteHigh(fixed(v, 2), volts(f.vih), f.name)
            : verdict === "low"
              ? t.noteLow(fixed(v, 2), volts(f.vil), f.name)
              : mixed
                ? t.noteMixed(fixed(v, 2), volts(f.vih))
                : t.noteUnsure(fixed(v, 2))}
      </LabNote>
    </Lab>
  )
}
