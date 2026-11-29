import { BlockWalk, Concept, Layer } from "../kit"
import { Capacitor, Chip, Diode, Ground, Junction, Label, Rail, Resistor, Switch, Wire, chipPins, type ChipSpec } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * UNO auto-reset. Canvas 520 × 230.
 *   U3 16U2 box 26…126 × 70…150, DTR pin (140, 110) → C5 170…230 → RESET-EN 230…270 → RESET node → ZU4 RESET (421, 110)
 *   D2 at (300, 60) rot 270: anode (300, 90) → node, cathode (300, 30) → +5V
 *   reset button at (340, 150) rot 90: (340, 120) … (340, 180) → ground; node joins at (340, 110)
 *   RN1D at (380, 60) rot 90: (380, 30) +5V … (380, 90) → node
 *   ZU4 328P box 435…545 × 80…180, RESET on its upper pin so the name sits clear of it; RN1D's labels sit between
 */
const U3: ChipSpec = { x: 76, y: 110, w: 100, h: 80, right: ["DTR"] }
const ZU4: ChipSpec = { x: 490, y: 130, w: 110, h: 100, left: ["RESET", ""], pitch: 40 }

const COPY = {
  zh: {
    title: "自动复位：一只 100 nF 电容",
    hint: "电脑一打开串口，328P 就复位一次。按「下一步」看是怎么做到的。",
    label: "Arduino Uno 自动复位电路：16U2 的 DTR 经 100 nF 电容和 RESET-EN 跳线接到 328P 的 RESET，RESET 由 10 kΩ 上拉到 5 V，并有钳位二极管 D2 和复位键",
    steps: [
      { name: "全块", note: <>往 328P 里下载程序，先得让它复位，进入开机那一小段 bootloader。Uno 不用你去按复位键：电脑打开串口时，16U2 把 DTR 拉低，这个跳变经过一只电容送到 328P 的 RESET 脚。</> },
      {
        name: "DTR 落下",
        note: (
          <>
            C5 100 nF 挡住直流，只放「变化」过去。DTR 从 5 V 跳到 0 的那一刻，<Concept to="components/capacitors">电容</Concept>两端的电压来不及变，RESET 被一起拽到 0 V 附近，328P 复位。
          </>
        ),
      },
      {
        name: "自己回来",
        note: (
          <>
            RN1D 10 kΩ 把 RESET 往 5 V 拉，同时给 C5 充电，<Concept to="components/capacitors">时间常数</Concept> 10 kΩ × 100 nF = 1 ms。几毫秒后 RESET 回到高电平，328P 从 bootloader 开始跑，等着接收程序。DTR 一直保持低也没关系：电容只传变化。
          </>
        ),
      },
      {
        name: "D2 钳位",
        note: (
          <>
            关串口时 DTR 从 0 跳回 5 V，同样的道理会把 RESET 推到 5 V 以上，最高接近 10 V。D2 把它钳在 5 V 加一个<Concept to="semiconductors/diodes">二极管</Concept>压降，护住 RESET 脚。
          </>
        ),
      },
      {
        name: "复位键和 RESET-EN",
        note: (
          <>
            复位键直接把 RESET 接地，和电容那一路并联，谁先拉低都行。RESET-EN 是板上一段可以割断的走线：割断以后，打开串口监视器不会再让程序从头跑，以后想恢复，把两个焊盘焊上即可。
          </>
        ),
      },
    ],
  },
  en: {
    title: "Auto-reset: one 100 nF capacitor",
    hint: "Every time the computer opens the serial port, the 328P resets. Click “Next” to see how.",
    label: "The Arduino Uno's auto-reset circuit: the 16U2's DTR goes through a 100 nF capacitor and the RESET-EN jumper to the 328P's RESET, which is pulled up to 5 V by 10 kΩ and has a clamp diode D2 and a reset button",
    steps: [
      { name: "Whole block", note: <>To upload a program to the 328P, you first have to reset it so it enters the short bootloader that runs at start-up. The Uno doesn't make you press the reset button: when the computer opens the serial port, the 16U2 pulls DTR low, and that edge passes through a capacitor to the 328P's RESET pin.</> },
      {
        name: "DTR falls",
        note: (
          <>
            C5, 100 nF, blocks DC and lets only “changes” through. The moment DTR jumps from 5 V to 0, the voltage across the <Concept to="components/capacitors">capacitor</Concept> can't change that fast, so RESET is dragged down near 0 V along with it, and the 328P resets.
          </>
        ),
      },
      {
        name: "It comes back on its own",
        note: (
          <>
            RN1D, 10 kΩ, pulls RESET toward 5 V while charging C5, with a <Concept to="components/capacitors">time constant</Concept> of 10 kΩ × 100 nF = 1 ms. A few milliseconds later RESET is high again, and the 328P starts in the bootloader, waiting to receive a program. It doesn't matter if DTR stays low: the capacitor passes only changes.
          </>
        ),
      },
      {
        name: "D2 clamps",
        note: (
          <>
            When the serial port closes, DTR jumps from 0 back to 5 V, which by the same token pushes RESET above 5 V, up to nearly 10 V. D2 clamps it at 5 V plus one <Concept to="semiconductors/diodes">diode</Concept> drop, protecting the RESET pin.
          </>
        ),
      },
      {
        name: "Reset button and RESET-EN",
        note: (
          <>
            The reset button connects RESET straight to ground, in parallel with the capacitor path; whichever pulls it low first does the job. RESET-EN is a trace on the board that you can cut: once it's cut, opening the serial monitor no longer restarts the program, and to undo it later, solder the two pads together.
          </>
        ),
      },
    ],
  },
}

const TAGS: string[][] = [[], ["dtr", "cap", "mcu"], ["pull", "cap", "mcu"], ["clamp"], ["button", "jumper"]]

export function UnoResetWalk() {
  const t = useCopy(COPY)
  const u3 = chipPins(U3)
  const zu4 = chipPins(ZU4)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  return (
    <BlockWalk board="arduino-uno" id="reset" title={t.title} hint={t.hint} width={560} height={230} label={t.label} steps={steps}>
      <Layer tags={["dtr"]}>
        <Chip {...U3} label="U3" sub="16U2" />
        <Wire points={[u3.DTR, [170, 110]]} />
      </Layer>
      <Layer tags={["cap"]}>
        <Capacitor x={200} y={110} label="C5" value="100 nF" />
      </Layer>
      <Layer tags={["jumper"]}>
        <Wire points={[[230, 110], [270, 110]]} />
        <Label x={250} y={130} size={12} muted>
          RESET-EN
        </Label>
      </Layer>
      <Layer tags={["mcu", "pull", "clamp", "button", "jumper", "cap"]}>
        <Wire points={[[270, 110], zu4.RESET]} />
        <Junction x={300} y={110} />
        <Junction x={340} y={110} />
        <Junction x={380} y={110} />
      </Layer>
      <Layer tags={["clamp"]}>
        <Diode x={300} y={60} rot={270} label="D2" labelSide="left" />
        <Wire points={[[300, 90], [300, 110]]} />
        <Rail x={300} y={30} label="+5V" />
      </Layer>
      <Layer tags={["button"]}>
        <Wire points={[[340, 110], [340, 120]]} />
        <Switch x={340} y={150} rot={90} labelSide="left" />
        <Ground x={340} y={180} />
      </Layer>
      <Layer tags={["pull"]}>
        <Resistor x={380} y={60} rot={90} label="RN1D" value="10 kΩ" labelSide="right" />
        <Wire points={[[380, 90], [380, 110]]} />
        <Rail x={380} y={30} label="+5V" />
      </Layer>
      <Layer tags={["mcu"]}>
        <Chip {...ZU4} label="ZU4" sub="328P" />
      </Layer>
    </BlockWalk>
  )
}
