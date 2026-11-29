import { BlockWalk, Concept, Layer } from "../kit"
import { Chip, Crystal, Port, Resistor, Wire, chipPins, type ChipSpec } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * UNO USB-to-serial: the ATmega16U2. Canvas 540 × 270.
 *   USB D+ (30, 95) → RN3D 70…130 → 16U2 D+ (181, 95); D− (30, 145) → RN3A 70…130 → D− (181, 145)
 *   U3 box 195…285 × 35…205 (pitch 50): right TX (299, 70), RX (299, 120), DTR (299, 170)
 *   bottom XT1 (215, 219), XT2 (265, 219) → Y1 crystal at (240, 250) via elbows, labels under it
 *   TX → RN4B 330…390 → D0 port (440, 70); RX ← RN4A 330…390 ← D1 port (440, 120); DTR → port (440, 170)
 */
const U3: ChipSpec = { x: 240, y: 120, w: 90, h: 170, left: ["D+", "D−"], right: ["TX", "RX", "DTR"], bottom: ["XT1", "XT2"], pitch: 50 }

const COPY = {
  zh: {
    title: "USB 转串口：板上的第二颗单片机",
    hint: "328P 不会说 USB。按「下一步」看电脑的 USB 怎么变成它听得懂的串口。",
    label: "Arduino Uno 的 USB 转串口电路：USB 数据线经 22 Ω 电阻接到 ATmega16U2，16U2 有自己的 16 MHz 晶振，它的 TX、RX 经 1 kΩ 电阻接到 328P 的 D0、D1，DTR 去自动复位电路",
    usb: ["D+", "D−"],
    d0: "→ 328P D0",
    d1: "← 328P D1",
    dtr: "→ 自动复位",
    steps: [
      { name: "全块", note: <>ATmega328P 只会<Concept to="mcu/uart">串口</Concept>，不会 USB。Uno 上另放了一颗 ATmega16U2，专门把电脑的 USB 翻译成串口。它也是一颗单片机，跑着 Arduino 写好的固件。</> },
      {
        name: "USB 进来",
        note: <>USB 的 D+、D− 各串一只 22 Ω 电阻再进 16U2，让线路的阻抗对得上，减少反射，见<Concept to="rf/transmission-lines">传输线与阻抗匹配</Concept>。接口旁还有两颗 ESD 保护器件（Z1、Z2），手指上的静电先由它们泄掉。</>,
      },
      {
        name: "自己的时钟",
        note: <>USB 对时序要求严，16U2 用一颗 16 MHz <Concept to="analog/oscillators-555">晶振</Concept>，两边各一只 22 pF 负载电容（图上省略了）。328P 那边用的是精度低一些的陶瓷谐振器，串口够用。</>,
      },
      {
        name: "两根串口线",
        note: <>16U2 的 TX 接 328P 的 RX（D0），RX 接 TX（D1），中间各串一只 1 kΩ。所以 D0、D1 被占着：外接一个模块死死驱动 D0，它比隔着 1 kΩ 的 16U2 强，下载程序就会失败。板上的 TX、RX 灯也是 16U2 点的，只在 USB 串口有数据时闪。</>,
      },
      {
        name: "DTR",
        note: <>电脑打开串口时，16U2 把 DTR 拉低。这根线去了下一节的自动复位电路：下载程序前，328P 就是靠它复位的。</>,
      },
    ],
  },
  en: {
    title: "USB-to-serial: the second microcontroller on the board",
    hint: "The 328P doesn't speak USB. Click “Next” to see how the computer's USB becomes serial it understands.",
    label: "The Arduino Uno's USB-to-serial circuit: the USB data lines go through 22 Ω resistors to an ATmega16U2, which has its own 16 MHz crystal; its TX and RX go through 1 kΩ resistors to the 328P's D0 and D1, and DTR goes to the auto-reset circuit",
    usb: ["D+", "D−"],
    d0: "→ 328P D0",
    d1: "← 328P D1",
    dtr: "→ auto-reset",
    steps: [
      { name: "Whole block", note: <>The ATmega328P only speaks <Concept to="mcu/uart">serial</Concept>, not USB. The Uno adds a separate ATmega16U2 just to translate the computer's USB into serial. It's a microcontroller too, running firmware written by Arduino.</> },
      {
        name: "USB comes in",
        note: <>USB's D+ and D− each pass a 22 Ω resistor before reaching the 16U2, to match the line impedance and reduce reflections; see <Concept to="rf/transmission-lines">Transmission lines and matching</Concept>. Next to the connector are two ESD protection parts (Z1, Z2) that drain the static from your fingers first.</>,
      },
      {
        name: "Its own clock",
        note: <>USB has strict timing, so the 16U2 uses a 16 MHz <Concept to="analog/oscillators-555">crystal</Concept> with a 22 pF load capacitor on each side (left out of the drawing). The 328P side uses a less accurate ceramic resonator, which is good enough for serial.</>,
      },
      {
        name: "Two serial lines",
        note: <>The 16U2's TX goes to the 328P's RX (D0), and its RX to TX (D1), each through a 1 kΩ resistor. That's why D0 and D1 are taken: an external module driving D0 hard overpowers the 16U2 behind its 1 kΩ, and uploads fail. The TX and RX LEDs on the board are driven by the 16U2 too, and blink only when there's data on the USB serial link.</>,
      },
      {
        name: "DTR",
        note: <>When the computer opens the serial port, the 16U2 pulls DTR low. This line goes to the auto-reset circuit in the next section: it's how the 328P gets reset before an upload.</>,
      },
    ],
  },
}

const TAGS: string[][] = [[], ["usb", "chip"], ["xtal", "chip"], ["serial", "chip"], ["dtr", "chip"]]

export function UnoSerialWalk() {
  const t = useCopy(COPY)
  const u3 = chipPins(U3)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  return (
    <BlockWalk board="arduino-uno" id="serial" title={t.title} hint={t.hint} width={540} height={310} label={t.label} steps={steps}>
      <Layer tags={["usb"]}>
        <Port x={30} y={95} label={t.usb[0]} side="left" />
        <Wire points={[[30, 95], [70, 95]]} />
        <Resistor x={100} y={95} label="RN3D" value="22 Ω" />
        <Wire points={[[130, 95], u3["D+"]]} />
        <Port x={30} y={145} label={t.usb[1]} side="left" />
        <Wire points={[[30, 145], [70, 145]]} />
        <Resistor x={100} y={145} label="RN3A" value="22 Ω" labelSide="bottom" />
        <Wire points={[[130, 145], u3["D−"]]} />
      </Layer>
      <Layer tags={["chip"]}>
        <Chip {...U3} label="U3" sub="16U2" />
      </Layer>
      <Layer tags={["xtal"]}>
        <Wire points={[u3.XT1, [215, 250], [210, 250]]} />
        <Wire points={[u3.XT2, [265, 250], [270, 250]]} />
        <Crystal x={240} y={250} label="Y1" value="16 MHz" labelSide="bottom" />
      </Layer>
      <Layer tags={["serial"]}>
        <Wire points={[u3.TX, [330, 70]]} />
        <Resistor x={360} y={70} label="RN4B" value="1 kΩ" />
        <Wire points={[[390, 70], [440, 70]]} />
        <Port x={440} y={70} label={t.d0} side="right" />
        <Wire points={[u3.RX, [330, 120]]} />
        <Resistor x={360} y={120} label="RN4A" value="1 kΩ" labelSide="bottom" />
        <Wire points={[[390, 120], [440, 120]]} />
        <Port x={440} y={120} label={t.d1} side="right" />
      </Layer>
      <Layer tags={["dtr"]}>
        <Wire points={[u3.DTR, [440, 170]]} />
        <Port x={440} y={170} label={t.dtr} side="right" />
      </Layer>
    </BlockWalk>
  )
}
