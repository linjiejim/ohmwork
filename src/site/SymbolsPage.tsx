import type * as React from "react"
import { Link } from "react-router"
import { Page, PageHeader, Section } from "jim-learn/kit/ui"
import { CHAPTERS, LESSONS, chapterPath, chapterText, lessonPath, lessonText } from "@/curriculum/curriculum"
import type { Locale } from "@/i18n/locale"
import { useCopy, useLocale, useLocalePath } from "@/i18n/react"
import { Antenna, Battery, Bjt, Capacitor, Chip, Coil, Contact, Crystal, Diode, Fuse, Gate, Ground, Inductor, Junction, Lamp, Led, Meter, Mosfet, OpAmp, Port, Potentiometer, Rail, Resistor, Schematic, Source, Switch, Wire } from "@/lab"

const COPY = {
  zh: {
    title: "符号速查",
    info: "原理图上的常见符号：长什么样、位号用什么字母、怎么读。",
    related: (label: string) => `相关课程：${label}`,
    groups: {
      passives: "电阻、电容、电感",
      power: "电源与地",
      diodes: "二极管",
      transistors: "晶体管",
      logic: "集成电路与逻辑门",
      other: "开关、指示与连接",
      control: "电气控制",
    },
    items: {
      resistor: { name: "电阻", note: "限流、分压、上拉。折线是美标画法。" },
      resistorIec: { name: "电阻（国标）", note: "国标和 IEC 画成一个矩形，意思完全一样。" },
      variable: { name: "可变电阻", note: "斜箭头表示阻值可调。" },
      pot: { name: "电位器", note: "三个脚：两端是整只电阻，中间箭头是滑动触点。" },
      capacitor: { name: "电容", note: "两块平行极板，无极性。" },
      electrolytic: { name: "电解电容", note: "有极性，「+」一侧接高电位，接反会损坏。" },
      inductor: { name: "电感", note: "一串线圈。" },
      cored: { name: "带磁芯电感", note: "两条线表示铁芯或铁氧体磁芯。" },
      crystal: { name: "晶振", note: "夹在两块极板间的石英晶体，提供精确的时钟频率。" },
      fuse: { name: "保险丝", note: "电流过大时熔断，保护后面的电路。" },
      battery: { name: "电池", note: "长线是正极，短粗线是负极。" },
      dc: { name: "直流电压源", note: "理想电压源，标了正负。" },
      ac: { name: "交流电源", note: "圆圈里一个正弦波。" },
      current: { name: "电流源", note: "箭头是电流方向。" },
      ground: { name: "地", note: "0 V 参考点。所有画了这个符号的地方都连在一起。" },
      rail: { name: "电源轨", note: "一小段横线加名字。同名的电源符号都连在一起。" },
      diode: { name: "二极管", note: "三角形指向电流能通过的方向，竖线一端是负极（阴极）。" },
      zener: { name: "稳压二极管", note: "竖线两端带折角。反向工作，电压稳定在标称值。" },
      schottky: { name: "肖特基二极管", note: "竖线两端弯成 S 形。压降低、速度快。" },
      led: { name: "发光二极管", note: "向外的两个箭头表示发光。" },
      photo: { name: "光电二极管", note: "向内的两个箭头表示接收光。" },
      npn: { name: "NPN 三极管", note: "箭头在发射极上，朝外。左边是基极，上面是集电极。" },
      pnp: { name: "PNP 三极管", note: "箭头朝里，指向基极。" },
      nmos: { name: "N 沟道 MOSFET", note: "左边是栅极，上漏极、下源极。箭头指向沟道。" },
      pmos: { name: "P 沟道 MOSFET", note: "箭头背离沟道。" },
      opamp: { name: "运算放大器", note: "三角形：左边两个输入（−、+），右边输出。" },
      chip: { name: "芯片", note: "其他芯片都画成方框，引脚旁写着名字。" },
      and: { name: "与门", note: "输入全为 1，输出才是 1。" },
      or: { name: "或门", note: "任一输入为 1，输出就是 1。" },
      not: { name: "非门", note: "输出和输入相反。小圆圈表示取反。" },
      nand: { name: "与非门", note: "与门后面加一个取反的小圆圈。" },
      nor: { name: "或非门", note: "或门后面加取反。" },
      xor: { name: "异或门", note: "两个输入不同，输出才是 1。" },
      switch: { name: "开关", note: "杠杆抬起是断开，放平是接通。" },
      lamp: { name: "灯", note: "圆圈里一个叉。" },
      voltmeter: { name: "电压表", note: "并联在被测元件两端。" },
      ammeter: { name: "电流表", note: "串联在被测支路里。" },
      motor: { name: "电机", note: "圆圈里一个 M。" },
      antenna: { name: "天线", note: "射频信号从这里进出。" },
      junction: { name: "连接点", note: "交叉处有实心圆点，表示导线相连。" },
      crossing: { name: "交叉不相连", note: "没有圆点的交叉，两条线只是路过，互不相通。" },
      port: { name: "端口 / 测试点", note: "空心圆圈加名字：信号从这里进出，或留给探头测量。" },
      buttonNo: { name: "常开按钮", note: "按下才接通，松开弹回。常用来启动。" },
      buttonNc: { name: "常闭按钮", note: "多一道短横，斜线平时搭在上面。按下才断开，常用来停止。" },
      coil: { name: "线圈", note: "接触器标 KM，中间继电器标 KA。得电后，同代号的触点一起动作。" },
      mainContact: { name: "接触器主触点", note: "带一个小半圆。接通电机这类负载，实际多为三组并排。" },
      auxNo: { name: "常开触点", note: "代号和线圈相同。线圈得电时闭合。" },
      auxNc: { name: "常闭触点", note: "代号和线圈相同。线圈得电时断开。" },
      limit: { name: "行程开关", note: "斜线上带一个小三角。运动部件压到它才动作。" },
      knife: { name: "刀开关", note: "短横是手柄。手动切断电源，检修时隔离。" },
    },
  },
  en: {
    title: "Symbols",
    info: "The common symbols on a schematic: what each looks like, which letter its reference designator uses, and how to read it.",
    related: (label: string) => `Related: ${label}`,
    groups: {
      passives: "Resistors, capacitors, inductors",
      power: "Power and ground",
      diodes: "Diodes",
      transistors: "Transistors",
      logic: "ICs and logic gates",
      other: "Switches, indicators and connections",
      control: "Motor control",
    },
    items: {
      resistor: { name: "Resistor", note: "Limits current, divides voltage, pulls a line up. The zigzag is the US style." },
      resistorIec: { name: "Resistor (IEC)", note: "IEC, and China's GB standard, draw it as a rectangle. It means exactly the same." },
      variable: { name: "Variable resistor", note: "The diagonal arrow means the resistance can be adjusted." },
      pot: { name: "Potentiometer", note: "Three pins: the two ends span the whole resistor, and the arrow in the middle is the sliding contact." },
      capacitor: { name: "Capacitor", note: "Two parallel plates. No polarity." },
      electrolytic: { name: "Electrolytic capacitor", note: "Polarized: the “+” side goes to the higher voltage. Fitted backward, it is damaged." },
      inductor: { name: "Inductor", note: "A row of coil turns." },
      cored: { name: "Cored inductor", note: "The two lines mean an iron or ferrite core." },
      crystal: { name: "Crystal", note: "A quartz crystal between two plates. It sets a precise clock frequency." },
      fuse: { name: "Fuse", note: "Melts open when the current is too high, protecting the circuit after it." },
      battery: { name: "Battery", note: "The long line is positive, the short thick line negative." },
      dc: { name: "DC voltage source", note: "An ideal voltage source, with + and − marked." },
      ac: { name: "AC source", note: "A sine wave in a circle." },
      current: { name: "Current source", note: "The arrow shows the direction of the current." },
      ground: { name: "Ground", note: "The 0 V reference. Every place this symbol is drawn is connected together." },
      rail: { name: "Power rail", note: "A short bar with a name. Power symbols with the same name are all connected." },
      diode: { name: "Diode", note: "The triangle points the way current can flow. The end with the bar is negative (the cathode)." },
      zener: { name: "Zener diode", note: "The bar has bent ends. It works in reverse and holds the voltage at its rated value." },
      schottky: { name: "Schottky diode", note: "The bar's ends curl into an S. Low drop, fast switching." },
      led: { name: "LED", note: "Two arrows pointing out mean it gives off light." },
      photo: { name: "Photodiode", note: "Two arrows pointing in mean it takes in light." },
      npn: { name: "NPN transistor", note: "The arrow is on the emitter, pointing out. The base is on the left, the collector at the top." },
      pnp: { name: "PNP transistor", note: "The arrow points in, toward the base." },
      nmos: { name: "N-channel MOSFET", note: "The gate is on the left, the drain at the top, the source at the bottom. The arrow points to the channel." },
      pmos: { name: "P-channel MOSFET", note: "The arrow points away from the channel." },
      opamp: { name: "Op-amp", note: "A triangle: two inputs on the left (−, +), the output on the right." },
      chip: { name: "Chip", note: "Other chips are drawn as a box, with each pin's name beside it." },
      and: { name: "AND gate", note: "The output is 1 only when every input is 1." },
      or: { name: "OR gate", note: "The output is 1 when any input is 1." },
      not: { name: "NOT gate", note: "The output is the opposite of the input. The small circle means “inverted”." },
      nand: { name: "NAND gate", note: "An AND gate followed by the small inverting circle." },
      nor: { name: "NOR gate", note: "An OR gate followed by the inverting circle." },
      xor: { name: "XOR gate", note: "The output is 1 only when the two inputs differ." },
      switch: { name: "Switch", note: "Lever raised: open. Lever flat: closed." },
      lamp: { name: "Lamp", note: "A cross in a circle." },
      voltmeter: { name: "Voltmeter", note: "Connected in parallel, across the part being measured." },
      ammeter: { name: "Ammeter", note: "Connected in series, in the branch being measured." },
      motor: { name: "Motor", note: "An M in a circle." },
      antenna: { name: "Antenna", note: "Where RF signals go in and out." },
      junction: { name: "Junction", note: "A solid dot where wires cross means they are connected." },
      crossing: { name: "Crossing, no joint", note: "Without a dot, the two wires just pass each other and aren't connected." },
      port: { name: "Port / test point", note: "An open circle with a name: a signal goes in or out here, or a probe can measure it." },
      buttonNo: { name: "Pushbutton, NO", note: "Closes while pressed and springs back open. Often used for Start." },
      buttonNc: { name: "Pushbutton, NC", note: "The slanted line rests on an extra short bar. Opens while pressed. Often used for Stop." },
      coil: { name: "Coil", note: "KM for a contactor, KA for a control relay. With power on, every contact with the same letters moves." },
      mainContact: { name: "Contactor main contact", note: "Has a small half circle. Switches a load such as a motor, usually three side by side." },
      auxNo: { name: "Contact, NO", note: "Shares its letters with a coil. Closes when the coil has power." },
      auxNc: { name: "Contact, NC", note: "Shares its letters with a coil. Opens when the coil has power." },
      limit: { name: "Limit switch", note: "A small triangle on the slanted line. Moves when a machine part pushes it." },
      knife: { name: "Knife switch", note: "The short bar is the handle. Cuts the supply by hand and isolates it for repairs." },
    },
  },
}

type GroupId = keyof typeof COPY.zh.groups
type ItemId = keyof typeof COPY.zh.items

interface SymbolItem {
  id: ItemId
  /** Reference designator prefix on real schematics (the Chinese GB habit where it differs; DESIGNATOR_EN has the US one). */
  designator?: string
  draw: React.ReactNode
}

/** Where English-language schematics use a different letter: RP and HL are the Chinese GB standard's. Motor control shows the North American ladder letters second. */
const DESIGNATOR_EN: Partial<Record<ItemId, string>> = { pot: "RV", lamp: "DS", buttonNo: "SB / PB", buttonNc: "SB / PB", mainContact: "KM / M", limit: "SQ / LS", knife: "QS / DISC" }

// Each picture is 150 × 90 with the part centred at (75, 48).
const X = 75
const Y = 48

/** A group's lesson: a whole chapter or one lesson, named as the curriculum names it. */
type Related = { chapter: string } | { lesson: string }

const GROUPS: { id: GroupId; related?: Related; items: SymbolItem[] }[] = [
  {
    id: "passives",
    related: { chapter: "components" },
    items: [
      { id: "resistor", designator: "R", draw: <Resistor x={X} y={Y} /> },
      { id: "resistorIec", designator: "R", draw: <Resistor x={X} y={Y} variant="iec" /> },
      { id: "variable", designator: "RV", draw: <Resistor x={X} y={Y} variable /> },
      { id: "pot", designator: "RP", draw: <Potentiometer x={X} y={Y + 6} /> },
      { id: "capacitor", designator: "C", draw: <Capacitor x={X} y={Y} /> },
      { id: "electrolytic", designator: "C", draw: <Capacitor x={X} y={Y} polarized /> },
      { id: "inductor", designator: "L", draw: <Inductor x={X} y={Y} /> },
      { id: "cored", designator: "L", draw: <Inductor x={X} y={Y} core /> },
      { id: "crystal", designator: "Y", draw: <Crystal x={X} y={Y} /> },
      { id: "fuse", designator: "F", draw: <Fuse x={X} y={Y} /> },
    ],
  },
  {
    id: "power",
    related: { lesson: "schematics/reading-schematics" },
    items: [
      { id: "battery", designator: "BT", draw: <Battery x={X} y={Y} /> },
      { id: "dc", designator: "V", draw: <Source x={X} y={Y} /> },
      { id: "ac", designator: "V", draw: <Source x={X} y={Y} kind="ac" /> },
      { id: "current", designator: "I", draw: <Source x={X} y={Y} kind="current" /> },
      {
        id: "ground",
        designator: "GND",
        draw: (
          <>
            <Wire points={[[X, Y - 22], [X, Y - 6]]} />
            <Ground x={X} y={Y - 6} />
          </>
        ),
      },
      {
        id: "rail",
        designator: "VCC",
        draw: (
          <>
            <Rail x={X} y={Y + 6} label="3V3" />
            <Wire points={[[X, Y + 6], [X, Y + 24]]} />
          </>
        ),
      },
    ],
  },
  {
    id: "diodes",
    related: { lesson: "semiconductors/diodes" },
    items: [
      { id: "diode", designator: "D", draw: <Diode x={X} y={Y} /> },
      { id: "zener", designator: "D / ZD", draw: <Diode x={X} y={Y} variant="zener" /> },
      { id: "schottky", designator: "D", draw: <Diode x={X} y={Y} variant="schottky" /> },
      { id: "led", designator: "D / LED", draw: <Led x={X} y={Y + 4} brightness={0.9} /> },
      { id: "photo", designator: "D", draw: <Diode x={X} y={Y + 4} variant="photo" /> },
    ],
  },
  {
    id: "transistors",
    related: { lesson: "semiconductors/bjt" },
    items: [
      { id: "npn", designator: "Q", draw: <Bjt x={X - 6} y={Y - 3} /> },
      { id: "pnp", designator: "Q", draw: <Bjt x={X - 6} y={Y - 3} type="pnp" /> },
      { id: "nmos", designator: "Q", draw: <Mosfet x={X - 6} y={Y - 3} /> },
      { id: "pmos", designator: "Q", draw: <Mosfet x={X - 6} y={Y - 3} type="p" /> },
    ],
  },
  {
    id: "logic",
    related: { lesson: "digital/logic-gates" },
    items: [
      { id: "opamp", designator: "U", draw: <OpAmp x={X - 2} y={Y - 3} /> },
      { id: "chip", designator: "U", draw: <Chip x={X} y={Y - 3} w={100} h={50} label="U1" left={["VCC", "IN"]} right={["OUT", "GND"]} /> },
      { id: "and", designator: "AND", draw: <Gate x={X} y={Y - 4} type="and" /> },
      { id: "or", designator: "OR", draw: <Gate x={X} y={Y - 4} type="or" /> },
      { id: "not", designator: "NOT", draw: <Gate x={X} y={Y - 4} type="not" /> },
      { id: "nand", designator: "NAND", draw: <Gate x={X} y={Y - 4} type="nand" /> },
      { id: "nor", designator: "NOR", draw: <Gate x={X} y={Y - 4} type="nor" /> },
      { id: "xor", designator: "XOR", draw: <Gate x={X} y={Y - 4} type="xor" /> },
    ],
  },
  {
    id: "other",
    related: { lesson: "schematics/symbols" },
    items: [
      { id: "switch", designator: "SW", draw: <Switch x={X} y={Y + 4} /> },
      { id: "lamp", designator: "HL", draw: <Lamp x={X} y={Y} brightness={0.7} /> },
      { id: "voltmeter", designator: "V", draw: <Meter x={X} y={Y} letter="V" /> },
      { id: "ammeter", designator: "A", draw: <Meter x={X} y={Y} letter="A" /> },
      { id: "motor", designator: "M", draw: <Meter x={X} y={Y} letter="M" /> },
      { id: "antenna", designator: "ANT", draw: <Antenna x={X} y={Y + 22} /> },
      {
        id: "junction",
        draw: (
          <>
            <Wire points={[[X - 34, Y], [X + 34, Y]]} />
            <Wire points={[[X, Y - 26], [X, Y + 26]]} />
            <Junction x={X} y={Y} />
          </>
        ),
      },
      {
        id: "crossing",
        draw: (
          <>
            <Wire points={[[X - 34, Y], [X + 34, Y]]} />
            <Wire points={[[X, Y - 26], [X, Y + 26]]} />
          </>
        ),
      },
      {
        id: "port",
        designator: "TP",
        draw: (
          <>
            <Wire points={[[X - 34, Y], [X - 4, Y]]} />
            <Port x={X} y={Y} label="OUT" />
          </>
        ),
      },
    ],
  },
  {
    id: "control",
    related: { lesson: "components/contactor" },
    items: [
      { id: "buttonNo", designator: "SB", draw: <Contact x={X} y={Y + 8} by="button" /> },
      { id: "buttonNc", designator: "SB", draw: <Contact x={X} y={Y + 8} type="nc" by="button" /> },
      { id: "coil", designator: "KM / KA", draw: <Coil x={X} y={Y} /> },
      { id: "mainContact", designator: "KM", draw: <Contact x={X} y={Y + 4} by="main" /> },
      { id: "auxNo", designator: "KM / KA", draw: <Contact x={X} y={Y + 4} /> },
      { id: "auxNc", designator: "KM / KA", draw: <Contact x={X} y={Y} type="nc" /> },
      { id: "limit", designator: "SQ", draw: <Contact x={X} y={Y + 4} by="limit" /> },
      { id: "knife", designator: "QS", draw: <Contact x={X} y={Y + 8} by="knife" /> },
    ],
  },
]

/** The related lesson's path and name in a language, from the curriculum. */
function relatedLink(related: Related, locale: Locale): { to: string; label: string } | undefined {
  if ("chapter" in related) {
    const chapter = CHAPTERS.find((c) => c.id === related.chapter)
    return chapter && { to: chapterPath(chapter.id), label: chapterText(chapter, locale).title }
  }
  const ref = LESSONS.find((l) => l.key === related.lesson)
  return ref && { to: lessonPath(ref.key), label: lessonText(ref.key, ref.lesson, locale).title }
}

/** The symbols drawn by the same kit the lessons use, so what you learn here is what you see there. */
export function SymbolsPage() {
  const t = useCopy(COPY)
  const locale = useLocale()
  const to = useLocalePath()
  return (
    <Page width="wide">
      <PageHeader title={t.title} info={t.info} />
      {GROUPS.map((group) => {
        const link = group.related && relatedLink(group.related, locale)
        return (
          <Section
            key={group.id}
            title={t.groups[group.id]}
            actions={
              link && (
                <Link to={to(link.to)} className="text-small text-muted-foreground underline decoration-input underline-offset-4 hover:text-foreground">
                  {t.related(link.label)}
                </Link>
              )
            }
          >
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
              {group.items.map((item) => {
                const { name, note } = t.items[item.id]
                const designator = (locale === "en" && DESIGNATOR_EN[item.id]) || item.designator
                return (
                  <li key={item.id} className="overflow-hidden rounded-lg border">
                    <div className="bg-sunken px-2 py-1">
                      <Schematic width={150} height={90} minScale={0.6} label={name}>
                        {item.draw}
                      </Schematic>
                    </div>
                    <div className="border-t px-3 py-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-body font-medium">{name}</span>
                        {designator && <span className="tabular shrink-0 text-caption text-faint-foreground">{designator}</span>}
                      </div>
                      <p className="mt-0.5 text-small text-muted-foreground">{note}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </Section>
        )
      })}
    </Page>
  )
}
