import { BlockWalk, Concept, Layer } from "../kit"
import { Chip, Ground, Junction, Label, Port, Resistor, Wire, chipPins, type ChipSpec } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * Raspberry Pi Pico Rev3: the USB data lines. Canvas 520 × 220.
 *   J1 box 20…100 × 40…200 (pitch 40): VBUS (114, 60), D− (114, 100), D+ (114, 140), GND (114, 180)
 *   VBUS → port (150, 60), label right (159…220, clear of R13's labels from 238); GND → (140, 180) ground
 *   D− row y 100: → R13 220…280 (labels on top) → USB_DM (366, 100); D+ row y 140: → R12 220…280 (labels below) → USB_DP (366, 140)
 *   test points at x 320: TP2 up from D− to (320, 70), TP3 down from D+ to (320, 170)
 *   "90 Ω" between the pair at (300, 124)
 *   RP2040 box 380…480 × 70…170 (pitch 40): USB_DM (366, 100), USB_DP (366, 140)
 */
const J1: ChipSpec = { x: 60, y: 120, w: 80, h: 160, right: ["VBUS", "D−", "D+", "GND"], pitch: 40 }
const MCU: ChipSpec = { x: 430, y: 120, w: 100, h: 100, left: ["USB_DM", "USB_DP"], pitch: 40 }

const COPY = {
  zh: {
    title: "USB 数据线：直接进 RP2040",
    hint: "Micro-USB 口只用了四个脚。按「下一步」看每根线去了哪。",
    label: "Raspberry Pi Pico 的 USB 电路：Micro-USB 口 J1 的 D− 经 R13 27 Ω 接 RP2040 的 USB_DM，D+ 经 R12 27 Ω 接 USB_DP，两根线上各有测试点 TP2、TP3；VBUS 去电源和检测电路",
    diff: "90 Ω",
    vbusTo: "到 D1、R10",
    steps: [
      {
        name: "全块",
        note: <>Micro-USB 口 J1 用了四个脚：VBUS、D−、D+、GND。数据线直接进 RP2040：它自己就会 USB，不像 Uno 还要另放一颗 16U2 来翻译。</>,
      },
      {
        name: "VBUS 去了哪",
        note: <>VBUS 不进 RP2040，它去了前两块：经 D1 变成 VSYS 给整块板子供电，经 R10、R1 分压送到 GPIO24，告诉程序「插着 USB」。</>,
      },
      {
        name: "两只 27 Ω",
        note: (
          <>
            D+、D− 各串一只 27 Ω（R12、R13），这是 RP2040 要求的串联电阻，让线路的阻抗对得上、减少反射，见<Concept to="rf/transmission-lines">传输线与阻抗匹配</Concept>。Uno 的 16U2 前面同样位置是 22 Ω。
          </>
        ),
      },
      {
        name: "上拉在片内",
        note: <>USB 设备要在 D+ 上挂一只上拉电阻，电脑看到 D+ 被拉高，才知道插进来一个全速设备。RP2040 把它做在了芯片里，所以板上看不到。</>,
      },
      {
        name: "差分走线和测试点",
        note: (
          <>
            D+、D− 是一对<Concept to="mcu/buses-overview">差分信号</Concept>，板上按约 90 Ω 的差分阻抗并排走线。TP2、TP3 两个测试点接在 D−、D+ 上，加上 TP1 地，不用 USB 口也能从这里焊线引出 USB。
          </>
        ),
      },
    ],
  },
  en: {
    title: "USB data lines: straight into the RP2040",
    hint: "The Micro-USB port uses only four pins. Click “Next” to see where each line goes.",
    label: "Raspberry Pi Pico USB circuit: D− of Micro-USB port J1 goes through R13 27 Ω to the RP2040's USB_DM, and D+ through R12 27 Ω to USB_DP, with test points TP2 and TP3 on the two lines; VBUS goes to the power and sensing circuits",
    diff: "90 Ω",
    vbusTo: "to D1, R10",
    steps: [
      {
        name: "Whole block",
        note: <>Micro-USB port J1 uses four pins: VBUS, D−, D+ and GND. The data lines go straight into the RP2040: it speaks USB itself, unlike the Uno, which needs a separate 16U2 to translate.</>,
      },
      {
        name: "Where VBUS goes",
        note: <>VBUS doesn't go into the RP2040. It goes to the first two blocks: through D1 to become VSYS and power the whole board, and through the R10–R1 divider to GPIO24, telling the program “USB is plugged in”.</>,
      },
      {
        name: "Two 27 Ω resistors",
        note: (
          <>
            D+ and D− each have a 27 Ω resistor in series (R12, R13). The RP2040 calls for these series resistors: they match the line's impedance and cut down reflections; see <Concept to="rf/transmission-lines">Transmission lines and matching</Concept>. On the Uno, the 16U2 has 22 Ω in the same place.
          </>
        ),
      },
      {
        name: "The pull-up is on-chip",
        note: <>A USB device needs a pull-up resistor on D+: only when the computer sees D+ pulled high does it know a full-speed device has been plugged in. The RP2040 builds it into the chip, so you won't find it on the board.</>,
      },
      {
        name: "Differential pair and test points",
        note: (
          <>
            D+ and D− are a <Concept to="mcu/buses-overview">differential pair</Concept>, routed side by side on the board for about 90 Ω differential impedance. Test points TP2 and TP3 connect to D− and D+; with TP1 for ground, you can solder wires here and bring out USB without using the USB port.
          </>
        ),
      },
    ],
  },
}

const TAGS: string[][] = [[], ["vbus"], ["res"], ["chip"], ["diff", "tp"]]

export function PicoUsbWalk() {
  const t = useCopy(COPY)
  const j = chipPins(J1)
  const p = chipPins(MCU)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  return (
    <BlockWalk board="raspberry-pi-pico" id="usb" title={t.title} hint={t.hint} width={520} height={220} label={t.label} steps={steps}>
      <Layer tags={["vbus", "res", "chip", "diff", "tp"]}>
        <Chip {...J1} label="J1" sub="USB" />
        <Wire points={[j.GND, [140, 180]]} />
        <Ground x={140} y={180} />
      </Layer>
      <Layer tags={["vbus"]}>
        <Wire points={[j.VBUS, [150, 60]]} />
        <Port x={150} y={60} label={t.vbusTo} side="right" />
      </Layer>

      {/* ---------- D− and D+ through 27 Ω ---------- */}
      <Layer tags={["res", "diff", "tp"]}>
        <Wire points={[j["D−"], [220, 100]]} />
        <Wire points={[[280, 100], p.USB_DM]} />
        <Wire points={[j["D+"], [220, 140]]} />
        <Wire points={[[280, 140], p.USB_DP]} />
      </Layer>
      <Layer tags={["res"]}>
        <Resistor x={250} y={100} label="R13" value="27 Ω" />
        <Resistor x={250} y={140} label="R12" value="27 Ω" labelSide="bottom" />
      </Layer>
      <Layer tags={["diff"]}>
        <Label x={300} y={124} size={12} muted>
          {t.diff}
        </Label>
      </Layer>

      {/* ---------- test points ---------- */}
      <Layer tags={["tp"]}>
        <Junction x={320} y={100} />
        <Wire points={[[320, 100], [320, 70]]} />
        <Port x={320} y={70} label="TP2" side="top" />
        <Junction x={320} y={140} />
        <Wire points={[[320, 140], [320, 170]]} />
        <Port x={320} y={170} label="TP3" side="bottom" />
      </Layer>

      <Layer tags={["chip"]}>
        <Chip {...MCU} label="RP2040" />
      </Layer>
    </BlockWalk>
  )
}
