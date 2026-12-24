import { Bar, Curve, Dot, Line, STROKE, Word, range, type ChapterArt } from "jim-learn/kit/art"
import { glow, trace } from "@/lab/colors"
import { Gate, Junction, Port, Wire } from "@/lab/schematic"
import { Circuit, Signal } from "./parts"

const { PI, round, sin, tanh } = Math

/** A 3.3 V signal, low, high and low again, with half a volt of noise on it. */
const noisy = (t: number) => 1.65 * (tanh(40 * (t - 0.27)) - tanh(40 * (t - 0.75))) + 0.24 * sin(97 * t + 1) + 0.2 * sin(61 * t) + 0.14 * sin(163 * t)
/** Volts to a share of the drawing's height, from −0.6 V to 3.9 V. */
const level = (v: number) => (v + 0.6) / 4.5

/** An input that swings over the whole range of a 3-bit converter: 0 to 7 steps. */
const input = (t: number) => 3.5 - 3.4 * sin(2 * PI * t + 0.5)
const SAMPLES = 17
const EVERY = 272 / SAMPLES

export default {
  // the input may be anywhere above 2.0 V or below 0.8 V (between is undecided): the gate reads 1 or 0 and sends out a clean level
  "logic-gates": (
    <>
      <Bar x={24} y={148 - 116 * level(2)} w={112} h={116 * (1.2 / 4.5)} r={0} tone="faint" />
      <Curve x={24} y={32} w={112} h={116} steps={220} f={(t) => level(noisy(t))} color={trace.voltage} />
      <Circuit>
        <Gate type="buf" x={174} y={90} />
      </Circuit>
      <Line d={`M212 ${148 - 116 * level(0)}H234V${148 - 116 * level(3.3)}H276V${148 - 116 * level(0)}H296`} color={trace.voltage} width={STROKE.subject} />
    </>
  ),

  // a half adder: 1 + 1 = 10 in binary. The exclusive-or gives the 0, the and gives the 1 to carry
  combinational: (
    <>
      <Circuit scale={1.3}>
        <Wire points={[[40, 34], [122, 34]]} width={2.25} color={trace.voltage} />
        <Wire points={[[40, 50], [122, 50]]} width={2.25} color={trace.voltage} />
        <Wire points={[[94, 34], [94, 90], [122, 90]]} width={2.25} color={trace.voltage} />
        <Wire points={[[70, 50], [70, 106], [122, 106]]} width={2.25} color={trace.voltage} />
        <Junction x={94} y={34} color={trace.voltage} />
        <Junction x={70} y={50} color={trace.voltage} />
        <Gate type="xor" x={152} y={42} a b />
        <Gate type="and" x={152} y={98} a b out />
        <Port x={186} y={42} />
        <Port x={186} y={98} color={trace.voltage} />
      </Circuit>
      <Word x={36} y={44} size={17} middle color={trace.voltage}>
        1
      </Word>
      <Word x={36} y={65} size={17} middle color={trace.voltage}>
        1
      </Word>
      <Word x={262} y={55} size={17} middle>
        0
      </Word>
      <Word x={262} y={127} size={17} middle color={trace.voltage}>
        1
      </Word>
      <Word x={284} y={55} size={14} middle tone="mid">
        S
      </Word>
      <Word x={284} y={127} size={14} middle tone="mid">
        C
      </Word>
    </>
  ),

  // a D flip-flop looks at D on the clock's rising edges only: the pulse between two of them never reaches Q
  sequential: (
    <>
      {[80, 144, 208, 272].map((x) => (
        <Line key={x} d={`M${x} 26V154`} tone="mid" dash />
      ))}
      <Signal x={48} y={54} unit={32} levels="01010101" h={24} tone="mid" />
      <Signal x={48} y={102} unit={8} levels="00111111111000011100000000000000" h={24} />
      <Signal x={48} y={150} unit={32} levels="01100000" h={24} color={trace.voltage} width={STROKE.subject} />
      {["CLK", "D", "Q"].map((name, i) => (
        <Word key={name} x={18} y={42 + i * 48} size={13} middle start tone={i < 2 ? "mid" : "ink"} color={i < 2 ? undefined : trace.voltage}>
          {name}
        </Word>
      ))}
    </>
  ),

  // sampled at even intervals, each reading put on the nearest of eight steps: three bits
  "adc-dac": (
    <>
      {range(8).map((i) => (
        <Line key={i} d={`M24 ${150 - i * 17}H296`} tone="soft" />
      ))}
      <Curve x={24} y={31} w={272} h={119} f={(t) => input(t) / 7} tone="mid" width={STROKE.join} />
      <Line d={`M24 ${150 - 17 * round(input(0))}${range(SAMPLES).map((i) => `V${150 - 17 * round(input(i / SAMPLES))}h${EVERY}`).join("")}`} color={trace.voltage} width={STROKE.subject} />
      {range(SAMPLES).map((i) => (
        <Dot key={i} x={24 + i * EVERY} y={150 - 17 * input(i / SAMPLES)} r={3.2} tone="ink" />
      ))}
    </>
  ),

  // the same pulses, on for a tenth, a half and nine tenths of the time: the LED glows with the average
  pwm: (
    <>
      {[0.1, 0.5, 0.9].map((duty, i) => {
        const y = 54 + i * 48
        return (
          <g key={duty}>
            {range(4).map((k) => (
              <Bar key={k} x={62 + k * 42} y={y - 28} w={42 * duty} h={28} r={0} color={trace.voltage} tone="soft" />
            ))}
            <Line d={`M62 ${y}${range(4).map((k) => `V${y - 28}h${42 * duty}V${y}H${62 + (k + 1) * 42}`).join("")}`} color={trace.voltage} width={STROKE.join} />
            <Word x={24} y={y - 14} size={13} middle start tone="mid">
              {duty * 100}%
            </Word>
            <circle cx={272} cy={y - 14} r={18} fill={glow.red} fillOpacity={duty * 0.45} />
            <circle cx={272} cy={y - 14} r={10} fill={glow.red} fillOpacity={0.12 + duty * 0.88} />
          </g>
        )
      })}
    </>
  ),
} satisfies ChapterArt
