import { Arrow, Axes, Bar, Box, Curve, Dot, Line, Paper, STROKE, Word, range, type ChapterArt } from "jim-learn/kit/art"
import { trace } from "@/lab/colors"
import { Ground, Junction, Rail, Resistor, Wire } from "@/lab/schematic"
import { Circuit } from "./parts"

const { cos, exp } = Math

/** An LM35 going from 0 to 100 °C as an ADC of 16 levels reads it: `top` is what 100 °C gives, 3.3 V fill the panel. */
function Reading({ x, top }: { x: number; top: number }) {
  const [w, h, levels] = [104, 120, 16]
  const last = Math.floor((levels * top) / 3.3 + 1e-9)
  return (
    <>
      {range(levels + 1).map((i) => (
        <Line key={i} d={`M${x} ${150 - (h * i) / levels}h${w}`} tone="soft" width={0.75} />
      ))}
      <Line d={`M${x} 150L${x + w} ${150 - (h * top) / 3.3}`} tone="mid" width={STROKE.join} />
      <Line d={`M${x} 150${range(last).map((i) => `H${(x + (w * (i + 1) * 3.3) / levels / top).toFixed(1)}V${150 - (h * (i + 1)) / levels}`).join("")}H${x + w}`} color={trace.voltage} width={STROKE.subject} />
    </>
  )
}

/** The lesson's NTC, 10 kΩ at 25 °C and B = 3950, in kΩ. */
const ntc = (celsius: number) => 10 * exp(3950 * (1 / (celsius + 273.15) - 1 / 298.15))
/** From 0 to 100 °C, up to 34 kΩ. */
const warm = (celsius: number) => ({ x: 48 + 2.48 * celsius, y: 146 - (120 * ntc(celsius)) / 34 })

/** Sound spreading from `x`: six arcs, opening to the right or (`back`) to the left. */
const spread = (x: number, y: number, back?: boolean) =>
  range(6)
    .map((i) => {
      const [r, half] = [18 + i * 3, 6 + i * 2]
      return `M${x + (back ? -1 : 1) * (18 + i * 38)} ${y - half}a${r} ${r} 0 0 ${back ? 0 : 1} 0 ${2 * half}`
    })
    .join("")

/** A board tilted by 30° and what its accelerometer reads: 1 g straight up, shared out along the board's own axes. */
const G = 92
const [CX, CY] = [164, 122]
const ALONG = [CX + G * 0.5 * cos(0.5236), CY - G * 0.5 * 0.5] as const
const ACROSS = [CX - G * 0.866 * 0.5, CY - G * 0.866 * 0.866] as const

export default {
  // the same warming, first as the LM35 gives it (1 V at 100 °C), then 3.3 times as large: now it uses every level the ADC has
  "sensor-basics": (
    <>
      <Reading x={24} top={1} />
      <Reading x={192} top={3.3} />
      <Circuit>
        <path d="M136 90H146M146 74V106L174 90ZM174 90H184" />
      </Circuit>
      <Word x={160} y={126} size={14} middle>
        ×3.3
      </Word>
    </>
  ),

  // a thermistor falls along its B-value curve: 10 kΩ at 25 °C, 3.59 kΩ at 50 °C
  temperature: (
    <>
      <Axes x={48} y={22} w={248} h={124} />
      <Curve x={48} y={26} w={248} h={120} to={100} f={(t) => ntc(t) / 34} color={trace.second} />
      {[25, 50].map((t) => (
        <g key={t}>
          <Line d={`M${warm(t).x} ${warm(t).y}V146`} tone="soft" dash />
          <Dot {...warm(t)} r={6} color={trace.second} tone="ink" />
          <Word x={warm(t).x + 12} y={warm(t).y - 9} size={14}>
            {t === 25 ? "10 kΩ" : "3.59 kΩ"}
          </Word>
          <Word x={warm(t).x} y={158} size={13} middle tone="mid">
            {t} °C
          </Word>
        </g>
      ))}
      <Circuit>
        <Resistor x={250} y={56} rot={90} />
        <path d="M240 67L262 45H269" />
      </Circuit>
    </>
  ),

  // sound to the wall and back: 5.83 ms at 343 m/s is 2 m of travel, so the wall is 1 m away
  "light-distance": (
    <>
      <Paper x={24} y={24} w={18} h={86} r={4} />
      <Bar x={42} y={34} w={12} h={24} r={2} tone="mid" />
      <Bar x={42} y={76} w={12} h={24} r={2} tone="mid" />
      <Bar x={286} y={20} w={10} h={94} r={2} tone="mid" />
      <Line d={spread(54, 46)} color={trace.third} width={STROKE.join} />
      <Line d={spread(286, 88, true)} color={trace.third} width={STROKE.join} />
      <Line d="M60 67H150M190 67H280" tone="soft" />
      <Word x={170} y={67} size={14} middle>
        1 m
      </Word>
      <Line d="M24 154H54V128H246V154H296" tone="ink" width={STROKE.join} />
      <Word x={150} y={143} size={14} middle>
        5.83 ms
      </Word>
    </>
  ),

  // lying still, an accelerometer reads the 1 g that holds it up; tilted by 30° its two axes share it, 0.50 g and 0.87 g
  motion: (
    <>
      <Line d="M97 160.7H212" tone="mid" dash />
      <g transform={`rotate(-30 ${CX} ${CY})`}>
        <Paper x={CX - 78} y={CY - 6} w={156} h={12} r={3} />
        <Bar x={CX - 14} y={CY - 12} w={28} h={12} r={2} tone="ink" />
      </g>
      <Line d={`M${ALONG.join(" ")}L${CX} ${CY - G}L${ACROSS.join(" ")}`} tone="mid" dash />
      <Arrow x={CX} y={CY} to={[CX, CY - G]} tone="ink" />
      <Arrow x={CX} y={CY} to={[...ALONG]} color={trace.second} width={STROKE.subject} />
      <Arrow x={CX} y={CY} to={[...ACROSS]} color={trace.second} width={STROKE.subject} />
      <Word x={CX + 10} y={CY - G + 4} size={14} middle start>
        1 g
      </Word>
      <Word x={ALONG[0] + 6} y={ALONG[1] + 18} size={14} middle start color={trace.second}>
        0.50 g
      </Word>
      <Word x={ACROSS[0] - 10} y={ACROSS[1]} size={14} middle end color={trace.second}>
        0.87 g
      </Word>
      <Word x={176} y={148} size={13} middle start tone="mid">
        30°
      </Word>
    </>
  ),

  // four strain gauges, two stretched and two squeezed by a thousandth: on 5 V the bridge gives just the difference, 5 mV
  "force-environment": (
    <>
      <Circuit>
        <Rail x={160} y={34} />
        {[
          [135, 65, -45],
          [135, 115, 45],
          [185, 65, 45],
          [185, 115, -45],
        ].map(([x, y, turn]) => (
          <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${turn})`}>
            <Wire points={[[-35.4, 0], [-30, 0]]} />
            <Resistor x={0} y={0} />
            <Wire points={[[30, 0], [35.4, 0]]} />
          </g>
        ))}
        <Wire points={[[160, 34], [160, 40]]} />
        <Wire points={[[110, 90], [134, 90]]} />
        <Wire points={[[186, 90], [210, 90]]} />
        <Ground x={160} y={140} />
        {[
          [160, 40],
          [160, 140],
          [110, 90],
          [210, 90],
        ].map(([x, y]) => (
          <Junction key={`${x} ${y}`} x={x} y={y} />
        ))}
      </Circuit>
      <Box x={134} y={79} w={52} h={22} r={4} size={14} color={trace.voltage}>
        5 mV
      </Box>
      <Word x={176} y={28} size={13} middle start tone="mid">
        5 V
      </Word>
      {(
        [
          [108, 58, "349.65 Ω"],
          [108, 122, "350.35 Ω"],
          [212, 58, "350.35 Ω"],
          [212, 122, "349.65 Ω"],
        ] as const
      ).map(([x, y, ohms]) => (
        <Word key={`${x} ${y}`} x={x} y={y} size={13} middle start={x > 160} end={x < 160} tone="mid">
          {ohms}
        </Word>
      ))}
    </>
  ),
} satisfies ChapterArt
