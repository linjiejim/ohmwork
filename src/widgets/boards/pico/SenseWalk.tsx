import { BlockWalk, Concept, Layer } from "../kit"
import { Capacitor, Ground, Junction, Label, Mosfet, Port, Rail, Resistor, Wire } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * Raspberry Pi Pico Rev3: the board measuring its own supplies. Canvas 560 × 200.
 *   VBUS sense at x 70: port (70, 40) → R10 70 × 50…110 → node (70, 110) → R1 70 × 110…170 → ground;
 *     labels left; node → (160, 110) GPIO24 port, label right
 *   VSYS sense at x 290: port (290, 40) → R5 290 × 50…110 → mid (290, 110) → R6 290 × 110…170 → ground;
 *     labels left (229…274, clear of the GPIO24 label that ends near 215)
 *   mid → (380, 110); junction 330, C3 330 × 110…170 to ground, labels right; "VSYS/3" over the wire from x 338
 *   Q1 N-MOS at (410, 96), rot 90 + flip: drain (380, 110), source (440, 110), gate (410, 66) up to the 3V3 rail
 *     at (410, 56); body 380…440 × 66…110, but left of x 401 it is only the drain wire at y 110; its name sits
 *     right of the gate lead at x 450 (y 74, 89)
 *   source → (490, 110) GPIO29 port, label right; "ADC3" under the label
 */
const COPY = {
  zh: {
    title: "电压检测：板子量自己",
    hint: "两组分压电阻，一组看 USB，一组看电池。按「下一步」，最后看那只小 MOSFET 为什么在那儿。",
    label:
      "Raspberry Pi Pico 的电压检测：VBUS 经 R10 5.6 kΩ 和 R1 10 kΩ 分压接到 GPIO24；VSYS 经 R5 200 kΩ 和 R6 100 kΩ 分成三分之一，C3 1 nF 到地，再经 N 沟道 MOSFET Q1 接到 GPIO29（ADC3），Q1 的栅极接 3V3",
    vbus: "VBUS",
    vsys: "VSYS",
    steps: [
      {
        name: "全块",
        note: <>Pico 能量两个电压：左边一组分压看 VBUS，告诉程序插没插 USB；右边一组看 VSYS，告诉程序电池还剩多少。两组都只是电阻，读数靠 RP2040 自己。</>,
      },
      {
        name: "GPIO24：插着 USB 吗",
        note: (
          <>
            R10 5.6 kΩ 和 R1 10 kΩ <Concept to="basics/voltage-divider">分压</Concept>：5 V × 10 ÷ 15.6 ≈ 3.2 V，GPIO24 读到高电平，就知道插着 USB。拔掉 USB，R1 把它拉回 0。GPIO24 是普通的数字输入，只分高低。
          </>
        ),
      },
      {
        name: "ADC3：VSYS 的三分之一",
        note: (
          <>
            R5 200 kΩ 和 R6 100 kΩ 把 VSYS 分成三分之一，送进 GPIO29，也就是 <Concept to="digital/adc-dac">ADC</Concept> 的第 3 路。VSYS 最高 5.5 V，超过了 ADC 能量的 3.3 V；分完最多 1.83 V。程序里把读数乘 3，就是 VSYS。
          </>
        ),
      },
      {
        name: "电阻为什么这么大",
        note: (
          <>
            这组电阻一直挂在 VSYS 上，用电池时它们也在耗电。选 300 kΩ，5 V 时只漏 5 V ÷ 300 kΩ ≈ 17 µA。代价是这个点很「软」，经不起拽：C3 1 nF 把它稳住，ADC 采样时先从<Concept to="components/capacitors">电容</Concept>里取电荷，读数不会被拽低。
          </>
        ),
      },
      {
        name: "Q1：断电时别漏电",
        note: (
          <>
            3V3_EN 被拉低时，RP2040 断了电，VSYS 却还接着电池。GPIO29 这种 ADC 脚里有一只通向芯片电源的保护二极管，没有 Q1，分压点的电会经它漏进没电的 3V3。Q1 是一只 N 沟道 <Concept to="semiconductors/mosfet">MOSFET</Concept>，栅极接 3V3：有 3V3 它导通，3V3 没了它就断开。GPIO24 用不着这一只：RP2040 的 GPIO0–25 没有通向电源的二极管。
          </>
        ),
      },
    ],
  },
  en: {
    title: "Voltage sensing: measuring itself",
    hint: "Two dividers, one watching USB and one watching the battery. Click “Next”, and at the end see why that small MOSFET is there.",
    label:
      "Raspberry Pi Pico voltage sensing: VBUS is divided by R10 5.6 kΩ and R1 10 kΩ and goes to GPIO24; VSYS is divided to one third by R5 200 kΩ and R6 100 kΩ, with C3 1 nF to ground, then goes through N-channel MOSFET Q1 to GPIO29 (ADC3); Q1's gate connects to 3V3",
    vbus: "VBUS",
    vsys: "VSYS",
    steps: [
      {
        name: "Whole block",
        note: <>The Pico can measure two voltages: the divider on the left watches VBUS and tells the program whether USB is plugged in; the one on the right watches VSYS and tells the program how much charge the battery has left. Both are just resistors; the RP2040 does the reading itself.</>,
      },
      {
        name: "GPIO24: is USB plugged in?",
        note: (
          <>
            R10, 5.6 kΩ, and R1, 10 kΩ, form a <Concept to="basics/voltage-divider">voltage divider</Concept>: 5 V × 10 ÷ 15.6 ≈ 3.2 V, so GPIO24 reads high and the program knows USB is plugged in. Unplug USB and R1 pulls it back to 0. GPIO24 is an ordinary digital input that only tells high from low.
          </>
        ),
      },
      {
        name: "ADC3: one third of VSYS",
        note: (
          <>
            R5, 200 kΩ, and R6, 100 kΩ, divide VSYS to one third and feed it to GPIO29, which is input 3 of the <Concept to="digital/adc-dac">ADC</Concept>. VSYS can be as high as 5.5 V, more than the 3.3 V the ADC can measure; divided, it's at most 1.83 V. Multiply the reading by 3 in your program and you have VSYS.
          </>
        ),
      },
      {
        name: "Why such large resistors",
        note: (
          <>
            These resistors hang on VSYS all the time, so they draw power when the board runs on a battery too. With 300 kΩ in total, at 5 V they leak only 5 V ÷ 300 kΩ ≈ 17 µA. The price is that this node is “soft” and can't take much load: C3, 1 nF, holds it steady, so when the ADC samples, it first takes charge from the <Concept to="components/capacitors">capacitor</Concept> and the reading isn't dragged down.
          </>
        ),
      },
      {
        name: "Q1: no leakage when powered down",
        note: (
          <>
            When 3V3_EN is pulled low, the RP2040 loses power, but VSYS is still connected to the battery. An ADC pin like GPIO29 has a protection diode to the chip's supply, and without Q1, current from the divider would leak through it into the unpowered 3V3. Q1 is an N-channel <Concept to="semiconductors/mosfet">MOSFET</Concept> with its gate on 3V3: with 3V3 present it conducts, and when 3V3 goes away it turns off. GPIO24 doesn't need one: the RP2040's GPIO0–25 have no diode to the supply.
          </>
        ),
      },
    ],
  },
}

const TAGS: string[][] = [[], ["vbus"], ["div"], ["div", "c3"], ["q1"]]

export function PicoSenseWalk() {
  const t = useCopy(COPY)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  return (
    <BlockWalk board="raspberry-pi-pico" id="sense" title={t.title} hint={t.hint} width={560} height={200} label={t.label} steps={steps}>
      {/* ---------- VBUS ÷ → GPIO24 ---------- */}
      <Layer tags={["vbus"]}>
        <Port x={70} y={40} label={t.vbus} side="top" />
        <Wire points={[[70, 40], [70, 50]]} />
        <Resistor x={70} y={80} rot={90} label="R10" value="5.6 kΩ" labelSide="left" />
        <Junction x={70} y={110} />
        <Resistor x={70} y={140} rot={90} label="R1" value="10 kΩ" labelSide="left" />
        <Ground x={70} y={170} />
        <Wire points={[[70, 110], [160, 110]]} />
        <Port x={160} y={110} label="GPIO24" side="right" />
      </Layer>

      {/* ---------- VSYS ÷ 3 ---------- */}
      <Layer tags={["div"]}>
        <Port x={290} y={40} label={t.vsys} side="top" />
        <Wire points={[[290, 40], [290, 50]]} />
        <Resistor x={290} y={80} rot={90} label="R5" value="200 kΩ" labelSide="left" />
        <Junction x={290} y={110} />
        <Resistor x={290} y={140} rot={90} label="R6" value="100 kΩ" labelSide="left" />
        <Ground x={290} y={170} />
        <Label x={338} y={100} anchor="start" size={12} muted>
          VSYS/3
        </Label>
      </Layer>
      <Layer tags={["div", "c3", "q1"]}>
        <Wire points={[[290, 110], [380, 110]]} />
        <Junction x={330} y={110} />
      </Layer>

      {/* ---------- C3 ---------- */}
      <Layer tags={["c3"]}>
        <Capacitor x={330} y={140} rot={90} label="C3" value="1 nF" />
        <Ground x={330} y={170} />
      </Layer>

      {/* ---------- Q1 → GPIO29 / ADC3 ---------- */}
      <Layer tags={["q1", "div"]}>
        <Mosfet x={410} y={96} rot={90} flip type="n" />
        <Label x={450} y={74} anchor="start">
          Q1
        </Label>
        <Label x={450} y={89} anchor="start" muted>
          DMG1012T
        </Label>
        <Wire points={[[410, 66], [410, 56]]} />
        <Rail x={410} y={56} label="3V3" />
        <Wire points={[[440, 110], [490, 110]]} />
        <Port x={490} y={110} label="GPIO29" side="right" />
        <Label x={499} y={130} anchor="start" size={12} muted>
          ADC3
        </Label>
      </Layer>
    </BlockWalk>
  )
}
