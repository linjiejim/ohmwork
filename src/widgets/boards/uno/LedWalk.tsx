import { BlockWalk, Concept, Layer } from "../kit"
import { Ground, Junction, Led, OpAmp, Port, Resistor, Wire } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * UNO "L" LED. Canvas 420 × 190.
 *   D13 port (40, 80) → U5B + (130, 80); U5B plus on top at (170, 94), − (130, 108), out (214, 94)
 *   feedback: out → (230, 94) junction → (230, 150) → (110, 150) → (110, 108) → −
 *   (230, 94) → RN2A 250…310 → (340, 94) → LED L vertical (340, 94)…(340, 154) → ground
 */
const COPY = {
  zh: {
    title: "L 灯：运放的另一半",
    hint: "D13 上那颗 L 灯，中间隔着一个运放。按「下一步」看为什么。",
    label: "Arduino Uno 的 L 灯电路：D13 接运放 U5B 的同相输入端，U5B 接成电压跟随器，输出经 1 kΩ 电阻点亮 LED",
    d13: "D13 / SCK",
    steps: [
      { name: "全块", note: <>板上标着 L 的那颗灯接在 D13 上，可它并不直接挂在引脚上：中间是 LMV358 的另一半 U5B，前面电源切换用掉了一半，这一半没闲着。</> },
      {
        name: "电压跟随器",
        note: <>U5B 的输出直接接回自己的反相输入端，这叫<Concept to="analog/opamp-circuits">电压跟随器</Concept>：输出电压等于输入电压，D13 高，输出就高，经 RN2A 1 kΩ 点亮 L 灯。</>,
      },
      {
        name: "为什么隔一下",
        note: <>运放的输入端几乎不取电流。D13 同时是 SPI 的时钟线 SCK，直接挂一颗 LED 和 1 kΩ，会给时钟线加上几毫安的负载、拖慢边沿；隔一个跟随器，SPI 就感觉不到这颗灯了。见<Concept to="mcu/spi">SPI 总线</Concept>。</>,
      },
      {
        name: "D13 悬空时",
        note: <>D13 上没有下拉电阻。程序没把它设成输出时，引脚悬空，跟随器的输出跟着一起飘，L 灯可能微微亮着，这不是坏了。</>,
      },
    ],
  },
  en: {
    title: "The L LED: the other half of the op-amp",
    hint: "The L LED on D13 has an op-amp in between. Click “Next” to see why.",
    label: "The Arduino Uno's L LED circuit: D13 goes to the non-inverting input of op-amp U5B, wired as a voltage follower, whose output lights the LED through a 1 kΩ resistor",
    d13: "D13 / SCK",
    steps: [
      { name: "Whole block", note: <>The LED marked L on the board is on D13, but it doesn't hang directly off the pin: in between is U5B, the other half of the LMV358. The power switchover used one half, and this half isn't idle either.</> },
      {
        name: "Voltage follower",
        note: <>U5B's output connects straight back to its own inverting input, which makes it a <Concept to="analog/opamp-circuits">voltage follower</Concept>: the output voltage equals the input voltage. When D13 is high the output is high, lighting the L LED through RN2A, 1 kΩ.</>,
      },
      {
        name: "Why the buffer",
        note: <>An op-amp's input draws almost no current. D13 is also SCK, the SPI clock line; an LED and 1 kΩ hung directly on it would load the clock with a few milliamps and slow its edges. With a follower in between, SPI doesn't notice the LED at all. See <Concept to="mcu/spi">The SPI bus</Concept>.</>,
      },
      {
        name: "When D13 floats",
        note: <>There's no pull-down on D13. When the program hasn't made it an output, the pin floats, the follower's output floats along with it, and the L LED may glow faintly. That doesn't mean it's broken.</>,
      },
    ],
  },
}

const TAGS: string[][] = [[], ["amp", "led"], ["in", "amp"], ["in", "amp", "led"]]

export function UnoLedWalk() {
  const t = useCopy(COPY)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  return (
    <BlockWalk board="arduino-uno" id="led" title={t.title} hint={t.hint} width={420} height={190} label={t.label} steps={steps}>
      <Layer tags={["in"]}>
        <Port x={40} y={80} label={t.d13} side="top" />
        <Wire points={[[40, 80], [130, 80]]} />
      </Layer>
      <Layer tags={["amp"]}>
        <OpAmp x={170} y={94} plusOnTop label="U5B" value="LMV358" labelSide="top" />
        <Wire points={[[214, 94], [240, 94]]} />
        <Junction x={230} y={94} />
        <Wire points={[[230, 94], [230, 150], [110, 150], [110, 108], [130, 108]]} />
      </Layer>
      <Layer tags={["led"]}>
        <Resistor x={270} y={94} label="RN2A" value="1 kΩ" />
        <Wire points={[[300, 94], [340, 94]]} />
        <Led x={340} y={124} rot={90} color="amber" brightness={0.8} label="L" />
        <Ground x={340} y={154} />
      </Layer>
    </BlockWalk>
  )
}
