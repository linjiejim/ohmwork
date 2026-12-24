import { Arrow, Bar, Dot, INK, Line, Paper, STROKE, Word, range, type ChapterArt, type Tone } from "jim-learn/kit/art"
import { trace } from "@/lab/colors"
import { Bjt, Junction, Port, Resistor, Wire } from "@/lab/schematic"
import { Circuit, Flow } from "./parts"

/**
 * The Uno from above, in millimetres from its lower left corner: outline and places from Arduino's own board file
 * (widgets/boards/uno/board3d.json; UNO-TH_Rev3e, CC BY-SA 4.0, credited at the end of the lesson).
 */
const MM = 2.5
const X = (mm: number) => 112 + mm * MM
const Y = (mm: number) => 156.7 - mm * MM

/** A part on the board, by its corners. It covers what lies under it: the edge of the board, a trace. */
function Part({ x0, y0, x1, y1, tone, color }: { x0: number; y0: number; x1: number; y1: number; tone?: Tone; color?: string }) {
  const box = { x: X(x0), y: Y(y1), w: (x1 - x0) * MM, h: (y1 - y0) * MM }
  return (
    <>
      <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={1.5} className="fill-popover" />
      <Bar {...box} r={1.5} tone={tone} color={color} />
    </>
  )
}

/** A female header: `n` holes 2.54 apart from `x`. */
function Header({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <>
      <Part x0={x - 1.27} y0={y - 1.27} x1={x + 2.54 * (n - 1) + 1.27} y1={y + 1.27} tone="ink" />
      {range(n).map((i) => (
        <circle key={i} cx={X(x + 2.54 * i)} cy={Y(y)} r={1.2} className="fill-popover" />
      ))}
    </>
  )
}

/** The height of a voltage in the Pico's drawing. */
const VOLTS = (v: number) => 192.9 - v * 21.6

export default {
  // two ways in for power: with a 9 V adapter plugged in the board runs from that, and the switch on the USB side is off
  "arduino-uno": (
    <>
      <path d={`M${X(1)} ${Y(53.34)}H${X(64.5)}L${X(66)} ${Y(51.8)}V${Y(40.4)}L${X(68.58)} ${Y(37.8)}V${Y(5.1)}L${X(66)} ${Y(2.5)}V${Y(1)}a2.5 2.5 0 0 1 -2.5 2.5H${X(1)}a2.5 2.5 0 0 1 -2.5 -2.5V${Y(52.3)}a2.5 2.5 0 0 1 2.5 -2.5Z`} className="fill-popover" stroke={INK} strokeOpacity={0.24} />
      <Header x={18.8} y={50.8} n={10} />
      <Header x={45.72} y={50.8} n={8} />
      <Header x={27.94} y={2.54} n={8} />
      <Header x={50.8} y={2.54} n={6} />
      <Part x0={-6.3} y0={32.1} x1={9.4} y1={44.1} tone="mid" />
      <Part x0={-1.8} y0={3.3} x1={11.7} y1={12.3} tone="ink" />
      <Part x0={27.8} y0={12.6} x1={64.9} y1={20.2} tone="ink" />
      <Part x0={19.4} y0={32.2} x1={24.4} y1={37.2} />
      <Part x0={2.2} y0={47.2} x1={10.6} y1={51.6} />
      <Part x0={62.4} y0={24.1} x1={67.4} y1={31.7} />
      <Dot x={X(18.4)} y={Y(8.6)} r={3.2 * MM} />
      <Dot x={X(25.5)} y={Y(8.6)} r={3.2 * MM} />
      {/* USB's switch, open; both ways in meet behind the regulator */}
      <Line d={`M${X(9.4)} ${Y(34)}H${X(15)}V${Y(28.6)}l${2.6 * MM} ${5.6 * MM}M${X(15)} ${Y(22)}V${Y(17.4)}`} tone="ink" width={STROKE.join} />
      <Line d={`M${X(7)} ${Y(12.3)}V${Y(17.4)}H${X(27.8)}`} color={trace.voltage} width={STROKE.subject} />
      <Part x0={3.8} y0={14.2} x1={10.6} y1={20.6} tone="ink" color={trace.voltage} />
      <Arrow x={62} y={Y(38.1)} w={26} tone="mid" />
      <Arrow x={62} y={Y(7.8)} w={38} color={trace.voltage} />
      <Word x={24} y={Y(38.1)} size={14} middle start tone="mid">
        USB
      </Word>
      <Word x={24} y={Y(7.8)} size={14} middle start color={trace.voltage}>
        9 V
      </Word>
    </>
  ),

  // the Pico's converter steps down while its input is above 3.3 V and up once it is below: from 5.5 to 1.8 V the output stays put
  "raspberry-pi-pico": (
    <>
      <path d={`M64 ${VOLTS(5.5)}L${64 + (232 * 2.2) / 3.7} ${VOLTS(3.3)}H64Z`} fill={INK} fillOpacity={0.09} />
      <path d={`M296 ${VOLTS(1.8)}L${64 + (232 * 2.2) / 3.7} ${VOLTS(3.3)}H296Z`} fill={INK} fillOpacity={0.09} />
      <Line d={`M64 ${VOLTS(5.5)}L296 ${VOLTS(1.8)}`} tone="mid" width={STROKE.join} />
      <Line d={`M64 ${VOLTS(3.3)}H296`} color={trace.voltage} width={STROKE.subject} />
      <Arrow x={92} y={88} to={[92, 117]} />
      <Arrow x={284} y={147} to={[284, 126]} />
      <Word x={24} y={VOLTS(5.5)} size={13} middle start tone="mid">
        5.5 V
      </Word>
      <Word x={24} y={VOLTS(3.3)} size={14} middle start color={trace.voltage}>
        3.3 V
      </Word>
      <Word x={272} y={VOLTS(1.8)} size={13} middle end tone="mid">
        1.8 V
      </Word>
      {/* the board itself, 2 px to the millimetre (widgets/boards/pico/board3d.json), with the converter marked */}
      <Paper x={190} y={18} w={102} h={42} r={2} />
      {range(20).flatMap((i) => [21.2, 56.8].map((y) => <circle key={`${i} ${y}`} cx={192.7 + i * 5.08} cy={y} r={1.1} fill={INK} fillOpacity={0.44} />))}
      <Bar x={187} y={31} w={11} h={16} r={1} tone="mid" />
      <Bar x={235} y={32} w={14} h={14} r={1} tone="ink" />
      <Bar x={225} y={44.6} w={6} h={4} r={0.5} tone="mid" />
      <Bar x={210} y={43} w={8} h={6} r={1} />
      <Bar x={209} y={30} w={7} h={7} r={1} tone="ink" color={trace.voltage} />
    </>
  ),

  // DTR high and RTS low turn on the upper transistor only: it pulls EN down and the chip resets. The other way round it is IO0
  "esp32-devkitc": (
    <>
      <Paper x={236} y={16} w={60} h={148} r={4} />
      <Circuit>
        <Wire points={[[31, 54], [86, 54]]} />
        <Resistor x={114} y={54} />
        <Bjt x={174} y={54} />
        <Wire points={[[188, 24], [212, 24], [212, 68], [236, 68]]} />
        <Wire points={[[188, 84], [78, 84], [78, 126]]} />
        <Wire points={[[31, 126], [86, 126]]} />
        <Resistor x={114} y={126} />
        <Bjt x={174} y={126} flip />
        <Wire points={[[188, 156], [212, 156], [212, 118], [236, 118]]} />
        <Wire points={[[188, 96], [62, 96], [62, 54]]} />
        <Junction x={62} y={54} />
        <Junction x={78} y={126} />
        <Port x={28} y={54} />
        <Port x={28} y={126} />
        <path d="M244 46V26H251V40H258V26H265V40H272V26H279V40H286V26" />
      </Circuit>
      <Flow points={[[236, 68], [212, 68], [212, 24], [188, 24]]} />
      <Flow points={[[188, 84], [78, 84], [78, 126], [34, 126]]} />
      <Word x={24} y={40} size={13} middle start>
        DTR 1
      </Word>
      <Word x={24} y={142} size={13} middle start>
        RTS 0
      </Word>
      <Word x={244} y={68} size={13} middle start>
        EN 0
      </Word>
      <Word x={244} y={118} size={13} middle start>
        IO0 1
      </Word>
    </>
  ),
} satisfies ChapterArt
