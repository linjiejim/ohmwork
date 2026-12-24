import { Arrow, Bar, Box, Curve, Dot, INK, Line, STROKE, Word, range, type ChapterArt } from "jim-learn/kit/art"
import { trace } from "@/lab/colors"
import { Ground, Junction, Rail, Resistor, Switch, Wire } from "@/lab/schematic"
import { Circuit, Signal } from "./parts"

const { sin, tanh } = Math

/** "A" is 0x41, sent low bit first. */
const LETTER = "10000010"
const BIT = 22

/** The controller above the bus; below it a screen, a motion sensor and a thermometer by their addresses. */
const CHIPS = [
  { x: 180, y: 42, name: "MCU" },
  { x: 110, y: 146, name: "0x3C" },
  { x: 180, y: 146, name: "0x68", meant: true },
  { x: 250, y: 146, name: "0x48" },
]

/** Zeros and ones on a line pair, in volts either way from the middle, and the noise both lines pick up. */
const data = (t: number) => [0.09, 0.28, 0.4, 0.67, 0.8].reduce((v, edge) => -v * tanh(70 * (t - edge)), -1)
const noise = (t: number) => 0.34 * sin(46 * t) + 0.24 * sin(83 * t + 1) + 0.14 * sin(127 * t)

export default {
  // nobody presses the button, and the pull-up still gives the pin a level to read: 1. Pressed, the pin is grounded
  gpio: (
    <>
      <Circuit>
        <Rail x={92} y={28} />
        <Resistor x={92} y={58} rot={90} />
        <Switch x={92} y={118} rot={90} />
        <Ground x={92} y={146} />
        <path d="M204 40H190M204 64H190M204 112H190M204 136H190M284 40H298M284 64H298M284 88H298M284 112H298M284 136H298" opacity={0.44} />
        <Wire points={[[92, 88], [204, 88]]} color={trace.voltage} width={STROKE.subject} />
        <Junction x={92} y={88} color={trace.voltage} />
      </Circuit>
      <Box x={204} y={24} w={80} h={128} />
      <Word x={228} y={88} size={24} middle color={trace.voltage}>
        1
      </Word>
      <Word x={72} y={58} size={13} middle end tone="mid">
        10 kΩ
      </Word>
      <Word x={106} y={24} size={13} middle start tone="mid">
        3.3 V
      </Word>
    </>
  ),

  // one byte on the wire: idle high, a low start bit, eight bits sampled in their middles, a high stop bit. It says "A"
  uart: (
    <>
      <Bar x={28 + BIT * 2} y={52} w={BIT * 8} h={68} r={0} color={trace.voltage} tone="faint" />
      <Signal x={28} y={110} h={48} unit={BIT} levels={`10${LETTER}11`} color={trace.voltage} width={STROKE.subject} />
      {[...LETTER].map((bit, i) => (
        <g key={i}>
          <Dot x={28 + BIT * (i + 2.5)} y={bit === "1" ? 62 : 110} r={4} tone="ink" />
          <Word x={28 + BIT * (i + 2.5)} y={138} size={14} middle>
            {bit}
          </Word>
        </g>
      ))}
      <Word x={28 + BIT * 6} y={34} size={20} middle>
        A
      </Word>
    </>
  ),

  // every chip hangs on the same two wires, each held up by a resistor; the address says which one is meant
  i2c: (
    <>
      <Circuit>
        {[
          [34, 104],
          [60, 88],
        ].map(([x, y]) => (
          <g key={x}>
            <Rail x={x} y={30} />
            <Resistor x={x} y={58} rot={90} />
            <Wire points={[[x, 88], [x, y], [262, y]]} />
          </g>
        ))}
        {CHIPS.map(({ x, y, name }) => (
          <g key={name}>
            <Wire points={[[x - 9, y < 88 ? y + 15 : y - 15], [x - 9, 88]]} />
            <Wire points={[[x + 9, y < 88 ? y + 15 : y - 15], [x + 9, 104]]} />
            <Junction x={x - 9} y={88} />
            <Junction x={x + 9} y={104} />
          </g>
        ))}
      </Circuit>
      {CHIPS.map(({ x, y, name, meant }) => (
        <Box key={name} x={x - 30} y={y - 15} w={60} h={30} size={14} color={meant ? trace.voltage : undefined}>
          {name}
        </Box>
      ))}
      <Word x={270} y={88} size={12} middle start tone="mid">
        SDA
      </Word>
      <Word x={270} y={104} size={12} middle start tone="mid">
        SCL
      </Word>
    </>
  ),

  // two eight-bit registers in a ring, three clocks in: with every clock each side pushes a bit out and takes one in
  spi: (
    <>
      <Line d="M296 70H302V134H18V70H24" tone="ink" width={STROKE.join} />
      <Arrow x={146} y={70} w={27} tone="ink" />
      <Line d="M163 128L156 134L163 140" tone="ink" width={STROKE.join} />
      {range(16).map((i) => {
        const mine = i > 2 && i < 11
        return <rect key={i} x={25 + i * 15 + (i > 7 ? 32 : 0)} y={48} width={13} height={44} rx={2} fill={mine ? trace.voltage : INK} fillOpacity={mine ? 1 : 0.2} />
      })}
      <Word x={160} y={38} size={13} middle tone="mid">
        MOSI
      </Word>
      <Word x={160} y={152} size={13} middle tone="mid">
        MISO
      </Word>
    </>
  ),

  // the same noise lands on both wires of a pair; the receiver takes their difference, and it is gone
  "buses-overview": (
    <>
      <Curve x={24} y={16} w={272} h={76} steps={300} f={(t) => 0.5 + (data(t) + noise(t)) / 3.6} tone="ink" width={STROKE.join} />
      <Curve x={24} y={16} w={272} h={76} steps={300} f={(t) => 0.5 + (-data(t) + noise(t)) / 3.6} tone="mid" width={STROKE.join} />
      <Curve x={24} y={104} w={272} h={56} steps={300} f={(t) => 0.5 + data(t) / 2.4} color={trace.voltage} />
    </>
  ),
} satisfies ChapterArt
