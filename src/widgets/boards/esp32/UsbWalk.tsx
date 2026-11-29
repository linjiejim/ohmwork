import { BlockWalk, Concept, Layer } from "../kit"
import { Chip, Diode, Ground, Junction, Port, Rail, Resistor, Wire, chipPins, type ChipSpec } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * ESP32-DevKitC V4 USB-to-UART: the CP2102N. Canvas 560 × 370.
 *   ports at x 50 (labels left): VBUS y 40, D+ y 190, D− y 280; VBUS runs on to a port (210, 40) "→ D3"
 *   ESD diodes hang from each line at x 90 (cathode on the line): D6 40…100, D5 190…250, D4 280…340
 *   divider at x 150: VBUS (150, 40) → R25 40…100 → node (150, 100) → R26 100…160 → ground;
 *     node → U1 VBUS (221, 100); labels right of the resistors, above the node wire
 *   U1 box 235…365 × 70…310 (pitch 45, gaps for spacing): left VBUS 100, D+ 190, D− 280;
 *     right TXD 100, RXD 145, DTR 235, RTS 280 (pin ends x 379); top VDD (300, 56) → 3V3 rail
 *   TXD → R18 385…445 → port (470, 100); RXD ← R17 385…445 ← port (470, 145) (labels under it)
 *   DTR, RTS → ports (470, 235), (470, 280)
 */
const U1: ChipSpec = { x: 300, y: 190, w: 130, h: 240, left: ["VBUS", "", "D+", "", "D−"], right: ["TXD", "RXD", "", "DTR", "RTS"], top: ["VDD"], pitch: 45 }

const COPY = {
  zh: {
    title: "USB 转串口：一颗 CP2102N",
    hint: "ESP32 不会说 USB。按「下一步」看电脑的 USB 怎么变成串口，又多出了哪两根线。",
    label:
      "ESP32-DevKitC 的 USB 转串口电路：Micro USB 的 D+、D− 直接接到 CP2102N，三根线上各有一只 ESD 保护二极管；VBUS 经 22.1 kΩ 和 47.5 kΩ 分压后送到 CP2102N 的 VBUS 脚；CP2102N 由 3.3 V 供电，它的 TXD、RXD 经 0 Ω 电阻接 ESP32 的 RXD0、TXD0，DTR 和 RTS 去自动下载电路",
    toD3: "→ D3",
    rxd0: "→ RXD0",
    txd0: "← TXD0",
    auto: "→ 自动下载",
    steps: [
      {
        name: "全块",
        note: (
          <>
            ESP32 和 328P 一样，自己不会 USB。板上这颗 U1 CP2102N 专门把电脑的 USB 翻译成<Concept to="mcu/uart">串口</Concept>，和 Uno 上的 16U2 是一个角色。它是现成的专用芯片，不用另写固件。
          </>
        ),
      },
      {
        name: "USB 进来",
        note: (
          <>
            D+、D− 直接进 U1，中间没有串电阻：CP2102N 把这部分做在了芯片里。三根线上各挂一只 ESD 保护二极管（D4、D5、D6，LESD5D5.0），手指上的静电先从它们泄到地，见<Concept to="components/switches-relays">保护元件</Concept>。
          </>
        ),
      },
      {
        name: "用 3.3 V 供电",
        note: (
          <>
            U1 的 VDD 接在板上的 3.3 V，不吃 USB 的 5 V，所以它和 ESP32 的电平一样，串口线可以直接连。它还得知道 USB 线插没插：R25 22.1 kΩ 和 R26 47.5 kΩ 把 VBUS 的 5 V <Concept to="basics/voltage-divider">分压</Concept>成约 3.4 V，和它自己的电源差不多高，再送进 VBUS 脚。
          </>
        ),
      },
      {
        name: "两根串口线",
        note: (
          <>
            U1 的 TXD 经 R18 接 ESP32 的 RXD0（IO3），RXD 经 R17 接 TXD0（IO1）。两只都是 0 Ω，相当于一段导线，只是留了个能拆的位置。排针上的 TX、RX 就是这两根线，没有 Uno 那样的 1 kΩ 隔着：外接一个串口模块，它会和 U1 直接顶牛。
          </>
        ),
      },
      {
        name: "DTR 和 RTS",
        note: (
          <>
            U1 还有两根控制线 DTR 和 RTS，电脑上的软件随时能改它们。它们是<strong>低有效</strong>：软件里设成「有效」（True），引脚是 0 V。Uno 只用了 DTR 一根，这里两根都接到下一节的自动下载电路。
          </>
        ),
      },
    ],
  },
  en: {
    title: "USB-to-serial: a CP2102N",
    hint: "The ESP32 doesn't speak USB. Click “Next” to see how the computer's USB becomes serial, and which two extra lines come with it.",
    label:
      "The ESP32-DevKitC's USB-to-serial circuit: the Micro USB's D+ and D− go straight to a CP2102N, with an ESD protection diode on each of the three lines; VBUS goes through a 22.1 kΩ and 47.5 kΩ divider to the CP2102N's VBUS pin; the CP2102N runs on 3.3 V, its TXD and RXD go through 0 Ω resistors to the ESP32's RXD0 and TXD0, and DTR and RTS go to the auto-program circuit",
    toD3: "→ D3",
    rxd0: "→ RXD0",
    txd0: "← TXD0",
    auto: "→ Q1, Q2",
    steps: [
      {
        name: "Whole block",
        note: (
          <>
            Like the 328P, the ESP32 doesn't speak USB itself. U1, a CP2102N, translates the computer's USB into <Concept to="mcu/uart">serial</Concept>, the same role the 16U2 plays on the Uno. It's a ready-made dedicated chip, so there's no firmware to write for it.
          </>
        ),
      },
      {
        name: "USB comes in",
        note: (
          <>
            D+ and D− go straight into U1 with no series resistors: the CP2102N has that part built in. Each of the three lines has an ESD protection diode (D4, D5, D6, LESD5D5.0) that drains the static from your fingers to ground first; see <Concept to="components/switches-relays">protection parts</Concept>.
          </>
        ),
      },
      {
        name: "Runs on 3.3 V",
        note: (
          <>
            U1's VDD connects to the board's 3.3 V, not USB's 5 V, so its logic levels match the ESP32's and the serial lines can connect directly. It also needs to know whether a USB cable is plugged in: R25 22.1 kΩ and R26 47.5 kΩ <Concept to="basics/voltage-divider">divide</Concept> VBUS's 5 V down to about 3.4 V, close to its own supply, before it goes into the VBUS pin.
          </>
        ),
      },
      {
        name: "Two serial lines",
        note: (
          <>
            U1's TXD goes through R18 to the ESP32's RXD0 (IO3), and RXD through R17 to TXD0 (IO1). Both are 0 Ω, as good as a piece of wire; they just leave a spot where the link can be removed. The TX and RX pins on the header are these two lines, with no 1 kΩ in between as on the Uno: connect an external serial module and it fights U1 head-on.
          </>
        ),
      },
      {
        name: "DTR and RTS",
        note: (
          <>
            U1 has two more control lines, DTR and RTS, which software on the computer can change at any time. They're <strong>active low</strong>: set one “active” (True) in software and the pin goes to 0 V. The Uno uses only DTR; here both go to Q1 and Q2, the auto-program circuit in the next section.
          </>
        ),
      },
    ],
  },
}

const TAGS: string[][] = [[], ["usb", "esd", "chip"], ["supply", "vbus", "chip"], ["serial", "chip"], ["ctrl", "chip"]]

export function Esp32UsbWalk() {
  const t = useCopy(COPY)
  const u1 = chipPins(U1)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  return (
    <BlockWalk board="esp32-devkitc" id="usb" title={t.title} hint={t.hint} width={560} height={370} label={t.label} steps={steps}>
      {/* ---------- the three USB lines ---------- */}
      <Layer tags={["usb", "vbus"]}>
        <Port x={50} y={40} label="VBUS" side="left" />
        <Wire points={[[50, 40], [210, 40]]} />
        <Port x={210} y={40} label={t.toD3} side="right" />
      </Layer>
      <Layer tags={["usb"]}>
        <Port x={50} y={190} label="D+" side="left" />
        <Wire points={[[50, 190], u1["D+"]]} />
        <Port x={50} y={280} label="D−" side="left" />
        <Wire points={[[50, 280], u1["D−"]]} />
      </Layer>

      {/* ---------- ESD: D6 on VBUS, D5 on D+, D4 on D− ---------- */}
      <Layer tags={["esd"]}>
        {(
          [
            [40, "D6"],
            [190, "D5"],
            [280, "D4"],
          ] as const
        ).map(([y, name]) => (
          <g key={name}>
            <Junction x={90} y={y} />
            <Diode x={90} y={y + 30} rot={270} variant="zener" label={name} />
            <Ground x={90} y={y + 60} />
          </g>
        ))}
      </Layer>

      {/* ---------- VBUS sense divider ---------- */}
      <Layer tags={["vbus"]}>
        <Junction x={150} y={40} />
        <Resistor x={150} y={70} rot={90} label="R25" value="22.1 kΩ" />
        <Junction x={150} y={100} />
        <Resistor x={150} y={130} rot={90} label="R26" value="47.5 kΩ" />
        <Ground x={150} y={160} />
        <Wire points={[[150, 100], u1.VBUS]} />
      </Layer>

      {/* ---------- U1 and its 3.3 V supply ---------- */}
      <Layer tags={["chip"]}>
        <Chip {...U1} label="U1" sub="CP2102N" />
      </Layer>
      <Layer tags={["supply"]}>
        <Rail x={u1.VDD[0]} y={u1.VDD[1]} label="3V3" />
      </Layer>

      {/* ---------- serial: 0 Ω links to the ESP32 ---------- */}
      <Layer tags={["serial"]}>
        <Wire points={[u1.TXD, [385, 100]]} />
        <Resistor x={415} y={100} label="R18" value="0 Ω" />
        <Wire points={[[445, 100], [470, 100]]} />
        <Port x={470} y={100} label={t.rxd0} side="right" />
        <Wire points={[u1.RXD, [385, 145]]} />
        <Resistor x={415} y={145} label="R17" value="0 Ω" labelSide="bottom" />
        <Wire points={[[445, 145], [470, 145]]} />
        <Port x={470} y={145} label={t.txd0} side="right" />
      </Layer>

      {/* ---------- DTR, RTS → auto-program ---------- */}
      <Layer tags={["ctrl"]}>
        <Wire points={[u1.DTR, [470, 235]]} />
        <Port x={470} y={235} label={t.auto} side="right" />
        <Wire points={[u1.RTS, [470, 280]]} />
        <Port x={470} y={280} label={t.auto} side="right" />
      </Layer>
    </BlockWalk>
  )
}
