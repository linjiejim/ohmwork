import { Axes, Bar, Curve, Line, STROKE, Word, type ChapterArt } from "jim-learn/kit/art"
import { trace } from "@/lab/colors"
import { Bjt, Diode, Ground, Led, Port, Resistor, Wire } from "@/lab/schematic"
import { Circuit, Flow } from "./parts"

/** The silicon diode of the lesson's bench, in milliamps. The few nanoamps that leak backwards are nothing at this scale. */
const silicon = (v: number) => Math.max(0, 2.5e-6 * (Math.exp(v / 0.045) - 1))

/**
 * An N-channel MOSFET cut through: source and drain set into the body, the gate lying on an insulating layer. With a
 * voltage on the gate a channel forms under it.
 */
function Cut({ x, on }: { x: number; on?: boolean }) {
  return (
    <>
      <Bar x={x} y={88} w={128} h={64} r={6} tone="faint" />
      <Bar x={x + 10} y={88} w={30} h={26} r={4} tone="mid" />
      <Bar x={x + 88} y={88} w={30} h={26} r={4} tone="mid" />
      <Line d={`M${x + 25} 88V60M${x + 103} 88V60M${x + 64} 69V44`} tone="ink" width={STROKE.join} />
      <Bar x={x + 36} y={70} w={56} h={12} r={2} tone={on ? "ink" : "mid"} color={on ? trace.voltage : undefined} />
      <Bar x={x + 36} y={83} w={56} h={4} r={0} />
      {on && <Flow points={[[x + 103, 60], [x + 103, 92], [x + 25, 92], [x + 25, 60]]} gap={6} />}
      <Word x={x + 25} y={48} size={13} middle tone="mid">
        S
      </Word>
      <Word x={x + 103} y={48} size={13} middle tone="mid">
        D
      </Word>
      <Word x={x + 64} y={32} size={14} middle tone="mid" color={on ? trace.voltage : undefined}>
        {on ? "3.3 V" : "0 V"}
      </Word>
    </>
  )
}

export default {
  // a one-way valve: nothing backwards, nothing until about half a volt, then the current shoots up (−1 to 0.8 V, up to 25 mA)
  diodes: (
    <>
      <Axes x={174} y={20} w={0} h={126} />
      <Line d="M24 146H296" tone="soft" width={STROKE.join} />
      <Curve x={24} y={20} w={272} h={126} from={-1} to={0.81} steps={300} f={(v) => silicon(v) / 25} color={trace.current} />
      <Circuit>
        {[99, 224].map((x, i) => (
          <g key={x}>
            <Wire points={[[x - 38, 66], [x - 30, 66]]} />
            <Diode x={x} y={66} rot={i ? 0 : 180} />
            <Wire points={[[x + 30, 66], [x + 38, 66]]} />
          </g>
        ))}
      </Circuit>
      <Flow points={[[186, 66], [216, 66]]} />
      <Flow points={[[232, 66], [262, 66]]} />
      <Word x={158} y={30} size={14} middle>
        I
      </Word>
      <Word x={279} y={159} size={13} middle tone="mid">
        0.7 V
      </Word>
    </>
  ),

  // 5 V over a red LED and its resistor: the LED takes 2 V, the other 3 V fall on 300 Ω, and that sets the 10 mA
  "leds-zeners": (
    <>
      <Bar x={52} y={26} w={129} h={34} r={4} tone="ink" color={trace.voltage} />
      <Bar x={183} y={26} w={85} h={34} r={4} />
      <Word x={116} y={43} size={15} middle className="fill-background">
        3 V
      </Word>
      <Word x={225} y={43} size={15} middle>
        2 V
      </Word>
      <Line d="M52 68V112M182 68V112M268 68V112" tone="soft" dash />
      <Circuit>
        <Port x={32} y={118} />
        <Wire points={[[36, 118], [86, 118]]} />
        <Resistor x={116} y={118} />
        <Wire points={[[146, 118], [195, 118]]} />
        <Led x={225} y={118} color="red" brightness={1} />
        <Wire points={[[255, 118], [284, 118]]} />
        <Ground x={284} y={118} />
      </Circuit>
      <Word x={34} y={99} size={13} middle tone="mid">
        5 V
      </Word>
      <Word x={116} y={146} size={14} middle>
        300 Ω
      </Word>
    </>
  ),

  // a gain of 200: 0.1 mA into the base lets 20 mA through from collector to emitter (dots can't show 1 to 200, the figures do)
  bjt: (
    <>
      <Circuit scale={1.6}>
        <Bjt x={100} y={56.25} />
      </Circuit>
      <Circuit>
        <Wire points={[[28, 90], [112, 90]]} />
        <Wire points={[[182.4, 42], [182.4, 24], [292, 24]]} />
        <Wire points={[[182.4, 138], [182.4, 156], [292, 156]]} />
      </Circuit>
      <Flow points={[[28, 90], [128, 90]]} gap={24} />
      <Flow points={[[292, 24], [182.4, 24], [182.4, 62]]} gap={6} />
      <Flow points={[[182.4, 118], [182.4, 156], [292, 156]]} gap={6} />
      <Word x={70} y={70} size={15} middle color={trace.current}>
        0.1 mA
      </Word>
      <Word x={236} y={90} size={18} middle color={trace.current}>
        20 mA
      </Word>
    </>
  ),

  // no voltage on the gate, no channel; 3.3 V on it, and current runs from drain to source without touching the gate
  mosfet: (
    <>
      <Cut x={24} />
      <Cut x={168} on />
    </>
  ),
} satisfies ChapterArt
