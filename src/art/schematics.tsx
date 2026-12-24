import { Bar, Box, Curve, INK, Line, Mark, STROKE, Word, type ChapterArt } from "jim-learn/kit/art"
import { trace } from "@/lab/colors"
import { Capacitor, Gate, Ground, Junction, Rail, Resistor, Wire } from "@/lab/schematic"
import { Circuit } from "./parts"

/**
 * The lesson's supply pin, in volts below 3.3 V, one value a nanosecond: 100 mA drawn for 42 ns through 0.3 Ω and 10 nH
 * of trace, with `c` farads at the pin.
 */
function dip(c: number) {
  const [out, h] = [[0], 0.1e-9]
  let [drop, amps] = [0, 0]
  for (let k = 1; k <= 3000; k++) {
    const t = k / 10
    amps += (h * (drop - 0.3 * amps)) / 10e-9
    drop += (h * ((t > 20 && t < 62 ? 0.1 : 0) - amps)) / c
    if (k % 10 === 0) out.push(drop)
  }
  return out
}
/** The chip's own 2 nF, without and with 100 nF beside it. */
const BARE = dip(2e-9)
const HELD = dip(102e-9)

/** A net label: a flag on the end of a wire, pointing back along it. */
function Net({ x, y, side = 1, color, children }: { x: number; y: number; side?: 1 | -1; color?: string; children: string }) {
  return (
    <>
      <path d={`M${x} ${y}l${8 * side} -11h${44 * side}v22h${-44 * side}z`} className="fill-popover" stroke={color ?? INK} strokeOpacity={color ? 1 : 0.44} strokeWidth={STROKE.thin} strokeLinejoin="round" />
      <Word x={x + 30 * side} y={y} size={13} middle color={color}>
        {children}
      </Word>
    </>
  )
}

export default {
  // the same three parts drawn the American way (above) and to IEC (below): resistor, electrolytic capacitor, AND gate
  symbols: (
    <>
      <Line d="M24 90H296" tone="soft" dash />
      <Circuit scale={1.3}>
        <Resistor x={49} y={39} />
        <Resistor x={49} y={99} variant="iec" />
        <path d="M94 39H119M119 27V51M130 39H154M133 27Q127 39 133 51M107 27V33M104 30H110" />
        <Capacitor x={124} y={99} polarized />
        <Gate type="and" x={197} y={39} />
        <path d="M167 91H183M167 107H183M211 99H227M183 85H211V113H183Z" />
      </Circuit>
      <Word x={256.1} y={128.7} size={17} middle>
        &amp;
      </Word>
    </>
  ),

  // two chips with nothing drawn between them: wires that carry the same name are one wire
  "reading-schematics": (
    <>
      <Circuit>
        <Wire points={[[72, 64], [84, 64]]} />
        <Wire points={[[72, 116], [84, 116]]} />
        <Wire points={[[236, 64], [248, 64]]} />
        <Wire points={[[236, 116], [248, 116]]} />
      </Circuit>
      <Net x={84} y={64} color={trace.second}>
        SDA
      </Net>
      <Net x={236} y={64} side={-1} color={trace.second}>
        SDA
      </Net>
      <Net x={84} y={116}>SCL</Net>
      <Net x={236} y={116} side={-1}>
        SCL
      </Net>
      <Box x={24} y={40} w={48} h={100} size={15}>
        U1
      </Box>
      <Box x={248} y={40} w={48} h={100} size={15}>
        U2
      </Box>
    </>
  ),

  // a chip gulps 100 mA: without a capacitor its supply dips and rings, with 100 nF at the pin it hardly moves
  "common-blocks": (
    <>
      <Circuit>
        <Rail x={42} y={40} />
        <Wire points={[[42, 40], [42, 76]]} />
        <Wire points={[[42, 58], [108, 58]]} />
        <Junction x={42} y={58} />
        <Capacitor x={42} y={94} rot={90} />
        <Ground x={42} y={124} />
      </Circuit>
      <Box x={108} y={40} w={44} h={92} />
      <Word x={62} y={94} size={13} middle start tone="mid">
        100 nF
      </Word>
      <Curve x={172} y={30} w={124} h={120} to={300} steps={300} f={(t) => 0.55 - BARE[Math.round(t)] / 0.75} tone="mid" width={STROKE.join} />
      <Curve x={172} y={30} w={124} h={120} to={300} steps={300} f={(t) => 0.55 - HELD[Math.round(t)] / 0.75} color={trace.voltage} />
    </>
  ),

  // a regulator's input: up to 12 V it is guaranteed to work, up to 15 V nothing is promised, beyond that it may be destroyed
  datasheets: (
    <>
      <Bar x={24} y={70} w={172} h={40} r={4} color={trace.good} tone="ink" />
      <Bar x={198} y={70} w={42} h={40} r={0} />
      <Bar x={242} y={70} w={54} h={40} r={4} color={trace.power} tone="ink" />
      <Mark x={110} y={46} ok r={10} />
      <Mark x={269} y={46} r={10} />
      <Word x={219} y={46} size={18} middle tone="mid">
        ?
      </Word>
      <Line d="M24 116V124M197 116V124M241 116V124" tone="mid" />
      <Word x={24} y={138} size={14} middle start tone="mid">
        0
      </Word>
      <Word x={197} y={138} size={14} middle>
        12 V
      </Word>
      <Word x={241} y={138} size={14} middle>
        15 V
      </Word>
    </>
  ),
} satisfies ChapterArt
