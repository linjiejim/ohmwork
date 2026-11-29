import { BlockWalk, Concept, Layer } from "../kit"
import { Capacitor, Chip, Ground, Junction, Label, Port, Rail, Resistor, Wire, chipPins, type ChipSpec } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * Raspberry Pi Pico Rev3: how the RP2040 is fed. Canvas 560 × 390.
 *   RP2040 box 230…370 × 140…260 (pitch 60): ADC_AVDD (300, 126) top; VREG_VIN (216, 170) left;
 *     IOVDD (384, 170), USB_VDD (384, 230) right; VREG_VOUT (270, 274), DVDD (330, 274) bottom
 *   ADC supply: ADC_AVDD ↑ (300, 50) → R9 300…360 → junction 360 → R7 390…450 → (490, 50) 3V3 rail;
 *     ADC_VREF: (360, 50) ↓ port (360, 80), label right; C13: junction (300, 80) ← (200, 80), C13 200 × 80…140
 *     to ground, labels left. R9, R7 labels on top (y 20, 35)
 *   VREG_VIN ← (120, 170) 3V3 rail; junction 160, C14 160 × 170…230 to ground, labels left
 *   IOVDD → (490, 170) 3V3 rail, "×6" over the wire at (400, 162); USB_VDD → (420, 230) ↑ (420, 170);
 *     junction 450, C4–C8, C10 drawn as one at 450 × 170…230 to ground, labels right (470…545)
 *   1V1 loop under the chip: VREG_VOUT ↓ (270, 300) → (330, 300) ↑ DVDD; C12 270 × 300…360 labels left,
 *     C9 · C11 330 × 300…360 labels right, both to ground; "1V1" between them at (300, 336)
 */
const MCU: ChipSpec = { x: 300, y: 200, w: 140, h: 120, left: ["VREG_VIN", ""], right: ["IOVDD", "USB_VDD"], top: ["ADC_AVDD"], bottom: ["VREG_VOUT", "DVDD"], pitch: 60 }

const COPY = {
  zh: {
    title: "芯片供电：3.3 V 进去，1.1 V 出来再回去",
    hint: "RP2040 吃两种电压，板上只给一种。按「下一步」看另一种从哪来，再数一数去耦电容。",
    label:
      "RP2040 的供电：3V3 接 VREG_VIN，C14 2.2 µF；片内稳压器从 VREG_VOUT 输出 1.1 V，C12 2.2 µF，经板上的 1V1 网络回到 DVDD，C9、C11 100 nF；IOVDD 和 USB_VDD 接 3V3，每脚 100 nF；ADC_AVDD 经 R7 200 Ω 和 R9 1 Ω 接 3V3，C13 2.2 µF，中点引出为 ADC_VREF",
    sub: "内有 1.1 V 稳压器",
    vref: "ADC_VREF",
    six: "×6",
    steps: [
      {
        name: "全块",
        note: <>RP2040 要两种电：I/O 用 3.3 V（IOVDD），里面的数字核心只要 1.1 V（DVDD）。板上只给 3.3 V，1.1 V 由芯片自己做。</>,
      },
      {
        name: "片内稳压器",
        note: (
          <>
            3V3 从 VREG_VIN 进去，芯片里一个<Concept to="power/linear-regulators">线性稳压器</Concept>从 VREG_VOUT 输出 1.1 V，最多 100 mA。两边各一只 2.2 µF（C14、C12），数据手册要求至少 1 µF。这个电压可以在 0.80–1.30 V 之间设置。
          </>
        ),
      },
      {
        name: "1V1 绕一圈",
        note: (
          <>
            VREG_VOUT 出了芯片，在板上走一段（网络名 1V1），再从 DVDD 的两个脚（23、50 脚）回到芯片里。每个 DVDD 脚旁边一只 100 nF（C9、C11），这是<Concept to="schematics/common-blocks">去耦电容</Concept>，要贴着引脚放。
          </>
        ),
      },
      {
        name: "IOVDD：一脚一只",
        note: (
          <>
            6 个 IOVDD 脚和 USB_VDD 都接 3V3，每个脚旁边一只 100 nF（C4–C8，C10 由 48、49 两脚共用），图上画成一只。数一数整块：芯片周围一共 8 只 100 nF、3 只 2.2 µF。
          </>
        ),
      },
      {
        name: "ADC 的电源",
        note: (
          <>
            ADC_AVDD 不直接接 3V3：先过 R7 200 Ω，再过 R9 1 Ω，C13 2.2 µF 到地，是一个 <Concept to="ac-signals/rc-filters">RC 低通</Concept>，挡住数字电路的毛刺。R7 和 R9 之间引到排针 35 脚，叫 ADC_VREF。代价是 ADC 工作时要取约 150 µA，在 201 Ω 上掉约 30 mV，参考电压不是正好 3.3 V。要更准，可以在 ADC_VREF 上接一颗外部基准，比如 3.0 V 的 LM4040。
          </>
        ),
      },
    ],
  },
  en: {
    title: "Chip power: 3.3 V in, 1.1 V out, back in",
    hint: "The RP2040 runs on two voltages, but the board supplies only one. Click “Next” to see where the other comes from, then count the decoupling capacitors.",
    label:
      "RP2040 power: 3V3 goes to VREG_VIN, with C14 2.2 µF; the on-chip regulator puts out 1.1 V on VREG_VOUT, with C12 2.2 µF, which returns through the board's 1V1 net to DVDD, with C9 and C11 100 nF; IOVDD and USB_VDD connect to 3V3 with 100 nF per pin; ADC_AVDD connects to 3V3 through R7 200 Ω and R9 1 Ω, with C13 2.2 µF, and the point between them is brought out as ADC_VREF",
    sub: "1.1 V regulator inside",
    vref: "ADC_VREF",
    six: "×6",
    steps: [
      {
        name: "Whole block",
        note: <>The RP2040 needs two supplies: its I/O runs on 3.3 V (IOVDD), and the digital core inside needs only 1.1 V (DVDD). The board supplies only 3.3 V; the chip makes the 1.1 V itself.</>,
      },
      {
        name: "On-chip regulator",
        note: (
          <>
            3V3 goes in at VREG_VIN, and a <Concept to="power/linear-regulators">linear regulator</Concept> inside the chip puts out 1.1 V on VREG_VOUT, up to 100 mA. Each side has a 2.2 µF capacitor (C14, C12); the datasheet asks for at least 1 µF. The voltage can be set anywhere in 0.80–1.30 V.
          </>
        ),
      },
      {
        name: "1V1 takes a loop",
        note: (
          <>
            VREG_VOUT leaves the chip, runs a short way across the board (net name 1V1), and goes back into the chip at the two DVDD pins (pins 23 and 50). Each DVDD pin has a 100 nF capacitor next to it (C9, C11); these are <Concept to="schematics/common-blocks">decoupling capacitors</Concept>, and they have to sit right against the pins.
          </>
        ),
      },
      {
        name: "IOVDD: one per pin",
        note: (
          <>
            The six IOVDD pins and USB_VDD all connect to 3V3, each with a 100 nF next to it (C4–C8; C10 is shared by pins 48 and 49), drawn here as one. Count them for the whole chip: eight 100 nF and three 2.2 µF in all.
          </>
        ),
      },
      {
        name: "The ADC's supply",
        note: (
          <>
            ADC_AVDD doesn't connect straight to 3V3: it goes through R7, 200 Ω, then R9, 1 Ω, with C13, 2.2 µF, to ground. That's an <Concept to="ac-signals/rc-filters">RC low-pass filter</Concept> that keeps out glitches from the digital circuits. The point between R7 and R9 goes to pin 35 on the header as ADC_VREF. The price: the ADC draws about 150 µA while it works, which drops about 30 mV across the 201 Ω, so the reference isn't exactly 3.3 V. For better accuracy, connect an external reference to ADC_VREF, such as a 3.0 V LM4040.
          </>
        ),
      },
    ],
  },
}

const TAGS: string[][] = [[], ["vreg", "chip"], ["dvdd", "vreg"], ["io", "chip"], ["adc", "chip"]]

export function PicoCoreWalk() {
  const t = useCopy(COPY)
  const p = chipPins(MCU)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  return (
    <BlockWalk board="raspberry-pi-pico" id="core" title={t.title} hint={t.hint} width={560} height={390} label={t.label} steps={steps}>
      <Layer tags={["chip"]}>
        <Chip {...MCU} label="RP2040" sub={t.sub} />
      </Layer>

      {/* ---------- ADC_AVDD: 3V3 → R7 → ADC_VREF → R9 → ADC_AVDD, C13 ---------- */}
      <Layer tags={["adc"]}>
        <Wire points={[p.ADC_AVDD, [300, 50]]} />
        <Resistor x={330} y={50} label="R9" value="1 Ω" />
        <Junction x={360} y={50} />
        <Wire points={[[360, 50], [390, 50]]} />
        <Resistor x={420} y={50} label="R7" value="200 Ω" />
        <Wire points={[[450, 50], [490, 50]]} />
        <Rail x={490} y={50} label="3V3" />
        <Wire points={[[360, 50], [360, 80]]} />
        <Port x={360} y={80} label={t.vref} side="right" />
        <Junction x={300} y={80} />
        <Wire points={[[300, 80], [200, 80]]} />
        <Capacitor x={200} y={110} rot={90} label="C13" value="2.2 µF" labelSide="left" />
        <Ground x={200} y={140} />
      </Layer>

      {/* ---------- VREG_VIN from 3V3 ---------- */}
      <Layer tags={["vreg"]}>
        <Wire points={[p.VREG_VIN, [120, 170]]} />
        <Rail x={120} y={170} label="3V3" />
        <Junction x={160} y={170} />
        <Capacitor x={160} y={200} rot={90} label="C14" value="2.2 µF" labelSide="left" />
        <Ground x={160} y={230} />
      </Layer>

      {/* ---------- 1V1: VREG_VOUT out and back into DVDD ---------- */}
      <Layer tags={["vreg", "dvdd"]}>
        <Wire points={[p.VREG_VOUT, [270, 300], [330, 300], p.DVDD]} />
        <Junction x={270} y={300} />
        <Junction x={330} y={300} />
        <Label x={300} y={336} size={12} muted>
          1V1
        </Label>
      </Layer>
      <Layer tags={["vreg"]}>
        <Capacitor x={270} y={330} rot={90} label="C12" value="2.2 µF" labelSide="left" />
        <Ground x={270} y={360} />
      </Layer>
      <Layer tags={["dvdd"]}>
        <Capacitor x={330} y={330} rot={90} label="C9 · C11" value="100 nF" />
        <Ground x={330} y={360} />
      </Layer>

      {/* ---------- IOVDD × 6 and USB_VDD on 3V3 ---------- */}
      <Layer tags={["io"]}>
        <Wire points={[p.IOVDD, [490, 170]]} />
        <Label x={400} y={162} size={12} muted>
          {t.six}
        </Label>
        <Rail x={490} y={170} label="3V3" />
        <Wire points={[p.USB_VDD, [420, 230], [420, 170]]} />
        <Junction x={420} y={170} />
        <Junction x={450} y={170} />
        <Capacitor x={450} y={200} rot={90} label="C4–C8, C10" value="100 nF" />
        <Ground x={450} y={230} />
      </Layer>
    </BlockWalk>
  )
}
