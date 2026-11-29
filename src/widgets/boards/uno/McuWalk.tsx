import { BlockWalk, Concept, Layer } from "../kit"
import { Capacitor, Chip, Crystal, Ground, Inductor, Junction, Port, Rail, Resistor, Wire, chipPins, type ChipSpec } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * UNO ATmega328P minimum system. Canvas 560 × 350.
 *   ZU4 box 215…325 × 70…310 (pitch 60; the middle row y 190 stays free for the chip's name):
 *   RESET (201, 100), XTAL1 (201, 160), XTAL2 (201, 220); top VCC (240, 56), AVCC (300, 56); AREF (339, 160); GND (270, 324)
 *   resonator Y2 vertical at (135, 190), labels right of it; R2 1 MΩ vertical at (70, 190), labels left
 *   VCC ↑ rail at (240, 30); AVCC ↑ (300, 40) → (370, 40), junction (345, 40), C10 down to ground, L2 370…430, rail at (460, 40)
 *   AREF → (470, 160), junction (400, 160), C4 down to ground, header port (470, 160)
 */
const ZU4: ChipSpec = { x: 270, y: 190, w: 110, h: 240, left: ["RESET", "XTAL1", "XTAL2", ""], top: ["VCC", "AVCC"], right: ["", "AREF", "", ""], bottom: ["GND"], pitch: 60 }

const COPY = {
  zh: {
    title: "主芯片：ATmega328P 的最小系统",
    hint: "一颗单片机要跑起来，周围只需要很少几样东西。按「下一步」一样一样看。",
    label: "Arduino Uno 的 ATmega328P 最小系统：16 MHz 陶瓷谐振器和 1 MΩ 电阻接在 XTAL1、XTAL2 之间，AVCC 经 10 µH 电感和 100 nF 电容滤波，AREF 接 100 nF 电容到地并引到排针",
    reset: "RESET",
    aref: "AREF 排针",
    steps: [
      { name: "全块", note: <>这就是 Arduino 的「大脑」：ATmega328P，插在座子上，坏了可以换。它要跑起来只需要电源、时钟和复位，Uno 在这几样上各花了一两个元件。</> },
      {
        name: "时钟",
        note: (
          <>
            Y2 是一颗 16 MHz 的陶瓷谐振器：三个脚，负载电容做在里面，中间那脚接地，所以图上看不到两只小电容。旁边的 R2 1 MΩ 跨在 XTAL1、XTAL2 之间，让芯片内部的反相器工作在线性区，<Concept to="analog/oscillators-555">振荡</Concept>才起得来。陶瓷谐振器比晶振便宜，精度差一些（约千分之几），对串口和计时来说够用。
          </>
        ),
      },
      {
        name: "模拟电源",
        note: (
          <>
            AVCC 给片内的 ADC 供电。它不直接接 5 V，而是先过 L2 10 µH，再并一只 C10 100 nF 到地：一个 <Concept to="ac-signals/rc-filters">LC 低通</Concept>，把数字电路在电源上搅出的毛刺挡在外面，ADC 读数更稳。这是 2019 年的 Rev3e 加上的，早期的 Rev3 直接接 5 V。
          </>
        ),
      },
      {
        name: "AREF",
        note: (
          <>
            AREF 是 <Concept to="digital/adc-dac">ADC</Concept> 的参考电压脚，C4 100 nF 把它滤干净，同时引到排针上：想用外部基准时从这里接进去。VCC 旁边同样有 100 nF 的<Concept to="schematics/common-blocks">去耦电容</Concept>（图上省略）。
          </>
        ),
      },
      {
        name: "复位",
        note: <>RESET 脚上接的就是上一节那一套：上拉电阻、自动复位电容、钳位二极管和复位键。</>,
      },
    ],
  },
  en: {
    title: "Main chip: the ATmega328P's minimal system",
    hint: "A microcontroller needs very few things around it to run. Click “Next” to look at them one by one.",
    label: "The Arduino Uno's ATmega328P minimal system: a 16 MHz ceramic resonator and a 1 MΩ resistor between XTAL1 and XTAL2, AVCC filtered by a 10 µH inductor and a 100 nF capacitor, and AREF with a 100 nF capacitor to ground, brought out to the header",
    reset: "RESET",
    aref: "AREF header",
    steps: [
      { name: "Whole block", note: <>This is the Arduino's “brain”: an ATmega328P in a socket, so you can replace it if it dies. To run, it needs only power, a clock and reset, and the Uno spends one or two parts on each.</> },
      {
        name: "Clock",
        note: (
          <>
            Y2 is a 16 MHz ceramic resonator: three pins, with the load capacitors built in and the middle pin grounded, which is why the drawing has no pair of small capacitors. Next to it, R2 (1 MΩ) across XTAL1 and XTAL2 biases the chip's internal inverter into its linear region so the <Concept to="analog/oscillators-555">oscillation</Concept> can start. A ceramic resonator is cheaper than a crystal and less accurate (a few tenths of a percent), but good enough for serial and timekeeping.
          </>
        ),
      },
      {
        name: "Analog supply",
        note: (
          <>
            AVCC powers the on-chip ADC. It doesn't connect straight to 5 V: it first passes L2 (10 µH), with C10 (100 nF) to ground, an <Concept to="ac-signals/rc-filters">LC low-pass filter</Concept> that keeps out the spikes the digital circuitry stirs up on the supply, so ADC readings are steadier. This was added in the 2019 Rev3e; earlier Rev3 boards connect AVCC straight to 5 V.
          </>
        ),
      },
      {
        name: "AREF",
        note: (
          <>
            AREF is the <Concept to="digital/adc-dac">ADC</Concept>'s reference voltage pin. C4 (100 nF) keeps it clean, and it's also brought out to the header, so you can feed in an external reference there. VCC has a 100 nF <Concept to="schematics/common-blocks">decoupling capacitor</Concept> beside it as well (left out of the drawing).
          </>
        ),
      },
      {
        name: "Reset",
        note: <>The RESET pin has the whole set from the last section: the pull-up resistor, the auto-reset capacitor, the clamp diode and the reset button.</>,
      },
    ],
  },
}

const TAGS: string[][] = [[], ["clock", "chip"], ["avcc", "chip"], ["aref", "chip"], ["reset", "chip"]]

export function UnoMcuWalk() {
  const t = useCopy(COPY)
  const p = chipPins(ZU4)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  return (
    <BlockWalk board="arduino-uno" id="mcu" title={t.title} hint={t.hint} width={560} height={350} label={t.label} steps={steps}>
      <Layer tags={["chip"]}>
        <Chip {...ZU4} label="ZU4" sub="ATmega328P" />
        <Wire points={[p.VCC, [240, 30]]} />
        <Rail x={240} y={30} label="+5V" />
        <Ground x={p.GND[0]} y={p.GND[1]} />
      </Layer>
      <Layer tags={["reset"]}>
        <Wire points={[p.RESET, [110, 100]]} />
        <Port x={110} y={100} label={t.reset} side="left" />
      </Layer>
      <Layer tags={["clock"]}>
        <Wire points={[p.XTAL1, [70, 160]]} />
        <Wire points={[p.XTAL2, [70, 220]]} />
        <Junction x={135} y={160} />
        <Junction x={135} y={220} />
        <Crystal x={135} y={190} rot={90} label="Y2" value="16 MHz" labelSide="right" />
        <Resistor x={70} y={190} rot={90} label="R2" value="1 MΩ" labelSide="left" />
      </Layer>
      <Layer tags={["avcc"]}>
        <Wire points={[p.AVCC, [300, 40], [370, 40]]} />
        <Junction x={345} y={40} />
        <Capacitor x={345} y={70} rot={90} label="C10" value="100 nF" />
        <Ground x={345} y={100} />
        <Inductor x={400} y={40} label="L2" value="10 µH" />
        <Wire points={[[430, 40], [460, 40]]} />
        <Rail x={460} y={40} label="+5V" />
      </Layer>
      <Layer tags={["aref"]}>
        <Wire points={[p.AREF, [470, 160]]} />
        <Junction x={400} y={160} />
        <Capacitor x={400} y={190} rot={90} label="C4" value="100 nF" />
        <Ground x={400} y={220} />
        <Port x={470} y={160} label={t.aref} side="right" />
      </Layer>
    </BlockWalk>
  )
}
