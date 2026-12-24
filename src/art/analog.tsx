import { Axes, Curve, Dot, Line, STROKE, Word, type ChapterArt } from "jim-learn/kit/art"
import { trace } from "@/lab/colors"
import { Ground, Junction, OpAmp, Port, Resistor, Wire } from "@/lab/schematic"
import { Circuit, Sub } from "./parts"

const { sin, exp, LN2, PI } = Math

/** The lesson's common-emitter stage: 12 V over 4.7 kΩ + 470 Ω, idling at 1.17 mA. Heights in shares of 2.32 mA. */
const IDLE = 1.17 / 2.32

/** The lesson's 555 (10 kΩ, 68 kΩ): its capacitor charges through both resistors, discharges through one. One period is 146. */
const RISE = 78
const FALL = 68
const between = (t: number) => {
  const at = t % (RISE + FALL)
  return at < RISE ? 1 - (2 / 3) * exp((-LN2 * at) / RISE) : (2 / 3) * exp((-LN2 * (at - RISE)) / FALL)
}

export default {
  // negative feedback: the output drives the − input until it sits at the same voltage as the + input
  "opamp-basics": (
    <>
      <Circuit scale={1.5}>
        <OpAmp x={106} y={68} />
        {/* over the op-amp's own leads, up to its body */}
        <Wire points={[[20, 82], [81.4, 82]]} color={trace.voltage} />
        <Wire points={[[134.6, 68], [190, 68]]} color={trace.voltage} />
        <Wire points={[[160, 68], [160, 24], [50, 24], [50, 54], [81.4, 54]]} color={trace.voltage} />
        <Junction x={160} y={68} color={trace.voltage} />
        <Port x={17} y={82} color={trace.voltage} />
        <Port x={193} y={68} color={trace.voltage} />
      </Circuit>
      <Word x={46} y={148} size={15} middle color={trace.voltage}>
        2.5 V
      </Word>
      <Word x={272} y={128} size={15} middle color={trace.voltage}>
        2.5 V
      </Word>
    </>
  ),

  // two resistors set the gain: 47 kΩ over 10 kΩ, so what comes out is 4.7 times as tall and upside down
  "opamp-circuits": (
    <>
      <Curve x={24} y={83.4} w={44} h={17.2} f={(t) => 0.5 + 0.5 * sin(2 * PI * t)} color={trace.voltage} />
      <Curve x={246} y={66} w={44} h={81} f={(t) => 0.5 - 0.5 * sin(2 * PI * t)} color={trace.voltage} />
      <Circuit>
        <Resistor x={106} y={92} />
        <Wire points={[[136, 92], [146, 92]]} />
        <OpAmp x={186} y={106} />
        <Wire points={[[138, 92], [138, 40], [150, 40]]} />
        <Resistor x={180} y={40} />
        <Wire points={[[210, 40], [232, 40], [232, 106]]} />
        <Wire points={[[146, 120], [138, 120], [138, 130]]} />
        <Ground x={138} y={130} />
        <Junction x={138} y={92} />
        <Junction x={232} y={106} />
      </Circuit>
      <Word x={106} y={76} size={13} middle tone="mid">
        10 kΩ
      </Word>
      <Word x={180} y={24} size={13} middle tone="mid">
        47 kΩ
      </Word>
    </>
  ),

  // the load line from cutoff to saturation: idling halfway up leaves the signal as much room above as below
  "transistor-amplifier": (
    <>
      <Axes x={40} y={26} w={118} h={122} />
      <Line d="M40 26L158 148" tone="ink" width={STROKE.join} />
      <Line d="M40 26H296M158 148H296" tone="soft" dash />
      <Line d={`M${158 - 118 * IDLE} ${148 - 122 * IDLE}H296`} tone="mid" dash />
      <Curve x={176} y={26} w={120} h={122} f={(t) => IDLE + 0.44 * sin(4 * PI * t)} steps={120} color={trace.current} />
      <Dot x={158 - 118 * IDLE} y={148 - 122 * IDLE} r={6} color={trace.current} tone="ink" />
      <Word x={106} y={75} size={14} color={trace.current}>
        Q
      </Word>
      <Word x={20} y={38} size={14}>
        I<Sub>C</Sub>
      </Word>
      <Word x={134} y={161} size={14}>
        V<Sub>CE</Sub>
      </Word>
    </>
  ),

  // a 555's capacitor climbs to 2/3 of the supply, falls to 1/3 and starts over; the output flips at each turn
  "oscillators-555": (
    <>
      <Line d="M56 36H296M56 92H296" tone="mid" dash />
      <Curve x={56} y={-20} w={240} h={168} to={365} steps={365} f={between} color={trace.voltage} />
      <Line d="M56 120H107.3V150H152V120H203.3V150H248V120H296" tone="ink" width={STROKE.join} />
      <Word x={24} y={36} size={15} middle start tone="mid">
        2/3
      </Word>
      <Word x={24} y={92} size={15} middle start tone="mid">
        1/3
      </Word>
    </>
  ),
} satisfies ChapterArt
