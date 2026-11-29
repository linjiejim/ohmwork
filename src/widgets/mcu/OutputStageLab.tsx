import * as React from "react"
import { useCopy } from "@/i18n/react"
import {
  ControlField,
  Ground,
  Junction,
  Lab,
  LabControls,
  LabNote,
  LabReadouts,
  LabStage,
  Label,
  Mosfet,
  Port,
  Rail,
  Readout,
  Resistor,
  Schematic,
  Segmented,
  SwitchField,
  Wire,
  formatSI,
  trace,
} from "@/lab"

const COPY = {
  zh: {
    floating: "悬空",
    unused: "不用",
    on: "导通",
    off: "关断",
    pp1: (pullup: boolean) => `推挽输出 1：上管导通，把引脚接到 3.3 V，可以向外供电流（拉电流）。${pullup ? "外接的上拉这时不起作用。" : ""}`,
    pp0: (pullup: boolean, i: string) => `推挽输出 0：下管导通，把引脚接到地，可以吸收流进来的电流（灌电流）。${pullup ? `上拉电阻上白白流着 ${i}。` : ""}`,
    od0: (pullup: boolean, i: string) => `开漏输出 0：下管导通，引脚被拉到地。${pullup ? `上拉电阻上流过 ${i}。` : ""}`,
    od1: "开漏输出 1：下管关断，芯片「放手」，由外面的上拉电阻把引脚拉到 3.3 V。",
    od1Float: "开漏输出 1，却没有上拉：没有管子导通，引脚处于高阻，电平没人决定。开漏输出必须配上拉电阻。",
    title: "推挽输出和开漏输出",
    hint: "切换输出类型，让程序写 1 或 0，看哪只管子导通、引脚是什么电平。",
    circuit: "输出引脚内部的上管和下管，以及外接的上拉电阻",
    inside: "芯片内部",
    control: "控制",
    upper: "上管",
    lower: "下管",
    upperPart: "上管",
    lowerPart: "下管",
    extPullup: "外接上拉",
    pin: "引脚",
    kind: "输出类型",
    pp: "推挽",
    od: "开漏",
    write: "程序往引脚写",
    pullup: "外接上拉电阻",
    high: "3.3 V（高）",
    low: "0 V（低）",
    highZ: "高阻（悬空）",
  },
  en: {
    floating: "Floating",
    unused: "Unused",
    on: "On",
    off: "Off",
    pp1: (pullup: boolean) => `Push-pull writing 1: the upper transistor is on and connects the pin to 3.3 V, so it can supply current (source).${pullup ? " The external pull-up does nothing here." : ""}`,
    pp0: (pullup: boolean, i: string) => `Push-pull writing 0: the lower transistor is on and connects the pin to ground, so it can take current flowing in (sink).${pullup ? ` ${i} flows through the pull-up for nothing.` : ""}`,
    od0: (pullup: boolean, i: string) => `Open drain writing 0: the lower transistor is on and pulls the pin to ground.${pullup ? ` ${i} flows through the pull-up.` : ""}`,
    od1: "Open drain writing 1: the lower transistor is off and the chip “lets go”. The external pull-up resistor pulls the pin to 3.3 V.",
    od1Float: "Open drain writing 1, but no pull-up: no transistor is on, the pin is high-impedance, and nothing sets its level. An open-drain output always needs a pull-up resistor.",
    title: "Push-pull and open-drain outputs",
    hint: "Switch the output type and have the program write 1 or 0. See which transistor turns on and what level the pin is at.",
    circuit: "The upper and lower transistors inside an output pin, and an external pull-up resistor",
    inside: "On-chip",
    control: "Logic",
    upper: "Upper",
    lower: "Lower",
    upperPart: "Upper transistor",
    lowerPart: "Lower transistor",
    extPullup: "Pull-up",
    pin: "Pin",
    kind: "Output type",
    pp: "Push-pull",
    od: "Open drain",
    write: "Program writes",
    pullup: "External pull-up resistor",
    high: "3.3 V (high)",
    low: "0 V (low)",
    highZ: "High-Z (floating)",
  },
}

const VDD = 3.3
const R_PULL = 4700

/**
 * The two transistors behind an output pin. Push-pull drives both ways;
 * open-drain can only pull low, so a "1" needs an external pull-up — without
 * one the pin is left floating.
 */
export function OutputStageLab() {
  const t = useCopy(COPY)
  const [kind, setKind] = React.useState<"pp" | "od">("pp")
  const [out, setOut] = React.useState<"1" | "0">("1")
  const [pullup, setPullup] = React.useState(false)

  const pOn = kind === "pp" && out === "1"
  const nOn = out === "0"
  const pin: "high" | "low" | "float" = nOn ? "low" : pOn || pullup ? "high" : "float"
  // the only current in this picture: pull-up → pin → lower transistor → ground
  const i = nOn && pullup ? VDD / R_PULL : 0
  const pinText = pin === "high" ? "3.3 V" : pin === "low" ? "0 V" : t.floating
  const upper = kind === "od" ? t.unused : pOn ? t.on : t.off
  const lower = nOn ? t.on : t.off

  let tone: "neutral" | "good" | "warn" = "neutral"
  let note: string
  if (kind === "pp") {
    note =
      out === "1"
        ? t.pp1(pullup)
        : t.pp0(pullup, formatSI(i, "A"))
  } else if (out === "0") {
    note = t.od0(pullup, formatSI(i, "A"))
  } else if (pullup) {
    tone = "good"
    note = t.od1
  } else {
    tone = "warn"
    note = t.od1Float
  }

  /*
   * Layout (300 × 200). Chip boundary: dashed box x 16–150, y 6–194.
   *   control box x 24–44, y 66–146 → gates at (56, 76) and (56, 136)
   *   P-MOSFET (86, 76) flipped: source (100, 46) on the rail, drain (100, 106)
   *   N-MOSFET (86, 136): drain (100, 106), source (100, 166) on ground
   *   output node (100, 106) → pad (150, 106) → (200, 106) → port (250, 106)
   *   external pull-up (200, 76) vertical: A (200, 46) on its rail, B (200, 106)
   */
  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setKind("pp")
        setOut("1")
        setPullup(false)
      }}
    >
      <LabStage>
        <Schematic width={300} height={200} label={t.circuit}>
          <rect x={16} y={6} width={134} height={188} rx={6} stroke="var(--input)" strokeDasharray="4 4" />
          <Label x={24} y={21} anchor="start" muted>
            {t.inside}
          </Label>
          <rect x={24} y={66} width={20} height={80} rx={3} />
          <Label x={34} y={162} muted>
            {t.control}
          </Label>
          <Wire points={[[44, 76], [56, 76]]} />
          <Wire points={[[44, 136], [56, 136]]} />
          <Rail x={100} y={46} label="3.3 V" />
          <Mosfet type="p" flip x={86} y={76} dim={!pOn} />
          <Mosfet type="n" x={86} y={136} dim={!nOn} />
          {/* names beside the transistors (kept out of the parts so they do not fade with them) */}
          <Label x={114} y={73} anchor="start">
            {t.upper}
          </Label>
          <Label x={114} y={88} anchor="start" muted>
            {upper}
          </Label>
          <Label x={114} y={133} anchor="start">
            {t.lower}
          </Label>
          <Label x={114} y={148} anchor="start" muted>
            {lower}
          </Label>
          <Ground x={100} y={166} />
          <Wire points={[[100, 106], [250, 106]]} />
          <Junction x={100} y={106} />
          <rect x={146} y={102} width={8} height={8} fill="var(--background)" />
          {pullup && (
            <>
              <Rail x={200} y={46} label="3.3 V" />
              <Resistor x={200} y={76} rot={90} label={t.extPullup} value={formatSI(R_PULL, "Ω")} />
              <Junction x={200} y={106} />
              <Wire points={[[200, 46], [200, 106], [100, 106], [100, 166]]} current={i} scale={0.0007} color="none" />
            </>
          )}
          <Port x={250} y={106} label={t.pin} />
          <Label x={200} y={130} color={pin === "float" ? undefined : trace.voltage} muted={pin === "float"}>
            {pinText}
          </Label>
        </Schematic>
      </LabStage>
      <LabControls columns={3}>
        <ControlField label={t.kind}>
          <Segmented
            aria-label={t.kind}
            value={kind}
            onValueChange={setKind}
            options={[
              { value: "pp", label: t.pp },
              { value: "od", label: t.od },
            ]}
          />
        </ControlField>
        <ControlField label={t.write}>
          <Segmented
            aria-label={t.write}
            value={out}
            onValueChange={setOut}
            options={[
              { value: "1", label: "1" },
              { value: "0", label: "0" },
            ]}
          />
        </ControlField>
        <SwitchField label={t.pullup} checked={pullup} onChange={setPullup} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.upperPart} value={upper} />
        <Readout label={t.lowerPart} value={lower} />
        <Readout label={t.pin} value={pin === "high" ? t.high : pin === "low" ? t.low : t.highZ} color={trace.voltage} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
