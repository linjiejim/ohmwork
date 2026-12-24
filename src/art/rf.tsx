import { Arrow, Axes, Curve, Dot, Gap, Line, STROKE, Word, range, type ChapterArt } from "jim-learn/kit/art"
import { trace } from "@/lab/colors"
import { Resistor, Wire } from "@/lab/schematic"
import { Circuit } from "./parts"

const { PI, cos, exp, log10, sin } = Math

/** A path through `n` + 1 points of a formula. */
const path = (n: number, at: (t: number) => readonly [number, number]) => `M${range(n + 1).map((i) => at(i / n).map((v) => v.toFixed(1)).join(" ")).join("L")}`

/** Two and a bit wavelengths of a wave, seen from a little above: the electric field stands up, the magnetic one lies towards us. */
const WAVES = 2.25
const field = (t: number) => sin(2 * PI * WAVES * t)
const electric = (t: number) => [28 + 250 * t, 98 - 50 * field(t)] as const
const magnetic = (t: number) => [28 + 250 * t - 24 * field(t), 98 + 26 * field(t)] as const

/** Five bits, and three ways to load them on a carrier with four periods to a bit. */
const BITS = "10110"
const bit = (t: number) => BITS[Math.min(4, Math.floor(t * 5))] === "1"
const CARRIERS = [
  (t: number) => (bit(t) ? sin(40 * PI * t) : 0),
  (t: number) => sin((bit(t) ? 60 : 20) * PI * t),
  (t: number) => (bit(t) ? 1 : -1) * sin(40 * PI * t),
]

/** How strongly a half-wave dipole radiates at an angle from its own direction, the strongest being 1. */
const dipole = (angle: number) => (sin(angle) < 1e-6 ? 0 : cos((PI / 2) * cos(angle)) / sin(angle))

/** A pulse on a line, `t` pixels from its middle. */
const pulse = (t: number) => exp(-((t / 13) ** 2))

/** A Bluetooth link: 0 dBm out, free-space loss at 2.4 GHz over `d` metres. The drawing's height is −110 to 0 dBm. */
const received = (d: number) => 1 - (20 * log10(d / 1000) + 20 * log10(2400) + 32.44) / 110

export default {
  // the two fields rise and fall together, at right angles to each other and to the way they travel
  "em-waves": (
    <>
      <Arrow x={20} y={98} w={278} tone="mid" />
      {range(45).map((i) => {
        const t = i / 44
        return (
          <g key={i} opacity={0.4}>
            <Line d={`M${28 + 250 * t} 98L${electric(t).join(" ")}`} color={trace.voltage} />
            <Line d={`M${28 + 250 * t} 98L${magnetic(t).join(" ")}`} color={trace.second} />
          </g>
        )
      })}
      <Line d={path(120, magnetic)} color={trace.second} width={STROKE.subject} />
      <Line d={path(120, electric)} color={trace.voltage} width={STROKE.subject} />
      <Line d="M55.8 24V36M166.9 24V36M55.8 30H100M123 30H166.9" tone="mid" />
      <Word x={111.4} y={29} size={16} middle>
        λ
      </Word>
    </>
  ),

  // the same five bits put on a carrier by its amplitude, its frequency and its phase
  modulation: (
    <>
      {[...BITS].map((b, i) => (
        <g key={i}>
          {b === "1" && <Gap x={62 + i * 46.8} y={20} w={46.8} h={144} color={trace.voltage} />}
          <Word x={85.4 + i * 46.8} y={32} size={14} middle color={b === "1" ? trace.voltage : undefined} tone="mid">
            {b}
          </Word>
        </g>
      ))}
      {CARRIERS.map((f, i) => (
        <Curve key={i} x={62} y={50 + i * 38} w={234} h={28} steps={500} f={(t) => 0.5 + 0.48 * f(t)} width={STROKE.join} />
      ))}
      {["ASK", "FSK", "PSK"].map((name, i) => (
        <Word key={name} x={24} y={64 + i * 38} size={13} middle start tone="mid">
          {name}
        </Word>
      ))}
    </>
  ),

  // a half-wave dipole seen from the side: strongest straight out, nothing along its own length
  antennas: (
    <>
      <Line d="M20 90H300M160 18V162" tone="soft" dash />
      {[1, -1].map((side) => (
        <path key={side} d={path(80, (t) => [160 + side * 130 * dipole(PI * t) * sin(PI * t), 90 - 130 * dipole(PI * t) * cos(PI * t)])} fill={trace.voltage} fillOpacity={0.14} stroke={trace.voltage} strokeWidth={STROKE.subject} />
      ))}
      <Line d="M160 46V85H146M160 134V95H146" tone="ink" width={4} />
    </>
  ),

  // a 50 Ω line into 150 Ω: half of the voltage doesn't fit in and runs back the way it came
  "transmission-lines": (
    <>
      <Curve x={40} y={42} w={80} h={56} f={(t) => pulse(80 * t - 40)} color={trace.voltage} area />
      <Curve x={164} y={42} w={80} h={56} f={(t) => pulse(80 * t - 40) / 2} color={trace.voltage} area />
      <Arrow x={102} y={58} w={32} color={trace.voltage} />
      <Arrow x={182} y={76} w={-32} color={trace.voltage} />
      <Circuit>
        <Wire points={[[24, 98], [272, 98]]} />
        <Wire points={[[24, 158], [272, 158]]} />
        <Resistor x={272} y={128} rot={90} />
      </Circuit>
      <Word x={80} y={128} size={15} middle tone="mid">
        50 Ω
      </Word>
      <Word x={256} y={128} size={15} middle end>
        150 Ω
      </Word>
    </>
  ),

  // a Bluetooth link over 10 m: 0 dBm sent, −60 dBm left, and the receiver still hears −95: 35 dB to spare
  "link-budget": (
    <>
      <Axes x={40} y={20} w={256} h={128} />
      <Curve x={40} y={24} w={200} h={124} from={0.05} to={10} steps={300} f={received} color={trace.power} />
      <Dot x={240} y={24 + (124 * 60) / 110} r={5} color={trace.power} tone="ink" />
      <Line d={`M40 ${24 + (124 * 95) / 110}H296`} tone="ink" dash />
      <Arrow x={240} y={102} to={[240, 23 + (124 * 95) / 110]} color={trace.good} width={STROKE.subject} />
      <Word x={50} y={27} size={13} middle start tone="mid">
        0 dBm
      </Word>
      <Word x={240} y={77} size={14} middle color={trace.power}>
        −60 dBm
      </Word>
      <Word x={252} y={113} size={14} middle start color={trace.good}>
        35 dB
      </Word>
      <Word x={50} y={120} size={13} middle start tone="mid">
        −95 dBm
      </Word>
      <Word x={240} y={159} size={13} middle tone="mid">
        10 m
      </Word>
    </>
  ),
} satisfies ChapterArt
