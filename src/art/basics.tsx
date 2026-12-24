import { Axes, Bar, Curve, Dot, Line, Word, type ChapterArt } from "jim-learn/kit/art"
import { trace } from "@/lab/colors"
import { Battery, Ground, Junction, Port, Resistor, Wire } from "@/lab/schematic"
import { Circuit, Flow } from "./parts"

/** The loop, from the battery's + round to the resistor, and from there back to its −. */
const OUT = [[64, 60], [64, 26], [256, 26], [256, 60]] as const
const BACK = [[256, 120], [256, 154], [64, 154], [64, 120]] as const

/** Watts in 100 Ω at `v` volts, as a share of the chart's height (1.12 W). */
const heat = (v: number) => (v * v) / 100 / 1.12

export default {
  // a battery pushes, a resistor resists, and the current runs the whole closed loop
  "voltage-current-resistance": (
    <>
      <Circuit>
        <Wire points={OUT} />
        <Wire points={BACK} />
        <Battery x={64} y={90} rot={90} />
        <Resistor x={256} y={90} rot={90} />
      </Circuit>
      <Flow points={OUT} />
      <Flow points={BACK} />
    </>
  ),

  // 100 Ω and 300 Ω on the same axes: a straight line through the origin, steeper when the resistance is smaller
  "ohms-law": (
    <>
      <Axes x={56} y={24} w={216} h={124} />
      <Curve x={56} y={24} w={216} h={124} f={(v) => (v * 0.9) / 3} tone="mid" />
      <Line d="M200 65.6V148M56 65.6H200" tone="soft" dash />
      <Curve x={56} y={24} w={216} h={124} f={(v) => v * 0.997} color={trace.current} />
      <Dot x={200} y={65.6} r={6} color={trace.current} tone="ink" />
      <Word x={40} y={34} size={14} middle>
        I
      </Word>
      <Word x={280} y={153} size={14}>
        V
      </Word>
    </>
  ),

  // P = V² / R at 100 Ω: twice the voltage, four times the power
  "power-energy": (
    <>
      <Axes x={56} y={20} w={216} h={128} />
      <Curve x={56} y={20} w={216} h={128} to={10.5} f={heat} color={trace.power} area />
      {[5, 10].map((v) => {
        const [x, y] = [56 + (216 * v) / 10.5, 148 - 128 * heat(v)]
        return (
          <g key={v}>
            <Line d={`M${x} ${y}V148`} tone="soft" dash />
            <Dot x={x} y={y} r={6} color={trace.power} tone="ink" />
            <Word x={x - 12} y={y - 9} size={14} end>
              {v === 5 ? "0.25 W" : "1 W"}
            </Word>
            <Word x={x} y={158} size={13} middle tone="mid">
              {v} V
            </Word>
          </g>
        )
      })}
    </>
  ),

  // two equal resistors on the same voltage: in a row the current is V / 2R, side by side each takes V / R and the
  // trunk carries both; the dots stand 24, 12 and 6 apart to match
  "series-parallel": (
    <>
      <Circuit>
        <Wire points={[[28, 40], [80, 40]]} />
        <Resistor x={110} y={40} />
        <Wire points={[[140, 40], [180, 40]]} />
        <Resistor x={210} y={40} />
        <Wire points={[[240, 40], [292, 40]]} />
        <Wire points={[[28, 118], [96, 118]]} />
        <Wire points={[[130, 94], [96, 94], [96, 142], [130, 142]]} />
        <Resistor x={160} y={94} />
        <Resistor x={160} y={142} />
        <Wire points={[[190, 94], [224, 94], [224, 142], [190, 142]]} />
        <Wire points={[[224, 118], [292, 118]]} />
      </Circuit>
      <Flow points={[[28, 40], [80, 40]]} gap={24} />
      <Flow points={[[140, 40], [180, 40]]} gap={24} />
      <Flow points={[[240, 40], [292, 40]]} gap={24} />
      <Flow points={[[28, 118], [96, 118]]} gap={6} />
      <Flow points={[[96, 118], [96, 94], [130, 94]]} />
      <Flow points={[[96, 118], [96, 142], [130, 142]]} />
      <Flow points={[[190, 94], [224, 94], [224, 118]]} />
      <Flow points={[[190, 142], [224, 142], [224, 118]]} />
      <Flow points={[[224, 118], [292, 118]]} gap={6} />
    </>
  ),

  // 10 kΩ over 20 kΩ on 5 V: the middle sits at two thirds, 3.33 V
  "voltage-divider": (
    <>
      <Circuit>
        <Wire points={[[84, 18], [84, 22]]} />
        <Resistor x={84} y={52} rot={90} />
        <Wire points={[[84, 82], [84, 90]]} />
        <Resistor x={84} y={120} rot={90} />
        <Ground x={84} y={148} />
        <Wire points={[[84, 86], [146, 86]]} />
        <Junction x={84} y={86} />
        <Port x={146} y={86} />
      </Circuit>
      <Word x={66} y={52} size={13} end middle tone="mid">
        10 kΩ
      </Word>
      <Word x={66} y={120} size={13} end middle tone="mid">
        20 kΩ
      </Word>
      <Bar x={196} y={24} w={34} h={126} r={4} />
      <Bar x={196} y={66} w={34} h={84} r={4} tone="ink" color={trace.voltage} />
      <Line d="M150 86C172 86 172 66 192 66" color={trace.voltage} width={1.75} dash />
      <Word x={240} y={34} size={14} tone="mid">
        5 V
      </Word>
      <Word x={240} y={71} size={14} color={trace.voltage}>
        3.33 V
      </Word>
    </>
  ),
} satisfies ChapterArt
