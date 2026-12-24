import { Axes, Bar, Curve, Dot, Line, STROKE, Word, type ChapterArt } from "jim-learn/kit/art"
import { trace } from "@/lab/colors"
import { Capacitor, Ground, Inductor, Junction, Port, Resistor, Wire } from "@/lab/schematic"
import { Circuit, Sub } from "./parts"

const { sin, PI, hypot, log10 } = Math

/** Current in the lesson's series RLC (1 mH, 10 nF, 33 Ω: Q = 9.6) at `r` times the resonant frequency, over its peak. */
const tuned = (r: number) => 1 / hypot(1, 9.6 * (r - 1 / r))

/** Stations along the dial, in shares of the resonant frequency. */
const STATIONS = [0.56, 0.68, 0.83, 1, 1.13, 1.3, 1.43]
const dial = (r: number) => 28 + 264 * (r - 0.5)

/** The first harmonics of a ±1 V square wave, in volts: 4/π of the 1st, a third as much of the 3rd, a fifth of the 5th. */
const harmonic = (n: number) => (t: number) => (4 / PI / n) * sin(2 * PI * n * t)
/** Pixels to a volt, the same for the parts and for their sum. */
const VOLT = 33

export default {
  // the mains: 220 V is the effective value, the peak is √2 times that, and one period of 50 Hz takes 20 ms
  waveforms: (
    <>
      <Line d="M24 82H244" tone="soft" width={STROKE.join} />
      <Line d="M24 42.4H244" tone="mid" dash />
      <Line d="M51 26H244" tone="soft" dash />
      <Curve x={24} y={26} w={216} h={112} f={(t) => 0.5 + 0.5 * sin(4 * PI * t)} steps={160} color={trace.voltage} />
      <Word x={252} y={26} size={14} middle start tone="mid">
        311 V
      </Word>
      <Word x={252} y={45} size={14} middle start>
        220 V
      </Word>
      <Line d="M105 148V160M213 148V160M105 154H132M186 154H213" tone="mid" />
      <Word x={159} y={154} size={14} middle>
        20 ms
      </Word>
    </>
  ),

  // a steady voltage with a ripple on it: the capacitor lets only the ripple through, the inductor only the steady part
  impedance: (
    <>
      <Line d="M24 122H96M214 46H296M214 154H296" tone="soft" width={STROKE.join} />
      <Curve x={24} y={66} w={72} h={32} f={(t) => 0.5 + 0.5 * sin(6 * PI * t)} steps={96} color={trace.voltage} />
      <Circuit>
        <Wire points={[[106, 82], [120, 82]]} />
        <Wire points={[[134, 46], [120, 46], [120, 134], [134, 134]]} />
        <Junction x={120} y={82} />
        <Capacitor x={164} y={46} />
        <Inductor x={164} y={134} />
      </Circuit>
      <Curve x={214} y={30} w={82} h={32} f={(t) => 0.5 + 0.5 * sin(6 * PI * t)} steps={96} color={trace.voltage} />
      <Line d="M214 114H296" color={trace.voltage} width={STROKE.subject} />
    </>
  ),

  // an RC low-pass and what it does to each frequency, in decibels over four decades: flat, −3 dB at the cutoff, then −20 dB a decade
  "rc-filters": (
    <>
      <Axes x={28} y={20} w={264} h={126} />
      <Curve x={28} y={20} w={264} h={126} from={-2.4} to={1.9} f={(u) => (44 - 20 * log10(hypot(1, 10 ** u))) / 46} color={trace.voltage} />
      <Line d="M175.4 33.7V146" tone="soft" dash />
      <Dot x={175.4} y={33.7} r={6} color={trace.voltage} tone="ink" />
      <Word x={188} y={31} size={14}>
        −3 dB
      </Word>
      <Word x={175.4} y={159} size={14} middle tone="mid">
        f<Sub>c</Sub>
      </Word>
      <Circuit>
        <Port x={44} y={64} />
        <Wire points={[[47, 64], [52, 64]]} />
        <Resistor x={82} y={64} />
        <Wire points={[[112, 64], [142, 64]]} />
        <Junction x={120} y={64} />
        <Port x={146} y={64} />
        <Capacitor x={120} y={94} rot={90} />
        <Ground x={120} y={124} />
      </Circuit>
    </>
  ),

  // tuning in: every station arrives, the LC circuit answers fully to the one at its own frequency
  resonance: (
    <>
      <Line d="M24 146H296" tone="soft" width={STROKE.join} />
      {STATIONS.map((r) => (
        <g key={r}>
          <Bar x={dial(r) - 6} y={34} w={12} h={112} r={2} tone="faint" />
          <Bar x={dial(r) - 6} y={146 - 112 * tuned(r)} w={12} h={112 * tuned(r)} r={2} tone={r === 1 ? "ink" : "mid"} color={r === 1 ? trace.current : undefined} />
        </g>
      ))}
      <Curve x={28} y={35.5} w={264} h={110.5} from={0.5} to={1.5} steps={200} f={tuned} color={trace.current} />
      <Word x={160} y={159} size={14} middle color={trace.current}>
        f<Sub>0</Sub>
      </Word>
    </>
  ),

  // sines at 1, 3 and 5 kHz, each with its own share, add up to nearly a square wave
  spectrum: (
    <>
      {[
        [1, 58],
        [3, 120],
        [5, 152],
      ].map(([n, y]) => (
        <g key={n}>
          <Curve x={62} y={y - VOLT * 1.5} w={90} h={VOLT * 3} f={(t) => 0.5 + harmonic(n)(t) / 3} steps={120} width={STROKE.join} />
          <Word x={24} y={y} size={12} middle start tone="mid">
            {n} kHz
          </Word>
        </g>
      ))}
      <Word x={172} y={90} size={20} middle tone="mid">
        =
      </Word>
      <Line d={`M192 90V${90 - VOLT}H242V${90 + VOLT}H292V90`} tone="mid" dash />
      <Curve x={192} y={90 - VOLT * 1.5} w={100} h={VOLT * 3} f={(t) => 0.5 + (harmonic(1)(t) + harmonic(3)(t) + harmonic(5)(t)) / 3} steps={160} color={trace.voltage} />
    </>
  ),
} satisfies ChapterArt
