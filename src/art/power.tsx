import { Bar, Curve, Line, STROKE, Word, range, type ChapterArt } from "jim-learn/kit/art"
import { trace } from "@/lab/colors"
import { Capacitor, Diode, Ground, Inductor, Junction, Wire } from "@/lab/schematic"
import { V_FULL, openCircuitVoltage } from "@/widgets/power/battery-model"
import { Circuit } from "./parts"

const { PI, SQRT2, abs, exp, max, min, sin } = Math

/** Pixels to a volt in the rectifier's drawing. */
const MAINS = 3.3
/** The lesson's bench: 9 V RMS, two diode drops lost in the bridge, 470 µF feeding 100 Ω. One mains cycle in 200 steps, after one to settle. */
const mains = (t: number) => 9 * SQRT2 * sin(2 * PI * t)
const rectified = (t: number) => max(0, abs(mains(t)) - 1.4)
const filtered = range(481).reduce<number[]>((v, i) => [...v, max(rectified(i / 200), (v[i - 1] ?? 0) * exp(-0.1 / 47))], [])

/** A 2000 mAh cell at 0.5C, as the lesson's bench charges it: 0.15 Ω in series, over at a tenth of the current. [volts, amps] every 1/60 h. */
const CHARGE: [number, number][] = []
for (let soc = 0, amps = 1; amps > 0.1; soc += amps / 120) {
  const rest = openCircuitVoltage(soc)
  amps = min(1, (V_FULL - rest) / 0.15)
  CHARGE.push([rest + amps * 0.15, amps])
}
/** The minute the voltage reaches 4.2 V. */
const FULL = CHARGE.findIndex(([, amps]) => amps < 1)
const minute = (i: number) => CHARGE[Math.round(i)]

export default {
  // the bridge turns both halves of the mains the same way up, and a capacitor fills the valleys to a small ripple
  rectifiers: (
    <>
      <Line d="M24 90H80M220 90H296" tone="soft" width={STROKE.join} />
      <Curve x={24} y={90 - 13 * MAINS} w={56} h={26 * MAINS} f={(t) => 0.5 + mains(t) / 26} width={STROKE.join} />
      <Circuit>
        <Wire points={[[92, 47.6], [150, 47.6]]} />
        <Wire points={[[92, 132.4], [150, 132.4]]} />
        {/* four diodes round a diamond 60 to a side, all pointing to the + corner on the right */}
        {[
          [128.8, 68.8, -45],
          [128.8, 111.2, 45],
          [171.2, 68.8, 45],
          [171.2, 111.2, -45],
        ].map(([x, y, turn]) => (
          <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${turn})`}>
            <Diode x={0} y={0} />
          </g>
        ))}
        <Wire points={[[107.6, 90], [96, 90]]} />
        <Ground x={96} y={90} />
        <Wire points={[[192.4, 90], [208, 90]]} />
        <Junction x={150} y={47.6} />
        <Junction x={150} y={132.4} />
        <Junction x={107.6} y={90} />
        <Junction x={192.4} y={90} />
      </Circuit>
      <Curve x={220} y={90 - 13 * MAINS} w={76} h={13 * MAINS} to={76 / 56} steps={136} f={(t) => rectified(t) / 13} tone="mid" width={STROKE.join} />
      <Curve x={220} y={90 - 13 * MAINS} w={76} h={13 * MAINS} to={76 / 56} steps={136} f={(t) => filtered[200 + Math.round(200 * t)] / 13} color={trace.voltage} />
    </>
  ),

  // 12 V down to 3.3 V at 0.5 A: of the 6 W going in, 1.65 W arrives and 4.35 W turns to heat. Ten pixels of width to a watt
  "linear-regulators": (
    <>
      <path d="M24 66H142V126H24Z" fill="currentColor" className="text-foreground" fillOpacity={0.2} />
      <path d="M142 109.5H278L296 117.75L278 126H142Z" fill="currentColor" className="text-foreground" fillOpacity={0.44} />
      <path d="M142 66A14 14 0 0 0 156 52V40H148L177.75 18L207.5 40H199.5V52A57.5 57.5 0 0 1 142 109.5Z" fill={trace.power} />
      <Word x={83} y={96} size={18} middle>
        6 W
      </Word>
      <Word x={216} y={56} size={18} middle start color={trace.power}>
        4.35 W
      </Word>
      <Word x={228} y={96} size={15} middle start>
        1.65 W
      </Word>
      <Word x={24} y={148} size={14} middle start tone="mid">
        12 V
      </Word>
      <Word x={296} y={148} size={14} middle end tone="mid">
        3.3 V
      </Word>
    </>
  ),

  // a buck converter: 12 V switched on 42% of the time, and the inductor and capacitor hand on its average, 5.04 V
  "switching-regulators": (
    <>
      <Line d="M24 134H112M216 134H296" tone="soft" width={STROKE.join} />
      <Bar x={24} y={44} w={18.5} h={90} r={0} color={trace.voltage} tone="faint" />
      <Bar x={68} y={44} w={18.5} h={90} r={0} color={trace.voltage} tone="faint" />
      <Line d="M24 134V44H42.5V134H68V44H86.5V134H112" color={trace.voltage} width={STROKE.subject} />
      <Line d="M24 96.2H112" tone="mid" dash />
      <Circuit scale={0.85}>
        <Wire points={[[142, 113.2], [150, 113.2]]} />
        <Inductor x={180} y={113.2} />
        <Wire points={[[210, 113.2], [244, 113.2]]} />
        <Junction x={222} y={113.2} />
        <Capacitor x={222} y={143.2} rot={90} />
        <Ground x={222} y={173.2} />
      </Circuit>
      <Line d="M216 96.2H296" color={trace.voltage} width={STROKE.subject} />
      <Word x={24} y={32} size={14}>
        12 V
      </Word>
      <Word x={256} y={84} size={15} middle color={trace.voltage}>
        5.04 V
      </Word>
      <Word x={33} y={148} size={13} middle tone="mid">
        42%
      </Word>
    </>
  ),

  // charging a lithium cell: a steady current until the voltage reaches 4.2 V, then a steady voltage while the current dies away
  batteries: (
    <>
      <Line d="M56 88H296M56 152H296" tone="soft" width={STROKE.join} />
      <Line d={`M${56 + (240 * FULL) / (CHARGE.length - 1)} 20V152`} tone="mid" dash />
      <Curve x={56} y={28} w={240} h={60} to={CHARGE.length - 1} steps={CHARGE.length - 1} f={(i) => min(1, (minute(i)[0] - 3) / 1.2)} color={trace.voltage} />
      <Curve x={56} y={104} w={240} h={48} to={CHARGE.length - 1} steps={CHARGE.length - 1} f={(i) => minute(i)[1]} color={trace.current} />
      <Word x={296} y={46} size={14} end color={trace.voltage}>
        4.2 V
      </Word>
      <Word x={24} y={104} size={14} middle start color={trace.current}>
        1 A
      </Word>
    </>
  ),
} satisfies ChapterArt
