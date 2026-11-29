import * as React from "react"
import { ArrowDown } from "lucide-react"
import { useCopy } from "@/i18n/react"
import { cn } from "@/lib/utils"
import { Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Readout, Schematic, SliderField, SwitchField, glow } from "@/lab"

const SEGMENTS = ["a", "b", "c", "d", "e", "f", "g"] as const

/** Which segments light for 0–F. Bit 0 is segment a … bit 6 is segment g (the usual "gfedcba" code). */
const CODES = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f, 0x77, 0x7c, 0x39, 0x5e, 0x79, 0x71]
const GLYPHS = "0123456789AbCdEF"

const LIT = glow.red

const hex2 = (n: number) => `0x${n.toString(16).toUpperCase().padStart(2, "0")}`

// The digit on a 140 × 196 canvas: bars a / g / d at y = 34 / 98 / 162, columns f, e at x = 40 and b, c at x = 100.
const horizontal = (cx: number, cy: number) => `${cx - 28},${cy} ${cx - 21},${cy - 7} ${cx + 21},${cy - 7} ${cx + 28},${cy} ${cx + 21},${cy + 7} ${cx - 21},${cy + 7}`
const vertical = (cx: number, cy: number) => `${cx},${cy - 30} ${cx + 7},${cy - 23} ${cx + 7},${cy + 23} ${cx},${cy + 30} ${cx - 7},${cy + 23} ${cx - 7},${cy - 23}`
const SHAPES: Record<(typeof SEGMENTS)[number], { points: string; label: [number, number] }> = {
  a: { points: horizontal(70, 34), label: [70, 19] },
  b: { points: vertical(100, 66), label: [118, 70.5] },
  c: { points: vertical(100, 130), label: [118, 134.5] },
  d: { points: horizontal(70, 162), label: [70, 185] },
  e: { points: vertical(40, 130), label: [22, 134.5] },
  f: { points: vertical(40, 66), label: [22, 70.5] },
  g: { points: horizontal(70, 98), label: [70, 85] },
}

const COPY = {
  zh: {
    title: "七段译码器",
    hint: "点 4 个输入位，或者拖滑块从 0 走到 15：译码器决定 a–g 七段里哪几段亮。",
    inputs: "4 位二进制输入",
    bitAria: (i: number, weight: number, on: number) => `输入位 D${i}（位权 ${weight}），现在是 ${on}，点击翻转`,
    lines: (anode: boolean) => `译码器的 7 根输出线${anode ? "（低电平点亮）" : "（高电平点亮）"}`,
    display: (glyph: string, lit: string) => `七段数码管，显示 ${glyph}，点亮的段：${lit}`,
    value: "输入的数",
    valueFormat: (v: number, bits: string) => `${v}（${bits}）`,
    anode: "换成共阳数码管",
    anodeHint: "公共端接电源，输出低电平的段才亮",
    binary: "二进制",
    hex: "十六进制",
    shown: "数码管显示",
    code: "段码（gfedcba）",
    note: (bits: string, v: number, lit: string, count: number, glyph: string) => `输入 ${bits}（十进制 ${v}）：点亮 ${lit} 这 ${count} 段，显示「${glyph}」。`,
    lowercase: "七段拼不出大写的 B 和 D（会和 8、0 长得一样），所以用小写的 b、d。",
    inverted: "共阳接法下输出全部取反：要亮的段输出 0。",
  },
  en: {
    title: "Seven-segment decoder",
    hint: "Click the 4 input bits, or drag the slider from 0 to 15: the decoder decides which of the seven segments a–g light.",
    inputs: "4-bit binary input",
    bitAria: (i: number, weight: number, on: number) => `Input bit D${i} (weight ${weight}), now ${on}; click to flip`,
    lines: (anode: boolean) => `The decoder's 7 output lines${anode ? " (low lights a segment)" : " (high lights a segment)"}`,
    display: (glyph: string, lit: string) => `Seven-segment display showing ${glyph}, lit segments: ${lit}`,
    value: "Input number",
    valueFormat: (v: number, bits: string) => `${v} (${bits})`,
    anode: "Use a common-anode display",
    anodeHint: "The common pin goes to the supply, so a segment lights only when its output is low",
    binary: "Binary",
    hex: "Hexadecimal",
    shown: "Display shows",
    code: "Segment code (gfedcba)",
    note: (bits: string, v: number, lit: string, count: number, glyph: string) => `Input ${bits} (decimal ${v}): ${count} segments light (${lit}), showing “${glyph}”. `,
    lowercase: "Seven segments can't form a capital B or D (they'd look like 8 and 0), so lowercase b and d are used. ",
    inverted: "With a common anode, every output is inverted: a segment that should light gets a 0.",
  },
}

/** Four input bits → the seven segment lines → a digit that shows 0–F. */
export function SevenSegLab() {
  const t = useCopy(COPY)
  const [value, setValue] = React.useState(10)
  const [anode, setAnode] = React.useState(false)
  const code = CODES[value]
  const lit = SEGMENTS.map((_, i) => ((code >> i) & 1) === 1)
  // a common-anode display lights a segment when its line is pulled low
  const level = (on: boolean) => (on !== anode ? 1 : 0)
  const wireCode = anode ? ~code & 0x7f : code
  const litNames = SEGMENTS.filter((_, i) => lit[i]).join(" ")
  const glyph = GLYPHS[value]
  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setValue(10)
        setAnode(false)
      }}
    >
      <LabStage>
        <div className="grid items-center justify-center justify-items-center gap-x-10 gap-y-4 @xl:grid-cols-[auto_auto]">
          <div className="flex flex-col items-center gap-2">
            <p className="text-caption text-muted-foreground">{t.inputs}</p>
            <div className="flex gap-1.5">
              {[3, 2, 1, 0].map((i) => {
                const on = ((value >> i) & 1) === 1
                return (
                  <div key={i} className="flex flex-col items-center gap-0.5">
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={t.bitAria(i, 2 ** i, on ? 1 : 0)}
                      onClick={() => setValue((v) => v ^ (1 << i))}
                      className={cn(
                        "tabular size-9 rounded-md border text-body font-semibold transition-colors duration-(--duration-fast)",
                        on ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background text-muted-foreground hover:bg-accent",
                      )}
                    >
                      {on ? 1 : 0}
                    </button>
                    <span className="tabular text-caption text-faint-foreground">D{i}</span>
                  </div>
                )
              })}
            </div>
            <ArrowDown aria-hidden className="size-4 text-faint-foreground" />
            <p className="text-caption text-muted-foreground">{t.lines(anode)}</p>
            <div className="flex gap-1">
              {SEGMENTS.map((name, i) => (
                <div key={name} className="flex flex-col items-center gap-0.5">
                  <span
                    className={cn("tabular grid size-7 place-items-center rounded-sm border bg-background text-small font-semibold", !lit[i] && "border-input text-faint-foreground")}
                    style={lit[i] ? { borderColor: LIT, color: LIT } : undefined}
                  >
                    {level(lit[i])}
                  </span>
                  <span className="text-caption text-faint-foreground">{name}</span>
                </div>
              ))}
            </div>
          </div>
          <Schematic width={140} height={196} label={t.display(glyph, litNames)}>
            {SEGMENTS.map((name, i) => (
              <g key={name}>
                <polygon points={SHAPES[name].points} fill={lit[i] ? LIT : "var(--input)"} fillOpacity={lit[i] ? 1 : 0.55} stroke="none" />
                <Label x={SHAPES[name].label[0]} y={SHAPES[name].label[1]} muted={!lit[i]} weight={lit[i] ? 600 : 400}>
                  {name}
                </Label>
              </g>
            ))}
          </Schematic>
        </div>
      </LabStage>
      <LabControls>
        <SliderField label={t.value} value={value} onChange={(v) => setValue(Math.round(v))} min={0} max={15} step={1} format={(v) => t.valueFormat(v, bin4(v))} />
        <SwitchField label={t.anode} checked={anode} onChange={setAnode} hint={t.anodeHint} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.binary} value={bin4(value)} />
        <Readout label={t.hex} value={`0x${glyph.toUpperCase()}`} />
        <Readout label={t.shown} value={glyph} color={LIT} />
        <Readout label={t.code} value={hex2(wireCode)} sub={wireCode.toString(2).padStart(7, "0")} />
      </LabReadouts>
      <LabNote>
        {t.note(bin4(value), value, litNames, lit.filter(Boolean).length, glyph)}
        {value === 11 || value === 13 ? t.lowercase : ""}
        {anode ? t.inverted : ""}
      </LabNote>
    </Lab>
  )
}

function bin4(n: number) {
  return n.toString(2).padStart(4, "0")
}
