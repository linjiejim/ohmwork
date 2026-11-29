import { BlockWalk, Concept, Layer } from "../kit"
import { Chip, Ground, Junction, Label, Port, Rail, Resistor, Switch, Wire, chipPins, type ChipSpec } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * Raspberry Pi Pico Rev3: the QSPI flash and the BOOTSEL button. Canvas 560 × 300.
 *   RP2040 box 60…190 × 100…250 (pitch 20): RUN (46, 225) left, on the bottom row so its name stays clear of
 *     the chip's → port (30, 225), label on top;
 *     right SS (204, 125), SCLK 145, SD0 165, SD1 185, SD2 205, SD3 225
 *   U3 box 410…530 × 100…250: /CS (396, 125) … IO3 (396, 225); VCC (470, 86) ↑ 3V3 rail at (470, 64); GND (470, 264)
 *   SS row y 125, junctions at 270 (R4) and 330 (R11)
 *   R4 (no-fit, faded) 270 × 65…125 up to a 3V3 rail, labels left (205…254)
 *   R11 330 × 65…125, labels right; TP6 at its top (330, 65), name left of it; → SW1 350…410 at y 65 → ground at 410
 *   "QSPI" under the bus at (300, 246)
 */
const MCU: ChipSpec = { x: 125, y: 175, w: 130, h: 150, left: ["", "", "", "", "", "RUN"], right: ["SS", "SCLK", "SD0", "SD1", "SD2", "SD3"], pitch: 20 }
const U3: ChipSpec = { x: 470, y: 175, w: 120, h: 150, left: ["/CS", "CLK", "IO0", "IO1", "IO2", "IO3"], top: ["VCC"], bottom: ["GND"], pitch: 20 }

const COPY = {
  zh: {
    title: "闪存和 BOOTSEL：程序放在哪",
    hint: "RP2040 里没有存程序的地方。按「下一步」看程序放在哪，上电时又是谁决定从哪启动。",
    label:
      "Raspberry Pi Pico 的闪存电路：RP2040 的 QSPI 六根线 SS、SCLK、SD0 到 SD3 接到闪存 U3 W25Q16；BOOTSEL 键 SW1 一端接地，另一端经 R11 1 kΩ 接到 SS；SS 上还有一个没装的上拉电阻 R4；RP2040 的 RUN 脚引到排针",
    run: "RUN",
    steps: [
      {
        name: "全块",
        note: <>RP2040 里面没有存程序的闪存。程序放在旁边的 U3 里：W25Q16，一颗 2 MB 的 QSPI 闪存。Uno 的 328P 把程序存在芯片里，Pico 把它分成了两颗。</>,
      },
      {
        name: "QSPI 六根线",
        note: (
          <>
            一根时钟 SCLK、一根片选 SS、四根数据 SD0–SD3，原理图上叫 QSPI_SCLK、QSPI_SS 等。它是 <Concept to="mcu/spi">SPI</Concept> 的加宽版：普通 SPI 一次传 1 位，QSPI 四根数据线一起传 4 位。程序就从这颗闪存里读出来跑。U3 旁边还有 C15 100 nF 和 C18 2.2 µF 去耦，图上省略了。
          </>
        ),
      },
      {
        name: "上电先跑 bootrom",
        note: <>上电后 RP2040 先跑芯片里固化的一小段程序，叫 bootrom，改不了。它先看一眼 SS 是不是被拉低了；没有，再去闪存开头找一段校验通过的引导程序。0.5 s 内找不到，它就进 USB 启动。所以一块全新的 Pico，插上就是一个 U 盘。</>,
      },
      {
        name: "BOOTSEL 键",
        note: (
          <>
            SW1 就是 BOOTSEL 键：一头接地，另一头经 R11 1 kΩ 接到 SS（中间那个点是测试点 TP6）。按住它再上电，SS 被拉低，bootrom 就不碰闪存，直接进 USB 启动：电脑上出现一个 U 盘，把 .uf2 文件拖进去，程序就写进了闪存。
          </>
        ),
      },
      {
        name: "为什么串 1 kΩ",
        note: (
          <>
            启动以后，SS 是 RP2040 的输出，要一直驱动闪存的片选。按键要是直接接地，程序跑着时一按，就把这个<Concept to="mcu/gpio">推挽输出</Concept>短路到地了。隔着 R11，按键只是一个 1 kΩ 的下拉，SS 照样拉得动，只多出 3.3 V ÷ 1 kΩ = 3.3 mA 的电流。
          </>
        ),
      },
      {
        name: "没有复位键",
        note: <>Pico 上没有复位键。RP2040 的 RUN 脚低电平复位，片内有约 50 kΩ 上拉，引到排针 30 脚，板上什么都没接。想复位，把 RUN 短接到地；想进 USB 启动又不想拔线，按住 BOOTSEL 再短接一下 RUN。SS 上的 R4 标着 NO-FIT，是留给上拉电阻的位置，没装。</>,
      },
    ],
  },
  en: {
    title: "Flash and BOOTSEL: where code lives",
    hint: "The RP2040 has nowhere inside to store a program. Click “Next” to see where the program lives, and what decides at power-up where it boots from.",
    label:
      "Raspberry Pi Pico flash circuit: the RP2040's six QSPI lines, SS, SCLK and SD0 to SD3, connect to flash U3, a W25Q16; BOOTSEL button SW1 goes to ground at one end and through R11 1 kΩ to SS at the other; SS also has an unfitted pull-up resistor, R4; the RP2040's RUN pin goes to the header",
    run: "RUN",
    steps: [
      {
        name: "Whole block",
        note: <>The RP2040 has no flash inside for storing programs. The program lives in U3 next to it: a W25Q16, a 2 MB QSPI flash chip. The Uno's 328P keeps its program inside the chip; the Pico splits that into two chips.</>,
      },
      {
        name: "Six QSPI lines",
        note: (
          <>
            One clock, SCLK; one chip select, SS; and four data lines, SD0–SD3, called QSPI_SCLK, QSPI_SS and so on on the schematic. It's a wider version of <Concept to="mcu/spi">SPI</Concept>: plain SPI moves 1 bit at a time, while QSPI moves 4 bits at once over its four data lines. The program is read out of this flash and run. U3 also has C15, 100 nF, and C18, 2.2 µF, for decoupling, left out of the drawing.
          </>
        ),
      },
      {
        name: "The bootrom runs first",
        note: <>At power-up the RP2040 first runs a small program built into the chip, called the bootrom, which can't be changed. It first checks whether SS is being pulled low; if not, it looks at the start of the flash for a boot program that passes its check. If it finds none within 0.5 s, it goes into USB boot. That's why a brand-new Pico shows up as a USB drive as soon as you plug it in.</>,
      },
      {
        name: "The BOOTSEL button",
        note: (
          <>
            SW1 is the BOOTSEL button: one end goes to ground, the other through R11, 1 kΩ, to SS (the point between them is test point TP6). Hold it down while powering up and SS is pulled low, so the bootrom leaves the flash alone and goes straight into USB boot: a USB drive appears on the computer, you drag a .uf2 file onto it, and the program is written into the flash.
          </>
        ),
      },
      {
        name: "Why 1 kΩ in series",
        note: (
          <>
            After boot, SS is an output of the RP2040 that keeps driving the flash's chip select. If the button went straight to ground, pressing it while a program runs would short this <Concept to="mcu/gpio">push-pull output</Concept> to ground. With R11 in between, the button is just a 1 kΩ pull-down: SS can still drive the line, with only 3.3 V ÷ 1 kΩ = 3.3 mA of extra current.
          </>
        ),
      },
      {
        name: "No reset button",
        note: <>The Pico has no reset button. The RP2040's RUN pin resets the chip when it's low and has a pull-up of about 50 kΩ inside; it goes to pin 30 on the header, and nothing else on the board connects to it. To reset, short RUN to ground; to enter USB boot without unplugging the cable, hold BOOTSEL and briefly short RUN to ground. R4 on SS is marked NO-FIT: a place left for a pull-up resistor, not fitted.</>,
      },
    ],
  },
}

const TAGS: string[][] = [[], ["bus", "ss", "flash", "chip"], ["ss", "chip"], ["button", "ss"], ["button", "ss", "flash"], ["run", "r4", "chip"]]

export function PicoFlashWalk() {
  const t = useCopy(COPY)
  const p = chipPins(MCU)
  const u3 = chipPins(U3)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  return (
    <BlockWalk board="raspberry-pi-pico" id="flash" title={t.title} hint={t.hint} width={560} height={300} label={t.label} steps={steps}>
      <Layer tags={["chip"]}>
        <Chip {...MCU} label="RP2040" />
      </Layer>
      <Layer tags={["run"]}>
        <Wire points={[p.RUN, [30, 225]]} />
        <Port x={30} y={225} label={t.run} side="top" />
      </Layer>

      {/* ---------- U3 W25Q16 ---------- */}
      <Layer tags={["flash"]}>
        <Chip {...U3} label="U3" sub="W25Q16" />
        <Wire points={[u3.VCC, [470, 64]]} />
        <Rail x={470} y={64} label="3V3" />
        <Ground x={u3.GND[0]} y={u3.GND[1]} />
      </Layer>

      {/* ---------- QSPI: clock and four data lines ---------- */}
      <Layer tags={["bus"]}>
        <Wire points={[p.SCLK, u3.CLK]} />
        <Wire points={[p.SD0, u3.IO0]} />
        <Wire points={[p.SD1, u3.IO1]} />
        <Wire points={[p.SD2, u3.IO2]} />
        <Wire points={[p.SD3, u3.IO3]} />
        <Label x={300} y={246} size={12} muted>
          QSPI
        </Label>
      </Layer>

      {/* ---------- SS, the line the bootrom looks at ---------- */}
      <Layer tags={["ss"]}>
        <Wire points={[p.SS, u3["/CS"]]} />
        <Junction x={270} y={125} />
        <Junction x={330} y={125} />
      </Layer>

      {/* ---------- R4, not fitted ---------- */}
      <Layer tags={["r4"]}>
        <Resistor x={270} y={95} rot={90} label="R4" value="NO-FIT" labelSide="left" dim />
        <Rail x={270} y={65} label="3V3" />
      </Layer>

      {/* ---------- BOOTSEL: R11 → TP6 → SW1 → ground ---------- */}
      <Layer tags={["button"]}>
        <Resistor x={330} y={95} rot={90} label="R11" value="1 kΩ" />
        <Wire points={[[330, 65], [350, 65]]} />
        <Label x={322} y={57} anchor="end" size={12} muted>
          TP6
        </Label>
        <Switch x={380} y={65} label="SW1" value="BOOTSEL" />
        <Ground x={410} y={65} />
      </Layer>
    </BlockWalk>
  )
}
