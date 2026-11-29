import * as React from "react"
import { ChevronRight } from "lucide-react"
import { useCopy } from "@/i18n/react"
import { Bjt, Button, ControlField, Junction, Lab, LabControls, LabNote, LabReadouts, LabStage, Port, Readout, Resistor, Schematic, SwitchField, Timing, Wire, trace, type Level } from "@/lab"

/*
 * Flip DTR and RTS (pin levels) and watch Q1, Q2, EN and IO0; or step through what esptool does.
 * Canvas 380 × 250, drawn to fit a phone (minScale 0.82).
 *   DTR port (44, 70) → junction (66, 70) → R21 90…150 → Q1 base (180, 70); Q1 at (210, 70):
 *     collector (224, 40) → (224, 24) → EN port (300, 24); emitter (224, 100) → (224, 115) → (84, 115) → RTS (84, 190)
 *   RTS port (44, 190) → junction (84, 190) → R22 90…150 → Q2 base (180, 190); Q2 flipped at (210, 190):
 *     collector (224, 220) → (224, 236) → IO0 port (300, 236); emitter (224, 160) → (224, 145) → (66, 145) → DTR (66, 70),
 *     hopping over x 84 at y 145
 *   Q labels right of the bodies (x 240); R labels above R21, below R22
 * Below it, the esptool sequence as a timing diagram (13 slots, not to scale).
 */

/** The pull-up current a transistor sinks when it pulls EN or IO0 down: 3.3 V over about 10 kΩ. */
const I_PULL = 3.3 / 10e3

type ChipState = "run" | "reset" | "rising" | "download"

/** esptool's classic reset, as (DTR, RTS) pin levels: idle, reset, both low, IO0 low, release. */
const SEQ: [boolean, boolean][] = [
  [true, true],
  [true, false],
  [false, false],
  [false, true],
  [true, true],
]
/** Where the timing diagram's cursor sits after each step of SEQ. */
const CURSOR = [2, 5, 6, 10, 13]

const slots = (s: string): Level[] => s.split("").map((c) => (c === "1" ? 1 : 0))
const SIGNALS = {
  dtr: slots("1111100000111"),
  rts: slots("1100001111111"),
  // EN as the chip sees it: below the threshold it is still 0; it crosses during the IO0-low phase (slot 7)
  en: slots("1100000111111"),
  io0: slots("1111110000111"),
}

const COPY = {
  zh: {
    title: "DTR、RTS 怎么变成 EN 和 IO0",
    hint: "两个开关拨的是引脚电平（软件里的「有效」是 0 V）。自己拨一拨，再按「照 esptool 走一遍」看下载工具的顺序。",
    label: (q1: string, q2: string) => `自动下载电路：DTR、RTS 两根线经两只交叉连接的三极管控制 EN 和 IO0。现在 Q1 ${q1}，Q2 ${q2}`,
    timing: "esptool 进下载模式时 DTR、RTS、EN、IO0 的时序",
    dtr: "DTR 是高电平",
    rts: "RTS 是高电平",
    seqField: "下载工具",
    run: "照 esptool 走一遍",
    next: (n: number) => `下一步（${n} / 4）`,
    again: "再走一遍",
    on: "导通",
    off: "截止",
    high: "高",
    low: "低",
    en: (high: boolean) => `EN ${high ? "3.3 V" : "0 V"}`,
    io0: (high: boolean) => `IO0 ${high ? "3.3 V" : "0 V"}`,
    chip: "芯片",
    state: { run: "跑程序", reset: "复位中", rising: "EN 正在升", download: "下载模式" },
    spans: { run: "运行", reset: "复位", io0: "IO0 低", dl: "下载模式" },
    latch: "读 IO0",
    seq: [
      "",
      "第 1 步：DTR 高、RTS 低。Q1 导通，EN 被拉到 0 V，芯片复位。esptool 在这里停 0.1 s。",
      "第 2 步：DTR 也落下，两根都低，两只三极管都截止。EN 放开了，正沿 RC 曲线往上爬，还没过门槛，芯片还在复位。",
      "第 3 步：RTS 升高，Q2 导通，IO0 被拉低。这时 EN 才升过门槛：芯片离开复位，读到 IO0 是低，进入下载模式。",
      "第 4 步：0.05 s 后两根都回到高，IO0 放开。芯片已经在下载模式里等着，IO0 再变高也不影响，esptool 开始发程序。",
    ],
    notes: {
      idle: "DTR、RTS 都高：两只三极管都截止，EN、IO0 都被上拉成高，芯片照常跑程序。",
      idleDl: "DTR、RTS 都高，两只三极管都截止。芯片停在下载模式里，等着收程序。",
      reset: "DTR 高、RTS 低：Q1 导通，EN 被拉到 0 V，芯片复位。",
      both: "两根都低：两只三极管的基极和发射极一样低，都截止，EN、IO0 都不动。很多串口软件打开串口时就是这样把两根一起拉低的。",
      io0Late: "DTR 低、RTS 高：Q2 导通，IO0 被拉低。可 EN 一直是高，芯片早就在跑了：IO0 只在离开复位的那一刻被读，现在拉低没有用。",
      io0Dl: "DTR 低、RTS 高：Q2 导通，IO0 低。芯片在下载模式里。",
      booted: "EN 放开，芯片离开复位，读到 IO0 是高，照常启动。手拨太慢了：IO0 得在 EN 升过门槛之前就落下，要靠软件连着拨，再加上 EN 上的电容拖慢 EN。",
    },
  },
  en: {
    title: "How DTR and RTS become EN and IO0",
    hint: "The two switches set pin levels (“active” in software is 0 V). Flip them yourself, then press “Run it like esptool” to see the upload tool's sequence.",
    label: (q1: string, q2: string) => `Auto-program circuit: DTR and RTS control EN and IO0 through two cross-coupled transistors. Q1 is now ${q1.toLowerCase()}, Q2 is ${q2.toLowerCase()}`,
    timing: "Timing of DTR, RTS, EN and IO0 as esptool enters download mode",
    dtr: "DTR is high",
    rts: "RTS is high",
    seqField: "Upload tool",
    run: "Run it like esptool",
    next: (n: number) => `Next (${n} of 4)`,
    again: "Run it again",
    on: "On",
    off: "Off",
    high: "High",
    low: "Low",
    en: (high: boolean) => `EN ${high ? "3.3 V" : "0 V"}`,
    io0: (high: boolean) => `IO0 ${high ? "3.3 V" : "0 V"}`,
    chip: "Chip",
    state: { run: "Running", reset: "In reset", rising: "EN rising", download: "Download mode" },
    spans: { run: "Run", reset: "Reset", io0: "IO0 low", dl: "Download" },
    latch: "Reads IO0",
    seq: [
      "",
      "Step 1: DTR high, RTS low. Q1 conducts, EN is pulled to 0 V, and the chip resets. esptool waits here for 0.1 s.",
      "Step 2: DTR falls too, so both are low and both transistors are off. EN has been let go and is climbing along the RC curve, but it hasn't reached the threshold yet, so the chip is still in reset.",
      "Step 3: RTS rises, Q2 conducts, and IO0 is pulled low. Only now does EN pass the threshold: the chip leaves reset, reads IO0 low, and enters download mode.",
      "Step 4: 0.05 s later both lines go back high and IO0 is let go. The chip is already waiting in download mode, so IO0 going high again changes nothing, and esptool starts sending the program.",
    ],
    notes: {
      idle: "DTR and RTS both high: both transistors are off, EN and IO0 are both pulled high, and the chip runs its program as usual.",
      idleDl: "DTR and RTS both high, both transistors off. The chip stays in download mode, waiting to receive a program.",
      reset: "DTR high, RTS low: Q1 conducts, EN is pulled to 0 V, and the chip resets.",
      both: "Both low: each transistor's base and emitter are equally low, so both are off, and EN and IO0 stay put. This is how many serial programs pull both lines low when they open the port.",
      io0Late: "DTR low, RTS high: Q2 conducts and IO0 is pulled low. But EN has been high all along, and the chip has long been running: IO0 is read only the moment the chip leaves reset, so pulling it low now does nothing.",
      io0Dl: "DTR low, RTS high: Q2 conducts, and IO0 is low. The chip is in download mode.",
      booted: "EN is let go, and the chip leaves reset, reads IO0 high, and boots as usual. Flipping by hand is too slow: IO0 has to fall before EN passes the threshold, which takes software flipping both lines back to back, plus the capacitor on EN to slow EN down.",
    },
  },
}

interface State {
  dtr: boolean
  rts: boolean
  chip: ChipState
  /** Step of the esptool sequence, or null when the switches were flipped by hand. */
  step: number | null
  /** The chip just left reset by hand, reading IO0 high. */
  booted: boolean
}

const INITIAL: State = { dtr: true, rts: true, chip: "run", step: null, booted: false }

const q1On = (s: { dtr: boolean; rts: boolean }) => s.dtr && !s.rts
const q2On = (s: { dtr: boolean; rts: boolean }) => s.rts && !s.dtr

/** New pin levels, and what the chip does about them. `bySoftware`: esptool switches fast, so EN is still rising. */
function apply(prev: State, dtr: boolean, rts: boolean, bySoftware: boolean): Omit<State, "step"> {
  const en = !q1On({ dtr, rts })
  const io0 = !q2On({ dtr, rts })
  if (!en) return { dtr, rts, chip: "reset", booted: false }
  if (prev.chip === "reset") {
    // EN let go: by hand the chip is out of reset long before the next flip; esptool is quicker than the RC
    if (bySoftware) return { dtr, rts, chip: "rising", booted: false }
    return { dtr, rts, chip: io0 ? "run" : "download", booted: io0 }
  }
  if (prev.chip === "rising") return { dtr, rts, chip: bySoftware ? (io0 ? "run" : "download") : "run", booted: false }
  return { dtr, rts, chip: prev.chip, booted: false }
}

export function Esp32AutoLab() {
  const t = useCopy(COPY)
  const [s, setS] = React.useState<State>(INITIAL)
  const flip = (dtr: boolean, rts: boolean) => setS((prev) => ({ ...apply(prev, dtr, rts, false), step: null }))
  const advance = () =>
    setS((prev) => {
      const step = prev.step == null || prev.step === SEQ.length - 1 ? 1 : prev.step + 1
      const [dtr, rts] = SEQ[step]
      return { ...apply(prev, dtr, rts, true), step }
    })

  const q1 = q1On(s)
  const q2 = q2On(s)
  const en = !q1
  const io0 = !q2
  const hi = (on: boolean) => (on ? trace.voltage : undefined)

  const note =
    s.step != null
      ? t.seq[s.step]
      : s.booted
        ? t.notes.booted
        : s.dtr && s.rts
          ? s.chip === "download"
            ? t.notes.idleDl
            : t.notes.idle
          : q1
            ? t.notes.reset
            : !s.dtr && !s.rts
              ? t.notes.both
              : s.chip === "download"
                ? t.notes.io0Dl
                : t.notes.io0Late
  const button = s.step == null ? t.run : s.step === SEQ.length - 1 ? t.again : t.next(s.step + 1)

  return (
    <Lab title={t.title} hint={t.hint} onReset={() => setS(INITIAL)}>
      <LabStage>
        <Schematic width={380} height={250} minScale={0.82} label={t.label(q1 ? t.on : t.off, q2 ? t.on : t.off)}>
          {/* DTR net: R21 to Q1's base, and on to Q2's emitter */}
          <Port x={44} y={70} label="DTR" side="left" color={hi(s.dtr)} />
          <Wire points={[[66, 70], [44, 70]]} color={hi(s.dtr)} current={q2 ? I_PULL : 0} scale={I_PULL} />
          <Wire points={[[66, 70], [90, 70]]} color={hi(s.dtr)} />
          <Junction x={66} y={70} color={hi(s.dtr)} />
          <Resistor x={120} y={70} label="R21" />
          <Wire points={[[150, 70], [180, 70]]} />
          <Wire points={[[224, 160], [224, 145], [90, 145]]} color={hi(s.dtr)} current={q2 ? I_PULL : 0} scale={I_PULL} />
          <path d="M90 145A6 6 0 0 0 78 145" stroke={hi(s.dtr)} />
          <Wire points={[[78, 145], [66, 145], [66, 70]]} color={hi(s.dtr)} current={q2 ? I_PULL : 0} scale={I_PULL} />

          {/* RTS net: R22 to Q2's base, and on to Q1's emitter */}
          <Port x={44} y={190} label="RTS" side="left" color={hi(s.rts)} />
          <Wire points={[[84, 190], [44, 190]]} color={hi(s.rts)} current={q1 ? I_PULL : 0} scale={I_PULL} />
          <Wire points={[[84, 190], [90, 190]]} color={hi(s.rts)} />
          <Junction x={84} y={190} color={hi(s.rts)} />
          <Resistor x={120} y={190} label="R22" labelSide="bottom" />
          <Wire points={[[150, 190], [180, 190]]} />
          <Wire points={[[224, 100], [224, 115], [84, 115], [84, 190]]} color={hi(s.rts)} current={q1 ? I_PULL : 0} scale={I_PULL} />

          {/* the two transistors */}
          <Bjt x={210} y={70} label="Q1" value={q1 ? t.on : t.off} color={q1 ? trace.good : undefined} />
          <Bjt x={210} y={190} flip label="Q2" value={q2 ? t.on : t.off} color={q2 ? trace.good : undefined} />

          {/* EN and IO0, pulled up off the drawing; a conducting transistor pulls them down */}
          <Wire points={[[300, 24], [224, 24], [224, 40]]} color={hi(en)} current={q1 ? I_PULL : 0} scale={I_PULL} />
          <Port x={300} y={24} label={t.en(en)} side="right" color={hi(en)} />
          <Wire points={[[300, 236], [224, 236], [224, 220]]} color={hi(io0)} current={q2 ? I_PULL : 0} scale={I_PULL} />
          <Port x={300} y={236} label={t.io0(io0)} side="right" color={hi(io0)} />
        </Schematic>
      </LabStage>
      <LabStage plain>
        <Timing
          ariaLabel={t.timing}
          signals={[
            { label: "DTR", values: SIGNALS.dtr, color: trace.second },
            { label: "RTS", values: SIGNALS.rts, color: trace.third },
            { label: "EN", values: SIGNALS.en },
            { label: "IO0", values: SIGNALS.io0, color: trace.fourth },
          ]}
          spans={[
            { from: 0, to: 2, label: t.spans.run },
            { from: 2, to: 5, label: t.spans.reset },
            { from: 6, to: 10, label: t.spans.io0 },
            { from: 10, to: 13, label: t.spans.dl, highlight: s.chip === "download" && s.step != null },
          ]}
          marks={[{ at: 7, label: t.latch, color: trace.good }]}
          cursor={s.step == null ? undefined : CURSOR[s.step]}
        />
      </LabStage>
      <LabControls>
        <SwitchField label={t.dtr} checked={s.dtr} onChange={(v) => flip(v, s.rts)} />
        <SwitchField label={t.rts} checked={s.rts} onChange={(v) => flip(s.dtr, v)} />
        <ControlField label={t.seqField} className="col-span-full">
          <Button size="sm" variant={s.step == null ? "primary" : "secondary"} onClick={advance}>
            {button}
            <ChevronRight aria-hidden />
          </Button>
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label="Q1" value={q1 ? t.on : t.off} />
        <Readout label="Q2" value={q2 ? t.on : t.off} />
        <Readout label="EN" value={en ? t.high : t.low} color={trace.voltage} />
        <Readout label="IO0" value={io0 ? t.high : t.low} color={trace.fourth} />
        <Readout label={t.chip} value={t.state[s.chip]} />
      </LabReadouts>
      <LabNote tone={s.chip === "download" ? "good" : "neutral"}>{note}</LabNote>
    </Lab>
  )
}
