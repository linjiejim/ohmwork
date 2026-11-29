import { BlockWalk, Concept, Layer } from "../kit"
import { Capacitor, Chip, Crystal, Ground, Junction, Resistor, Wire, chipPins, type ChipSpec } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * Raspberry Pi Pico Rev3: the 12 MHz crystal. Canvas 540 × 240.
 *   RP2040 box 40…140 × 30…210 (pitch 70): XIN (154, 50), XOUT (154, 190)
 *   XIN row y 50 → (460, 50); junctions at 220 (R15) and 290 (X1); C16 460 × 50…110 to ground, labels right
 *   R15 (no-fit, faded) 220 × 90…150, dashed leads to both rows, junction (220, 190); labels left (155…204)
 *   X1 290 × 50…110, labels right (x 310); (290, 110) ↓ (290, 190); junction (290, 130) → (380, 130),
 *     C17 380 × 130…190 to ground, labels right
 *   XOUT row y 190: (154) → R14 230…290 → (290, 190); R14 labels below (y 207, 222)
 */
const MCU: ChipSpec = { x: 90, y: 120, w: 100, h: 180, right: ["XIN", "", "XOUT"], pitch: 70 }

const COPY = {
  zh: {
    title: "时钟：12 MHz 晶振",
    hint: "一颗晶振、两只电容、一只电阻。按「下一步」看每个数是怎么来的。",
    label:
      "Raspberry Pi Pico 的晶振电路：12 MHz 晶振 X1 接在 RP2040 的 XIN 和 XOUT 之间，XIN 侧 C16 15 pF 到地，另一侧 C17 15 pF 到地，XOUT 经 R14 1 kΩ 接到晶振；XIN 和 XOUT 之间的 R15 没有装",
    steps: [
      {
        name: "全块",
        note: (
          <>
            X1 是一颗 12 MHz 晶振，接在 RP2040 的 XIN（20 脚）和 XOUT（21 脚）之间，两头各一只 15 pF 到地，XOUT 那边多串了一只 1 kΩ。和上一课 16U2 的晶振是同一种接法，见<Concept to="analog/oscillators-555">振荡器</Concept>。
          </>
        ),
      },
      {
        name: "两只 15 pF",
        note: (
          <>
            晶振要在规定的负载电容下才振在标称频率上，X1（Abracon ABM8-272-T3）要求 10 pF。C16、C17 对晶振来说是<Concept to="basics/series-parallel">串联</Concept>的：15 × 15 ÷ (15 + 15) = 7.5 pF，再加上引脚和走线约 3 pF 的杂散电容，约 10.5 pF。用的是 C0G 材质，容量几乎不随温度变。
          </>
        ),
      },
      {
        name: "XOUT 上的 1 kΩ",
        note: <>R14 1 kΩ 串在 XOUT 和晶振之间。RP2040 的振荡电路用 3.3 V 驱动，直接接上会把这颗小晶振驱动得太狠；电阻把驱动削弱一点，晶振不会被过驱动。</>,
      },
      {
        name: "R15：NO-FIT",
        note: (
          <>
            XIN 和 XOUT 之间还画着一只 R15，标着 NO-FIT：板上留了焊盘，没有装。原理图上见到 NO-FIT、DNP 这类标注，都是这个意思，读图时别把它当成接通的，见<Concept to="schematics/reading-schematics">原理图怎么读</Concept>。
          </>
        ),
      },
      {
        name: "偏偏是 12 MHz",
        note: (
          <>
            X1 的精度是 ±30 ppm。上电时晶振其实是关着的，RP2040 先靠片内的环形振荡器跑起来，之后才换到晶振。偏偏选 12 MHz，是因为芯片里固化的 USB 启动程序（下面「闪存」一节的 bootrom）要求 12 MHz：换别的频率，按住 BOOTSEL 也进不了 U 盘模式。
          </>
        ),
      },
    ],
  },
  en: {
    title: "Clock: a 12 MHz crystal",
    hint: "One crystal, two capacitors, one resistor. Click “Next” to see where each value comes from.",
    label:
      "Raspberry Pi Pico crystal circuit: 12 MHz crystal X1 sits between the RP2040's XIN and XOUT, with C16 15 pF to ground on the XIN side and C17 15 pF to ground on the other; XOUT reaches the crystal through R14 1 kΩ; R15, between XIN and XOUT, is not fitted",
    steps: [
      {
        name: "Whole block",
        note: (
          <>
            X1 is a 12 MHz crystal between the RP2040's XIN (pin 20) and XOUT (pin 21), with a 15 pF capacitor to ground at each end and an extra 1 kΩ in series on the XOUT side. The 16U2's crystal in the previous lesson is wired the same way; see <Concept to="analog/oscillators-555">Oscillators</Concept>.
          </>
        ),
      },
      {
        name: "Two 15 pF",
        note: (
          <>
            A crystal oscillates at its rated frequency only with the specified load capacitance, and X1 (an Abracon ABM8-272-T3) needs 10 pF. As the crystal sees them, C16 and C17 are in <Concept to="basics/series-parallel">series</Concept>: 15 × 15 ÷ (15 + 15) = 7.5 pF, and about 3 pF of stray capacitance from the pins and traces brings it to about 10.5 pF. They're C0G parts, whose capacitance barely changes with temperature.
          </>
        ),
      },
      {
        name: "The 1 kΩ on XOUT",
        note: <>R14, 1 kΩ, sits in series between XOUT and the crystal. The RP2040's oscillator circuit drives at 3.3 V, and connected directly it would drive this small crystal too hard; the resistor weakens the drive a little, so the crystal isn't overdriven.</>,
      },
      {
        name: "R15: NO-FIT",
        note: (
          <>
            There's also an R15 drawn between XIN and XOUT, marked NO-FIT: the board has pads for it, but nothing is fitted. Markings like NO-FIT or DNP on a schematic all mean this, so don't read the part as connected; see <Concept to="schematics/reading-schematics">How to read a schematic</Concept>.
          </>
        ),
      },
      {
        name: "Why 12 MHz exactly",
        note: (
          <>
            X1 is accurate to ±30 ppm. At power-up the crystal is actually off: the RP2040 starts on its on-chip ring oscillator and switches to the crystal later. It's 12 MHz specifically because the USB boot program built into the chip (the bootrom in the “Flash and BOOTSEL” section below) requires 12 MHz: with any other frequency, holding BOOTSEL won't get you into USB drive mode.
          </>
        ),
      },
    ],
  },
}

const TAGS: string[][] = [[], ["caps", "xtal"], ["r14", "xtal"], ["r15"], ["xtal", "chip"]]

export function PicoClockWalk() {
  const t = useCopy(COPY)
  const p = chipPins(MCU)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  return (
    <BlockWalk board="raspberry-pi-pico" id="clock" title={t.title} hint={t.hint} width={540} height={240} label={t.label} steps={steps}>
      <Layer tags={["chip"]}>
        <Chip {...MCU} label="RP2040" />
      </Layer>

      {/* ---------- the two rows and the crystal ---------- */}
      <Layer tags={["xtal", "caps", "r14", "r15"]}>
        <Wire points={[p.XIN, [460, 50]]} />
        <Junction x={220} y={50} />
        <Junction x={290} y={50} />
        <Wire points={[p.XOUT, [230, 190]]} />
        <Junction x={220} y={190} />
      </Layer>
      <Layer tags={["xtal"]}>
        <Crystal x={290} y={80} rot={90} label="X1" value="12 MHz" />
        <Wire points={[[290, 110], [290, 190]]} />
        <Junction x={290} y={130} />
      </Layer>

      {/* ---------- load capacitors ---------- */}
      <Layer tags={["caps"]}>
        <Capacitor x={460} y={80} rot={90} label="C16" value="15 pF" />
        <Ground x={460} y={110} />
        <Wire points={[[290, 130], [380, 130]]} />
        <Capacitor x={380} y={160} rot={90} label="C17" value="15 pF" />
        <Ground x={380} y={190} />
      </Layer>

      {/* ---------- R14 on XOUT ---------- */}
      <Layer tags={["r14"]}>
        <Resistor x={260} y={190} label="R14" value="1 kΩ" labelSide="bottom" />
      </Layer>

      {/* ---------- R15, not fitted ---------- */}
      <Layer tags={["r15"]}>
        <Wire points={[[220, 50], [220, 90]]} dashed />
        <Resistor x={220} y={120} rot={90} label="R15" value="NO-FIT" labelSide="left" dim />
        <Wire points={[[220, 150], [220, 190]]} dashed />
      </Layer>
    </BlockWalk>
  )
}
