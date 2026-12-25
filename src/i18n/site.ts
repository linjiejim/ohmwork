/*
 * Ohmwork's own words, per language: its pages in the sidebar and ⌘K (toolbox, symbols), the home page's pitch
 * and its opening experiment, and the circuit kit (schematic switches, the 2D / 3D view). The shell, the lesson /
 * chapter / glossary pages, the lab kit, the film player and the account speak jim-learn/kit's words (with
 * this course's changes in src/site/text.ts). Lesson text lives in MDX (<slug>.mdx / <slug>.en.mdx), course
 * titles in src/curriculum (curriculum.en.ts), a widget's words beside the widget (useCopy).
 *
 * `en` is typed from `zh`, so a key added to one and not the other fails the type check.
 */
const zh = {
  nav: {
    circuits: "电路台",
    circuitsKeywords: ["circuit", "schematic", "原理图", "画电路"],
    tools: "工具箱",
    symbols: "符号速查",
    toolsKeywords: ["tools", "calculator", "计算器"],
    symbolsKeywords: ["symbol", "原理图符号"],
  },
  search: { tools: "工具" },
  /** The title comes in pieces: a narrow screen breaks the line between them. */
  home: {
    title: ["这个小电阻，", "拿掉会怎样？"],
    lead: "灯亮得好好的。点一下，把电阻拿掉。",
    point: { title: "每个零件，都有它在那儿的理由", text: "从欧姆定律讲到单片机、射频和 PCB。先动手拨一拨，看它怎么变，再看公式。" },
  },
  opening: {
    current: "电流",
    hundreds: "几百 mA",
    pull: "拿掉电阻",
    again: "换颗灯，装回电阻",
    says: { lit: "5 V 电源，一颗红灯，中间隔着一个 300 Ω 的电阻。", flare: "没人拦着，电流一下冲上去了。", gone: "灯烧了，它只能扛 20 mA。那个电阻管的，就是放多少电流过去。" },
    picture: {
      lit: "电路图：5 V 电池、300 Ω 电阻和一颗红色 LED 连成一圈，LED 亮着，电流 10 mA",
      flare: "电路图：电阻拿掉了，LED 直接接在电池上，电流几百毫安",
      gone: "电路图：LED 烧坏了，电流是 0",
    },
  },
  kit: {
    switchOpen: "断开开关",
    switchClose: "闭合开关",
    view: "画法",
    flat: "平面",
    solid: "立体",
    solidLoading: "正在载入立体图",
    solidFailed: "这台设备画不出立体图，先看平面的。",
  },
}

export type SiteText = typeof zh

const en: SiteText = {
  nav: {
    circuits: "Circuits",
    circuitsKeywords: ["schematic", "draw a circuit"],
    tools: "Toolbox",
    symbols: "Symbols",
    toolsKeywords: ["tools", "calculator"],
    symbolsKeywords: ["symbol", "schematic symbols"],
  },
  search: { tools: "Tools" },
  home: {
    title: ["What if you take ", "this resistor out?"],
    lead: "The light is doing fine. Press once and remove the resistor.",
    point: { title: "Every part is there for a reason", text: "From Ohm's law to microcontrollers, radio and PCBs. Nudge it, watch what changes, then read the formula." },
  },
  opening: {
    current: "Current",
    hundreds: "hundreds of mA",
    pull: "Remove the resistor",
    again: "New LED, resistor back in",
    says: {
      lit: "A 5 V supply, a red LED, and a 300 Ω resistor between them.",
      flare: "Nothing holds it back, and the current shoots up.",
      gone: "The LED burned out: it can only take 20 mA. The resistor's job was to decide how much gets through.",
    },
    picture: {
      lit: "Schematic: a 5 V battery, a 300 Ω resistor and a red LED in a loop. The LED is lit, 10 mA flows",
      flare: "Schematic: the resistor is gone and the LED sits right across the battery, hundreds of milliamps flow",
      gone: "Schematic: the LED has burned out and no current flows",
    },
  },
  kit: {
    switchOpen: "Open the switch",
    switchClose: "Close the switch",
    view: "View",
    flat: "2D",
    solid: "3D",
    solidLoading: "Loading the 3D view",
    solidFailed: "This device can't draw the 3D view, so here is the flat one.",
  },
}

export const SITE_TEXT = { zh, en }
