import { Bar, Curve, Dot, INK, Line, STROKE, Word, catVar, type ChapterArt } from "jim-learn/kit/art"
import { trace } from "@/lab/colors"
import { Battery, Coil, Contact, Diode, Inductor, Junction, Lamp, Port, Source, Switch, Wire } from "@/lab/schematic"
import { Circuit, Flow } from "./parts"

/** A capacitor behind a resistor on a supply that is on for the first five time constants: its voltage, `t` in τ. */
const charge = (t: number) => (t < 0 ? 0 : t < 5 ? 1 - Math.exp(-t) : (1 - Math.exp(-5)) * Math.exp(5 - t))

/** The loop the coil's own current takes once the switch is open: out of the coil's lower end, up through the diode. */
const ROUND = [[268, 120], [268, 150], [178, 150], [178, 120]] as const
const AGAIN = [[178, 60], [178, 30], [268, 30], [268, 60]] as const

export default {
  // green 5, blue 6, red: two more zeros. The bands and the print on a chip are one code, here for the same 5.6 kΩ
  resistors: (
    <>
      <Line d="M24 54H72M248 54H296" tone="ink" width={3} />
      <rect x={70} y={30} width={180} height={48} rx={15} className="fill-popover" stroke={INK} strokeOpacity={0.44} strokeWidth={STROKE.join} />
      {(["green", "blue", "red"] as const).map((hue, i) => (
        <g key={hue}>
          <rect x={95 + i * 32} y={31} width={15} height={46} fill={catVar(hue)} />
          <Line d={`M${102.5 + i * 32} 84V100`} tone="soft" />
        </g>
      ))}
      <rect x={215} y={31} width={15} height={46} fill={catVar("amber")} fillOpacity={0.55} />
      <Bar x={74} y={104} w={11} h={48} r={2} />
      <Bar x={86} y={104} w={97} h={48} r={2} tone="ink" />
      <Bar x={184} y={104} w={11} h={48} r={2} />
      {["5", "6", "2"].map((digit, i) => (
        <Word key={digit} x={102.5 + i * 32} y={128} size={26} middle className="fill-background">
          {digit}
        </Word>
      ))}
      <Word x={250} y={128} size={20} middle>
        5.6 kΩ
      </Word>
    </>
  ),

  // the supply steps, the capacitor's voltage can't: 63% after one time constant, full after five, and the same way down
  capacitors: (
    <>
      <Line d="M24 148H296" tone="soft" width={STROKE.join} />
      <Line d="M24 148H38V34H158V148" tone="mid" width={STROKE.join} />
      <Curve x={24} y={34} w={272} h={114} from={-14 / 24} to={-14 / 24 + 272 / 24} steps={272} f={charge} color={trace.voltage} area />
      <Line d="M62 76V148" tone="soft" dash />
      <Dot x={62} y={76} r={6} color={trace.voltage} tone="ink" />
      <Word x={74} y={90} size={14}>
        63%
      </Word>
      <Word x={62} y={160} size={13} middle tone="mid">
        1τ
      </Word>
      <Word x={158} y={160} size={13} middle tone="mid">
        5τ
      </Word>
    </>
  ),

  // the switch has just opened: the coil's current can't stop at once, so it goes round through the diode
  inductors: (
    <>
      <Circuit>
        <g opacity={0.5}>
          <Wire points={[[44, 60], [44, 30], [178, 30]]} />
          <Wire points={[[44, 120], [44, 150], [80, 150]]} />
          <Wire points={[[140, 150], [178, 150]]} />
          <Battery x={44} y={90} rot={90} />
          <Switch x={110} y={150} />
        </g>
        <Wire points={ROUND} />
        <Wire points={AGAIN} />
        <Diode x={178} y={90} rot={270} />
        <Inductor x={268} y={90} rot={90} />
        <Junction x={178} y={30} />
        <Junction x={178} y={150} />
      </Circuit>
      <Flow points={ROUND} />
      <Flow points={[[178, 60], [178, 38]]} />
      <Flow points={AGAIN.slice(1)} />
    </>
  ),

  // 5 V and tens of milliamps on the left close a contact for 220 V and amps on the right; no wire joins the two
  "switches-relays": (
    <>
      <rect x={100} y={50} width={98} height={80} rx={6} fill="none" stroke={INK} strokeOpacity={0.44} strokeWidth={STROKE.thin} strokeDasharray="4 4" />
      <Circuit>
        <Wire points={[[36, 60], [36, 32], [120, 32], [120, 60]]} />
        <Wire points={[[36, 120], [36, 148], [120, 148], [120, 120]]} />
        <Battery x={36} y={90} rot={90} />
        <Inductor x={120} y={90} rot={90} core />
        <path d="M138 90H178" strokeWidth={1.25} strokeDasharray="3 4" />
        <Switch x={184} y={90} rot={90} closed />
        <Wire points={[[184, 60], [184, 32], [272, 32], [272, 60]]} />
        <Wire points={[[184, 120], [184, 148], [198, 148]]} />
        <Source kind="ac" x={228} y={148} />
        <Wire points={[[258, 148], [272, 148], [272, 120]]} />
        <Lamp x={272} y={90} rot={90} brightness={1} />
      </Circuit>
      <Flow points={[[36, 60], [36, 32], [120, 32], [120, 60]]} gap={24} />
      <Flow points={[[36, 120], [36, 148], [120, 148], [120, 120]]} gap={24} />
      <Flow points={[[184, 60], [184, 32], [272, 32], [272, 60]]} gap={6} />
      <Flow points={[[184, 120], [184, 148], [198, 148]]} gap={6} />
      <Flow points={[[258, 148], [272, 148], [272, 120]]} gap={6} />
      <Word x={56} y={90} size={13} middle start tone="mid">
        5 V
      </Word>
      <Word x={228} y={121} size={13} middle tone="mid">
        220 V
      </Word>
    </>
  ),

  // the start button is up again, yet the coil stays on: its own contact, in parallel with the button, feeds it
  contactor: (
    <>
      <Circuit>
        <Port x={24} y={72} />
        <Wire points={[[28, 72], [38, 72]]} />
        <Contact type="nc" by="button" x={68} y={72} />
        <Wire points={[[98, 72], [128, 72]]} />
        <Contact by="button" x={158} y={72} />
        <Wire points={[[188, 72], [214, 72]]} />
        <Wire points={[[112, 72], [112, 126], [128, 126]]} />
        <Contact x={158} y={126} actuated />
        <Wire points={[[188, 126], [204, 126], [204, 72]]} />
        <Junction x={112} y={72} />
        <Junction x={204} y={72} />
        <Coil x={244} y={72} />
        <Wire points={[[274, 72], [292, 72]]} />
        <Port x={296} y={72} />
      </Circuit>
      <Flow points={[[28, 72], [38, 72]]} />
      <Flow points={[[98, 72], [112, 72], [112, 126], [128, 126]]} />
      <Flow points={[[188, 126], [204, 126], [204, 72], [214, 72]]} />
      <Flow points={[[274, 72], [292, 72]]} />
      <Word x={68} y={32} size={13} middle tone="mid">
        SB1
      </Word>
      <Word x={158} y={32} size={13} middle tone="mid">
        SB2
      </Word>
      <Word x={244} y={44} size={14} middle color={trace.current}>
        KM
      </Word>
      <Word x={158} y={146} size={14} middle color={trace.current}>
        KM
      </Word>
    </>
  ),
} satisfies ChapterArt
