import * as React from "react"
import { Check, X as Cross } from "lucide-react"
import { useCopy } from "@/i18n/react"
import { cn } from "@/lib/utils"
import { Battery, Bjt, Button, Capacitor, Crystal, Diode, Fuse, Gate, Ground, Inductor, Lab, LabNote, LabStage, Led, Mosfet, OpAmp, Resistor, Schematic, Switch, Wire } from "@/lab"
import { shuffled } from "./kit"

/*
 * Canvas 200 × 100, every symbol centred on (100, 50). Transistors sit at x − 6 so the
 * body (gate / base lead to the right-hand leads) looks centred; the op-amp at x − 2.
 * No designators or values are drawn: they would give the answer away.
 */
const X = 100
const Y = 50

type Name =
  | "resistor"
  | "inductor"
  | "fuse"
  | "crystal"
  | "capacitor"
  | "electrolytic"
  | "nonPolar"
  | "battery"
  | "switch"
  | "diode"
  | "anyDiode"
  | "zener"
  | "schottky"
  | "led"
  | "npn"
  | "pnp"
  | "nmos"
  | "pmos"
  | "opamp"
  | "and"
  | "not"
  | "ground"
  | "supply"
  | "antenna"
  | "testPoint"

type QuestionId =
  | "resistor"
  | "resistorIec"
  | "electrolytic"
  | "capacitor"
  | "inductor"
  | "diode"
  | "zener"
  | "schottky"
  | "led"
  | "npn"
  | "pnp"
  | "nmos"
  | "pmos"
  | "crystal"
  | "fuse"
  | "battery"
  | "switch"
  | "opamp"
  | "not"
  | "ground"

const COPY = {
  zh: {
    names: {
      resistor: "电阻",
      inductor: "电感",
      fuse: "保险丝",
      crystal: "晶振",
      capacitor: "电容",
      electrolytic: "电解电容",
      nonPolar: "无极性电容",
      battery: "电池",
      switch: "开关",
      diode: "普通二极管",
      anyDiode: "二极管",
      zener: "稳压二极管",
      schottky: "肖特基二极管",
      led: "发光二极管",
      npn: "NPN 三极管",
      pnp: "PNP 三极管",
      nmos: "N 沟道 MOSFET",
      pmos: "P 沟道 MOSFET",
      opamp: "运算放大器",
      and: "与门",
      not: "非门",
      ground: "地",
      supply: "电源",
      antenna: "天线",
      testPoint: "测试点",
    } satisfies Record<Name, string>,
    why: {
      resistor: "折线是美标的电阻画法，位号 R。",
      resistorIec: "国标和 IEC 把电阻画成空心矩形，位号 R。保险丝的矩形里有一根线穿过。",
      electrolytic: "两块一样长的极板加一个「+」号：有极性的电解电容，位号 C。电池的两块板一长一短。",
      capacitor: "两块平行极板、没有「+」号：无极性电容，位号 C。",
      inductor: "一串半圆是线圈：电感，位号 L。",
      diode: "三角形加一条直竖线，没有折角也没有箭头：普通二极管，位号 D。竖线一端是负极。",
      zener: "竖线两端带折角：稳压二极管（齐纳管），反向接在电路里用。",
      schottky: "竖线两端弯成 S 形：肖特基二极管，压降低、速度快。",
      led: "两个向外的箭头表示发光：LED，位号 D 或 LED。",
      npn: "基极是一根粗竖线，发射极上的箭头朝外：NPN 三极管，位号 Q。",
      pnp: "箭头朝里、指向基极：PNP 三极管。",
      nmos: "栅极和沟道之间隔着一道缝（绝缘栅），箭头指向沟道：N 沟道 MOSFET，位号 Q。",
      pmos: "绝缘栅，箭头背离沟道：P 沟道 MOSFET。",
      crystal: "两块极板中间夹一块晶体：晶振，位号 Y。",
      fuse: "矩形中间穿过一根线：保险丝，位号 F。",
      battery: "一长一短两块板，长的是正极：电池，位号 BT。",
      switch: "一根抬起的杠杆：开关，位号 SW。按下去两端接通。",
      opamp: "三角形左边两个输入，标着 − 和 +：运算放大器，位号 U。非门的输出端有个小圆圈，也只有一个输入。",
      not: "三角形加输出端的小圆圈：非门，输出和输入相反。整颗芯片的位号是 U。",
      ground: "由长到短的几条横线：地（GND），0 V 参考点。画着它的地方都连在一起。",
    } satisfies Record<QuestionId, string>,
    title: "认符号",
    hint: "看图选名字。答完会告诉你怎么从图上认出来，再点「下一题」。",
    question: (n: React.ReactNode, total: React.ReactNode) => (
      <>
        第 {n} 题，共 {total} 题：这是什么符号？
      </>
    ),
    symbol: "待辨认的电路符号",
    options: "选项",
    pick: "选一个名字。",
    verdict: (right: boolean, name: string, why: string) => `${right ? "答对了。" : `不对，这是${name}。`}${why}`,
    score: "得分",
    roundDone: (all: boolean) => `，这一轮答完了${all ? "，全对" : ""}`,
    again: "再来一轮",
    next: "下一题",
  },
  en: {
    names: {
      resistor: "Resistor",
      inductor: "Inductor",
      fuse: "Fuse",
      crystal: "Crystal",
      capacitor: "Capacitor",
      electrolytic: "Electrolytic capacitor",
      nonPolar: "Non-polarized capacitor",
      battery: "Battery",
      switch: "Switch",
      diode: "Standard diode",
      anyDiode: "Diode",
      zener: "Zener diode",
      schottky: "Schottky diode",
      led: "LED",
      npn: "NPN transistor",
      pnp: "PNP transistor",
      nmos: "N-channel MOSFET",
      pmos: "P-channel MOSFET",
      opamp: "Op-amp",
      and: "AND gate",
      not: "NOT gate",
      ground: "Ground",
      supply: "Power supply",
      antenna: "Antenna",
      testPoint: "Test point",
    },
    why: {
      resistor: "A zigzag is the US way to draw a resistor. Designator R.",
      resistorIec: "IEC (and China's GB standard) draws a resistor as an empty rectangle. Designator R. A fuse's rectangle has a line running through it.",
      electrolytic: "Two plates of the same length and a “+”: a polarized electrolytic capacitor, designator C. A battery's two plates are one long, one short.",
      capacitor: "Two parallel plates and no “+”: a non-polarized capacitor, designator C.",
      inductor: "A row of humps is a coil: an inductor, designator L.",
      diode: "A triangle and a straight bar, with no bent ends and no arrows: a standard diode, designator D. The bar end is the cathode.",
      zener: "The bar has bent ends: a Zener diode, used reverse-biased in a circuit.",
      schottky: "The bar's ends curl into an S: a Schottky diode, with a low forward drop and fast switching.",
      led: "Two arrows pointing outward mean it gives off light: an LED, designator D or LED.",
      npn: "The base is a thick vertical bar and the arrow on the emitter points out: an NPN transistor, designator Q.",
      pnp: "The arrow points in, toward the base: a PNP transistor.",
      nmos: "A gap separates the gate from the channel (an insulated gate), and the arrow points at the channel: an N-channel MOSFET, designator Q.",
      pmos: "Insulated gate, arrow pointing away from the channel: a P-channel MOSFET.",
      crystal: "A slab of crystal between two plates: a crystal, designator Y.",
      fuse: "A rectangle with a line running through it: a fuse, designator F.",
      battery: "One long plate and one short, the long one positive: a battery, designator BT.",
      switch: "A raised lever: a switch, designator SW. Press it and the two ends connect.",
      opamp: "A triangle with two inputs on the left, marked − and +: an op-amp, designator U. A NOT gate has a small circle on its output and only one input.",
      not: "A triangle with a small circle at the output: a NOT gate, whose output is the opposite of its input. The chip as a whole has designator U.",
      ground: "A few horizontal lines, long to short: ground (GND), the 0 V reference. Every place it's drawn is connected together.",
    },
    title: "Name that symbol",
    hint: "Look at the symbol and pick its name. After you answer you'll see how to recognize it; then click “Next”.",
    question: (n: React.ReactNode, total: React.ReactNode) => (
      <>
        Question {n} of {total}: what is this symbol?
      </>
    ),
    symbol: "The symbol to identify",
    options: "Options",
    pick: "Pick a name.",
    verdict: (right: boolean, name: string, why: string) => `${right ? "Correct." : `Not quite. Answer: ${name}.`} ${why}`,
    score: "Score",
    roundDone: (all: boolean) => `. Round complete${all ? ", all correct" : ""}`,
    again: "Another round",
    next: "Next",
  },
}

interface Question {
  id: QuestionId
  /** The right name. */
  name: Name
  /** Three wrong names that look plausible next to this symbol. */
  wrong: [Name, Name, Name]
  draw: React.ReactNode
}

const DIODES: Name[] = ["diode", "zener", "schottky", "led"]
const TRANSISTORS: Name[] = ["npn", "pnp", "nmos", "pmos"]
const others = (all: Name[], right: Name) => all.filter((n) => n !== right) as [Name, Name, Name]

const QUESTIONS: Question[] = [
  { id: "resistor", name: "resistor", wrong: ["inductor", "fuse", "crystal"], draw: <Resistor x={X} y={Y} /> },
  { id: "resistorIec", name: "resistor", wrong: ["fuse", "capacitor", "crystal"], draw: <Resistor x={X} y={Y} variant="iec" /> },
  { id: "electrolytic", name: "electrolytic", wrong: ["nonPolar", "battery", "crystal"], draw: <Capacitor x={X} y={Y} polarized /> },
  { id: "capacitor", name: "capacitor", wrong: ["battery", "crystal", "switch"], draw: <Capacitor x={X} y={Y} /> },
  { id: "inductor", name: "inductor", wrong: ["resistor", "fuse", "crystal"], draw: <Inductor x={X} y={Y} /> },
  { id: "diode", name: "diode", wrong: others(DIODES, "diode"), draw: <Diode x={X} y={Y} /> },
  { id: "zener", name: "zener", wrong: others(DIODES, "zener"), draw: <Diode x={X} y={Y} variant="zener" /> },
  { id: "schottky", name: "schottky", wrong: others(DIODES, "schottky"), draw: <Diode x={X} y={Y} variant="schottky" /> },
  { id: "led", name: "led", wrong: others(DIODES, "led"), draw: <Led x={X} y={Y + 4} /> },
  { id: "npn", name: "npn", wrong: others(TRANSISTORS, "npn"), draw: <Bjt x={X - 6} y={Y} /> },
  { id: "pnp", name: "pnp", wrong: others(TRANSISTORS, "pnp"), draw: <Bjt x={X - 6} y={Y} type="pnp" /> },
  { id: "nmos", name: "nmos", wrong: others(TRANSISTORS, "nmos"), draw: <Mosfet x={X - 6} y={Y} /> },
  { id: "pmos", name: "pmos", wrong: others(TRANSISTORS, "pmos"), draw: <Mosfet x={X - 6} y={Y} type="p" /> },
  { id: "crystal", name: "crystal", wrong: ["capacitor", "fuse", "battery"], draw: <Crystal x={X} y={Y} /> },
  { id: "fuse", name: "fuse", wrong: ["resistor", "crystal", "inductor"], draw: <Fuse x={X} y={Y} /> },
  { id: "battery", name: "battery", wrong: ["electrolytic", "capacitor", "crystal"], draw: <Battery x={X} y={Y} /> },
  { id: "switch", name: "switch", wrong: ["fuse", "anyDiode", "capacitor"], draw: <Switch x={X} y={Y + 4} /> },
  { id: "opamp", name: "opamp", wrong: ["and", "not", "anyDiode"], draw: <OpAmp x={X - 2} y={Y} /> },
  { id: "not", name: "not", wrong: ["opamp", "anyDiode", "and"], draw: <Gate x={X} y={Y} type="not" /> },
  {
    id: "ground",
    name: "ground",
    wrong: ["supply", "antenna", "testPoint"],
    draw: (
      <>
        <Wire points={[[X, Y - 26], [X, Y - 6]]} />
        <Ground x={X} y={Y - 6} />
      </>
    ),
  },
]

/** Seed of the first round; each "再来一轮" moves to the next seed, so every round has its own fixed order. */
const SEED = 2024

/** A symbol-naming game: one symbol, four names, a one-line explanation and a running score. */
export function SymbolQuizLab() {
  const t = useCopy(COPY)
  const [round, setRound] = React.useState(0)
  const [pos, setPos] = React.useState(0)
  const [picked, setPicked] = React.useState<Name | null>(null)
  const [score, setScore] = React.useState(0)

  const order = React.useMemo(() => shuffled(QUESTIONS, SEED + round), [round])
  const q = order[Math.min(pos, order.length - 1)]
  const options = React.useMemo(() => shuffled([q.name, ...q.wrong], SEED * 31 + round * 101 + pos), [q, round, pos])
  const answered = picked != null
  const right = picked === q.name
  const last = pos === order.length - 1

  const pick = (name: Name) => {
    if (answered) return
    setPicked(name)
    if (name === q.name) setScore((s) => s + 1)
  }
  const next = () => {
    if (!answered) return
    if (last) {
      setRound((r) => r + 1)
      setPos(0)
      setScore(0)
    } else {
      setPos((p) => p + 1)
    }
    setPicked(null)
  }
  const reset = () => {
    setRound(0)
    setPos(0)
    setPicked(null)
    setScore(0)
  }

  const done = pos + (answered ? 1 : 0)
  return (
    <Lab title={t.title} hint={t.hint} onReset={reset}>
      <LabStage>
        <p className="mb-2 text-center text-small text-muted-foreground">
          {t.question(<span className="tabular">{pos + 1}</span>, <span className="tabular">{order.length}</span>)}
        </p>
        <Schematic width={200} height={100} label={t.symbol}>
          {q.draw}
        </Schematic>
      </LabStage>
      <div className="grid gap-2 px-4 py-3 @md:grid-cols-2" role="group" aria-label={t.options}>
        {options.map((name) => {
          const isRight = answered && name === q.name
          const isWrong = answered && name === picked && !right
          return (
            <Button
              key={name}
              disabled={answered && !isRight && !isWrong}
              onClick={() => pick(name)}
              aria-pressed={name === picked}
              className={cn("justify-start", isRight && "border-success bg-success-subtle hover:bg-success-subtle", isWrong && "border-destructive bg-destructive-subtle hover:bg-destructive-subtle")}
            >
              {isRight ? <Check aria-hidden className="text-success" /> : isWrong ? <Cross aria-hidden className="text-destructive" /> : null}
              {t.names[name]}
            </Button>
          )
        })}
      </div>
      <LabNote tone={!answered ? "neutral" : right ? "good" : "bad"}>
        {!answered ? t.pick : t.verdict(right, t.names[q.name], t.why[q.id])}
      </LabNote>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <p className="text-small text-muted-foreground">
          {t.score} <span className="tabular font-medium text-foreground">{score}</span> / <span className="tabular">{done}</span>
          {answered && last && t.roundDone(score === order.length)}
        </p>
        <Button size="sm" variant={answered ? "primary" : "secondary"} disabled={!answered} onClick={next}>
          {last ? t.again : t.next}
        </Button>
      </div>
    </Lab>
  )
}
