import { BlockWalk, Concept, Layer } from "../kit"
import { Capacitor, Chip, Diode, Ground, Junction, Led, Port, Resistor, Wire, chipPins, type ChipSpec } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * ESP32-DevKitC V4 power: VBUS → D3 → EXT_5V → AMS1117 → VDD33. Canvas 560 × 210.
 *   row y 60: VBUS port (30) → D3 70…130 → EXT_5V → U2 IN (241); U2 box 255…385 × 22…98 (wide and tall enough
 *     that IN, OUT and GND clear the part number); OUT (399) → module port (520)
 *   EXT_5V: LED branch at x 150 (R2 60…120, D1 120…180, ground; labels left), C1 at x 185 (labels right, clear of U2's box),
 *     5V header port up at (225, 30)
 *   VDD33: C3 at x 420 (labels right), 3V3 header port up at (480, 30)
 */
const U2: ChipSpec = { x: 320, y: 60, w: 130, h: 76, left: ["IN"], right: ["OUT"], bottom: ["GND"] }

const COPY = {
  zh: {
    title: "电源：一路 5 V 变 3.3 V",
    hint: "只有一个 USB 口进电。按「下一步」看它经过哪几样东西，排针上的 5V、3V3 又接在哪。",
    label:
      "ESP32-DevKitC 的电源电路：USB 的 VBUS 经肖特基二极管 D3 到 EXT_5V，EXT_5V 引到排针 5V 脚并点亮经 2 kΩ 限流的红色电源灯，AMS1117-3.3 把 EXT_5V 降成 3.3 V，引到排针 3V3 脚并给模组供电，输入输出各有一只 22 μF 电容",
    pin5: "5V 脚",
    pin3: "3V3 脚",
    module: "模组",
    red: "红灯",
    steps: [
      {
        name: "全块",
        note: <>USB 的 5 V 先过一只二极管，再由一颗线性稳压器降成 3.3 V，给 CP2102N 和模组用。比 Uno 简单：只有一个电源入口，不用自动切换。</>,
      },
      {
        name: "D3",
        note: (
          <>
            VBUS 先过 D3 BAT760，一只<Concept to="semiconductors/diodes">肖特基二极管</Concept>，压降比普通二极管小。它后面这段叫 EXT_5V，直接引到排针的 5V 脚，所以 5V 脚比 USB 的 5 V 低一点。从 5V 脚供电时，D3 挡着，电不会倒灌进电脑的 USB 口。
          </>
        ),
      },
      {
        name: "AMS1117",
        note: (
          <>
            U2 AMS1117-3.3 是<Concept to="power/linear-regulators">线性稳压器</Concept>，把 EXT_5V 降成 3.3 V，原图上这条线叫 VDD33。输入输出各一只 22 μF。它的输入要比输出高 1.1 V 左右，也就是 4.4 V 以上才稳得住。模组发 Wi-Fi 时电流一下能到约 380 mA，乐鑫要求电源至少给得出 0.5 A。
          </>
        ),
      },
      {
        name: "红色电源灯",
        note: (
          <>
            D1 红灯经 R2 2 kΩ 接在 EXT_5V 上，见<Concept to="semiconductors/leds-zeners">LED 的限流电阻</Concept>。它看的是 5 V 那一段：只从 3V3 脚给板子供电，板子照常跑，红灯却不亮。
          </>
        ),
      },
      {
        name: "三选一",
        note: <>板子有三个供电入口：USB 口、排针的 5V 脚、排针的 3V3 脚。官方说明写得很清楚，一次只能用一个，同时接两个，板子或电源可能损坏。比如 USB 插着又往 3V3 脚送电，两个电源会在 VDD33 上顶牛。</>,
      },
    ],
  },
}

const TAGS: string[][] = [[], ["in", "5v"], ["ldo", "5v", "mod"], ["led", "5v"], ["in", "5v", "3v3"]]

export function Esp32PowerWalk() {
  const t = useCopy(COPY)
  const u2 = chipPins(U2)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  return (
    <BlockWalk board="esp32-devkitc" id="power" title={t.title} hint={t.hint} width={560} height={210} label={t.label} steps={steps}>
      {/* ---------- VBUS → D3 ---------- */}
      <Layer tags={["in"]}>
        <Port x={30} y={60} label="VBUS" side="top" />
        <Wire points={[[30, 60], [70, 60]]} />
        <Diode x={100} y={60} variant="schottky" label="D3" value="BAT760" />
      </Layer>

      {/* ---------- EXT_5V: C1, the 5V pin, U2's input ---------- */}
      <Layer tags={["5v", "ldo"]}>
        <Wire points={[[130, 60], u2.IN]} />
      </Layer>
      <Layer tags={["5v"]}>
        <Junction x={150} y={60} />
        <Junction x={185} y={60} />
        <Capacitor x={185} y={90} rot={90} label="C1" value="22 μF" />
        <Ground x={185} y={120} />
      </Layer>
      <Layer tags={["5v", "3v3"]}>
        <Junction x={225} y={60} />
        <Wire points={[[225, 60], [225, 30]]} />
        <Port x={225} y={30} label={t.pin5} side="top" />
      </Layer>

      {/* ---------- power LED ---------- */}
      <Layer tags={["led"]}>
        <Resistor x={150} y={90} rot={90} label="R2" value="2 kΩ" labelSide="left" />
        <Led x={150} y={150} rot={90} color="red" brightness={0.7} label="D1" value={t.red} labelSide="left" />
        <Ground x={150} y={180} />
      </Layer>

      {/* ---------- U2 AMS1117-3.3 → VDD33 ---------- */}
      <Layer tags={["ldo"]}>
        <Chip {...U2} label="U2" sub="AMS1117" />
        <Ground x={u2.GND[0]} y={u2.GND[1]} />
        <Wire points={[u2.OUT, [480, 60]]} />
        <Junction x={420} y={60} />
        <Capacitor x={420} y={90} rot={90} label="C3" value="22 μF" />
        <Ground x={420} y={120} />
      </Layer>
      <Layer tags={["3v3", "ldo"]}>
        <Junction x={480} y={60} />
        <Wire points={[[480, 60], [480, 30]]} />
        <Port x={480} y={30} label={t.pin3} side="top" />
      </Layer>
      <Layer tags={["mod", "ldo"]}>
        <Wire points={[[480, 60], [520, 60]]} />
        <Port x={520} y={60} label={t.module} side="right" />
      </Layer>
    </BlockWalk>
  )
}
