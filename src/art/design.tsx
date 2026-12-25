import { Arrow, Bar, Curve, INK, Line, Mark, Paper, STROKE, Word, catVar, range, type ChapterArt } from "jim-learn/kit/art"
import { trace } from "@/lab/colors"
import { Capacitor, Ground, Junction, Resistor, Wire } from "@/lab/schematic"
import { Circuit } from "./parts"

/** Copper: traces, pads, planes. */
const COPPER = catVar("amber")

/** A trace on a board, seen from above. */
const Track = ({ d, width = 3 }: { d: string; width?: number }) => <path d={d} fill="none" stroke={COPPER} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />

export default {
  // one design three times over: what it is made of, how it is wired, and the board it becomes
  "design-flow": (
    <>
      {[24, 122, 220].map((x) => (
        <Paper key={x} x={x} y={38} w={76} h={104} r={6} />
      ))}
      <Arrow x={104} y={90} w={14} />
      <Arrow x={202} y={90} w={14} />
      <Line d="M46 64H54M46 116H54M70 64H78M70 116H78" tone="mid" width={STROKE.join} />
      {[
        [30, 56, 16],
        [30, 108, 16],
        [78, 56, 16],
        [78, 108, 16],
        [54, 56, 68],
      ].map(([x, y, h]) => (
        <Bar key={`${x} ${y}`} x={x} y={y} w={16} h={h} r={3} tone={h > 16 ? "ink" : "mid"} />
      ))}
      <Circuit x={122} y={38} scale={0.62}>
        <rect x={62} y={46} width={36} height={76} />
        <Wire points={[[62, 58], [30, 58], [30, 60]]} />
        <Capacitor x={30} y={90} rot={90} />
        <Ground x={30} y={120} />
        <Wire points={[[98, 58], [110, 58]]} />
        <Wire points={[[62, 110], [50, 110]]} />
        <Resistor x={80} y={24} />
        <Wire points={[[50, 24], [30, 24], [30, 58]]} />
        <Wire points={[[110, 24], [110, 58]]} />
        <Junction x={30} y={58} />
        <Wire points={[[80, 122], [80, 130]]} />
        <Ground x={80} y={130} />
      </Circuit>
      <Track d="M230 54V74H244M286 54V74H272M230 128V106H244M286 128V98H272M242 54H274M242 128H274" width={2} />
      {[74, 82, 90, 98, 106].map((y) => (
        <Line key={y} d={`M243.5 ${y}h2M270.5 ${y}h2`} color={COPPER} width={3} />
      ))}
      <Bar x={247} y={68} w={22} h={44} r={2} tone="ink" />
      {[236, 280].flatMap((x) =>
        [54, 128].map((y) => (
          <g key={`${x} ${y}`}>
            <rect x={x - 8} y={y - 4} width={16} height={8} rx={1} fill={COPPER} />
            <rect x={x - 4} y={y - 4} width={8} height={8} className="fill-popover" />
            <Bar x={x - 4} y={y - 4} w={8} h={8} r={0} tone="mid" />
          </g>
        )),
      )}
    </>
  ),

  // a four-layer board cut through: a trace on top, two inner planes, and a plated hole that takes the signal to the bottom
  "pcb-basics": (
    <>
      <Bar x={24} y={40} w={272} h={100} r={2} />
      {[64, 106].map((y) => (
        <g key={y} opacity={0.5}>
          <rect x={24} y={y} width={106} height={10} fill={COPPER} />
          <rect x={190} y={y} width={106} height={10} fill={COPPER} />
        </g>
      ))}
      <rect x={44} y={31} width={136} height={9} fill={COPPER} />
      <rect x={140} y={140} width={136} height={9} fill={COPPER} />
      <rect x={148} y={31} width={24} height={118} fill={COPPER} />
      <rect x={153} y={30} width={14} height={120} className="fill-sunken" />
    </>
  ),

  // the return current runs right under its trace; a slot in the ground sends it round the end, and the loop grows
  "layout-emc": (
    <>
      <Bar x={24} y={20} w={272} h={52} r={4} />
      <path d="M28 88H156V136H164V88H292a4 4 0 0 1 4 4V156a4 4 0 0 1 -4 4H28a4 4 0 0 1 -4 -4V92a4 4 0 0 1 4 -4Z" fill={INK} fillOpacity={0.2} />
      <path d="M132 106C144 110 140 148 160 148S176 110 188 106Z" fill={trace.current} fillOpacity={0.2} />
      <Line d="M58 46H262M58 104H262" tone="ink" width={4} />
      <path d="M260 52.5H58M260 110.5H196C178 110.5 180 148 160 148S142 110.5 124 110.5H58" fill="none" stroke={trace.current} strokeWidth={4.5} strokeLinecap="round" strokeDasharray="0.01 10" />
      {[46, 104].flatMap((y) => [48, 272].map((x) => <Bar key={`${x} ${y}`} x={x - 8} y={y - 8} w={16} h={18} r={3} tone="ink" />))}
    </>
  ),

  // reading a period off the screen: five divisions of 200 µs are 1 ms, so the signal is at 1 kHz
  measurement: (
    <>
      <Paper x={40} y={18} w={240} h={144} r={6} />
      <Line d={`${range(9).map((i) => `M${64 + i * 24} 18V138`).join("")}${range(5).map((i) => `M40 ${42 + i * 24}H280`).join("")}`} tone="faint" />
      <Curve x={40} y={30} w={240} h={96} f={(t) => 0.5 + 0.5 * Math.sin(4 * Math.PI * t)} steps={160} color={trace.voltage} />
      <Line d="M70 144V156M190 144V156M70 150H88M172 150H190" tone="ink" />
      <Word x={130} y={150} size={14} middle>
        5 × 200 μs
      </Word>
    </>
  ),

  // a page of claims that all look alike; most of them do not survive the sums
  "review-ai-circuit": (
    <>
      <Paper x={44} y={14} w={232} h={152} r={6} />
      {[true, false, false, true, false].map((ok, i) => (
        <g key={i}>
          <Bar x={62} y={31 + i * 26} w={[142, 118, 150, 104, 132][i]} h={8} tone="mid" />
          <Mark x={250} y={35 + i * 26} ok={ok} r={8} color={ok ? trace.good : trace.power} />
        </g>
      ))}
    </>
  ),
} satisfies ChapterArt
