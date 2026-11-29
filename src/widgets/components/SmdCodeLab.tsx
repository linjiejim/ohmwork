import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Button, ControlField, Input, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Readout, Schematic, Tex, formatSI, tex } from "@/lab"

/* A chip resistor seen from above: black body, white print, tinned end caps. Real-part colours, so they are data. */
const CHIP = {
  body: "#232323", // design-allow: 贴片电阻本体的实物颜色
  mark: "#f2f2f2", // design-allow: 贴片电阻丝印的实物颜色
  cap: "#c4c7ca", // design-allow: 贴片电阻焊端的实物颜色
}

const PRESETS = ["103", "472", "100", "4R7", "1002", "000"]

type Parsed = { ok: true; value: number; style: string; tolerance: string; explain: React.ReactNode; caution?: boolean } | { ok: false; explain: string }

const COPY = {
  zh: {
    jumperStyle: "0 Ω 跳线",
    jumper: "有效数字是 0：这是 0 Ω 电阻，当一根跳线用，用来跨过走线或预留选项。",
    rStyle: "R 当小数点",
    usually5: "通常 ±5%",
    usually1: "通常 ±1%",
    rExplain: (code: string, int: string, frac: string) => `R 站在小数点的位置：${code} 读作 ${int}.${frac} Ω。带小数的小阻值没法用「加几个零」表示，就这样写。`,
    head: (two: boolean, sig: string, zeros: number) => `前${two ? "两" : "三"}位 ${sig} 是有效数字，最后一位 ${zeros} `,
    threeDigit: "三位数字",
    fourDigit: "四位数字",
    noZeros: (head: string, code: string, value: string) => `${head}表示后面一个零也不加：${code} 是 ${value}，不是 ${code} Ω。这是最容易读错的一种。`,
    zeros: (head: string, zeros: number, sum: React.ReactNode) => (
      <>
        {head}表示后面再加 {zeros} 个零：{sum}。
      </>
    ),
    unknown: "认不出这个丝印。这里支持三位或四位数字，以及用 R 当小数点的写法，比如 103、1002、4R7。",
    title: "贴片丝印读数器",
    hint: "输入电阻上印的三位或四位代码，或者点下面的例子。",
    picture: (code: string) => `一只贴片电阻，上面印着 ${code}`,
    actualSize: "0603 封装的实物只有 1.6 mm × 0.8 mm",
    marking: "丝印",
    markingAria: "贴片电阻上的丝印",
    tryThese: "试试这些",
    fill: (code: string) => `填入 ${code}`,
    value: "阻值",
    style: "写法",
    tolerance: "精度",
  },
  en: {
    jumperStyle: "0 Ω jumper",
    jumper: "The significant digits are 0: this is a 0 Ω resistor, used as a jumper to hop over a trace or to leave an option open.",
    rStyle: "R as decimal point",
    usually5: "Usually ±5%",
    usually1: "Usually ±1%",
    rExplain: (code: string, int: string, frac: string) => `The R stands where the decimal point goes: ${code} reads as ${int}.${frac} Ω. A small value with a fraction can't be written as “add some zeros”, so it's written this way.`,
    head: (two: boolean, sig: string, zeros: number) => `The first ${two ? "two" : "three"} digits, ${sig}, are the significant digits, and the last digit, ${zeros}, `,
    threeDigit: "Three digits",
    fourDigit: "Four digits",
    noZeros: (head: string, code: string, value: string) => `${head}means no zeros at all: ${code} is ${value}, not ${code} Ω. This is the one people misread most often.`,
    zeros: (head: string, zeros: number, sum: React.ReactNode) => (
      <>
        {head}means add {zeros} {zeros === 1 ? "zero" : "zeros"}: {sum}.
      </>
    ),
    unknown: "Can't read this marking. This reader handles three or four digits, and the style with R as the decimal point, such as 103, 1002 and 4R7.",
    title: "SMD code reader",
    hint: "Type the three- or four-digit code printed on the resistor, or pick one of the examples below.",
    picture: (code: string) => `A chip resistor marked ${code}`,
    actualSize: "A real 0603 part is only 1.6 mm × 0.8 mm",
    marking: "Marking",
    markingAria: "Marking on the chip resistor",
    tryThese: "Try these",
    fill: (code: string) => `Enter ${code}`,
    value: "Resistance",
    style: "Style",
    tolerance: "Tolerance",
  },
}
type Copy = typeof COPY.zh

/** Decode a chip-resistor marking: three or four digits, or an R standing in for the decimal point. Never returns NaN. */
function parseSmd(raw: string, t: Copy): Parsed {
  const s = raw.trim().toUpperCase()
  const jumper: Parsed = { ok: true, value: 0, style: t.jumperStyle, tolerance: "—", explain: t.jumper }
  if (/^0{1,4}$/.test(s)) return jumper

  const withR = /^(\d*)R(\d*)$/.exec(s)
  if (withR && (s.length === 3 || s.length === 4)) {
    const value = Number(`${withR[1] || "0"}.${withR[2] || "0"}`)
    if (value === 0) return jumper
    return {
      ok: true,
      value,
      style: t.rStyle,
      tolerance: s.length === 3 ? t.usually5 : t.usually1,
      explain: t.rExplain(s, withR[1] || "0", withR[2] || "0"),
    }
  }

  if (/^\d{3,4}$/.test(s)) {
    const nSig = s.length - 1
    const sig = Number(s.slice(0, nSig))
    const zeros = Number(s[nSig])
    if (sig === 0) return jumper
    const value = sig * 10 ** zeros
    const head = t.head(nSig === 2, s.slice(0, nSig), zeros)
    return {
      ok: true,
      value,
      style: nSig === 2 ? t.threeDigit : t.fourDigit,
      tolerance: nSig === 2 ? t.usually5 : t.usually1,
      caution: zeros === 0,
      explain:
        zeros === 0
          ? t.noZeros(head, s, formatSI(value, "Ω"))
          : t.zeros(head, zeros, <Tex>{String.raw`${sig} \times 10^{${zeros}}\,\Omega = ${tex.si(value, "Ω")}`}</Tex>),
    }
  }

  return { ok: false, explain: t.unknown }
}

/** Type a chip-resistor marking (103, 4R7, 1002 …) and see the value it stands for. */
export function SmdCodeLab() {
  const t = useCopy(COPY)
  const [text, setText] = React.useState("103")
  const parsed = parseSmd(text, t)
  const shown = text.trim().toUpperCase().slice(0, 4) || "?"
  return (
    <Lab title={t.title} hint={t.hint} onReset={() => setText("103")}>
      <LabStage>
        <Schematic width={300} height={112} label={t.picture(shown)}>
          <rect x={78} y={24} width={144} height={60} rx={3} fill={CHIP.cap} />
          <rect x={102} y={24} width={96} height={60} fill={CHIP.body} />
          <Label x={150} y={64} size={28} weight={600} color={CHIP.mark}>
            {shown}
          </Label>
          <Label x={150} y={104} muted>
            {t.actualSize}
          </Label>
        </Schematic>
      </LabStage>
      <LabControls>
        <ControlField label={t.marking}>
          <Input className="w-28" value={text} maxLength={4} onChange={(e) => setText(e.target.value.slice(0, 4))} aria-label={t.markingAria} spellCheck={false} autoComplete="off" />
        </ControlField>
        <ControlField label={t.tryThese}>
          {PRESETS.map((code) => (
            <Button key={code} size="sm" className="tabular" aria-label={t.fill(code)} onClick={() => setText(code)}>
              {code}
            </Button>
          ))}
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={t.value} value={parsed.ok ? formatSI(parsed.value, "Ω") : "—"} />
        <Readout label={t.style} value={parsed.ok ? parsed.style : "—"} />
        <Readout label={t.tolerance} value={parsed.ok ? parsed.tolerance : "—"} />
      </LabReadouts>
      <LabNote tone={!parsed.ok || parsed.caution ? "warn" : "neutral"}>{parsed.explain}</LabNote>
    </Lab>
  )
}
