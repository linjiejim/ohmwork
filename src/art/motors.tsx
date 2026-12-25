import { Arrow, Axes, Bar, Dot, Line, STROKE, Word, range, type ChapterArt } from "jim-learn/kit/art"
import { trace } from "@/lab/colors"
import { STEPS } from "@/widgets/motors/brushless"
import { respond } from "@/widgets/motors/servo"
import { increment } from "@/widgets/motors/stepper"
import { NO_LOAD_RPM, STALL_A, STALL_NM, rpm, steady } from "@/widgets/motors/dc"
import { Ground, Junction, Meter, Mosfet, Rail, Wire } from "@/lab/schematic"
import { Circuit, Flow, Say } from "./parts"

/** The chapter's motor on 12 V: x is the load up to the stall torque, both lines share the height. */
const X = (torque: number) => 44 + (236 * torque) / STALL_NM
const Y = (share: number) => 146 - 112 * share
const free = steady(12, 0)
const best = steady(12, 9.64e-3)

/** A servo told to go from 0° to 90° with something heavy on its arm. */
const swing = respond({ from: 0, target: 90, full: 25, inertia: 6, load: 0 }).points.filter((_, i) => i % 10 === 0)

const PHASE = [trace.current, trace.good, trace.fourth]

export default {
  // speed falls and current climbs with the load, straight lines both; the motor belongs where the dots are, not at the far end
  "dc-motor": (
    <>
      <Axes x={44} y={24} w={248} h={122} />
      <Line d={`M${X(0)} ${Y(rpm(free.w) / NO_LOAD_RPM)}L${X(STALL_NM)} ${Y(0)}`} color={trace.second} width={STROKE.subject} />
      <Line d={`M${X(0)} ${Y(free.i / STALL_A)}L${X(STALL_NM)} ${Y(1)}`} color={trace.current} width={STROKE.subject} />
      <Line d={`M${X(9.64e-3)} ${Y(1)}V146`} tone="soft" dash />
      <Dot x={X(9.64e-3)} y={Y(rpm(best.w) / NO_LOAD_RPM)} r={6} color={trace.second} tone="ink" />
      <Dot x={X(9.64e-3)} y={Y(best.i / STALL_A)} r={6} color={trace.current} tone="ink" />
      <Word x={X(9.64e-3) + 14} y={Y(0.9)} size={14} middle start color={trace.second}>
        6840 r/min
      </Word>
      <Word x={X(9.64e-3) + 14} y={Y(0.14)} size={14} middle start color={trace.current}>
        0.86 A
      </Word>
      <Word x={X(STALL_NM) - 12} y={Y(1) - 2} size={14} middle end color={trace.current}>
        5.08 A
      </Word>
      <Word x={168} y={160} size={13} middle tone="mid">
        <Say zh="负载" en="load" />
      </Word>
    </>
  ),

  // the diagonal pair is on: current goes down through Q1, across the motor from left to right, and down through Q4
  "h-bridge": (
    <>
      <Circuit y={2} x={22} scale={0.72}>
        <Rail x={190} y={24} />
        <Ground x={190} y={196} />
        <Wire points={[[190, 24], [80, 24], [80, 30]]} />
        <Wire points={[[190, 24], [300, 24], [300, 30]]} />
        <Wire points={[[80, 90], [80, 130]]} />
        <Wire points={[[300, 90], [300, 130]]} />
        <Wire points={[[80, 190], [80, 196], [300, 196], [300, 190]]} />
        <Wire points={[[80, 110], [160, 110]]} />
        <Wire points={[[220, 110], [300, 110]]} />
        <Mosfet x={66} y={60} />
        <g opacity={0.4}>
          <Mosfet x={66} y={160} />
        </g>
        <g transform="translate(380 0) scale(-1 1)">
          <g opacity={0.4}>
            <Mosfet x={66} y={60} />
          </g>
          <Mosfet x={66} y={160} />
        </g>
        <Meter x={190} y={110} letter="M" />
        <Junction x={80} y={110} />
        <Junction x={300} y={110} />
      </Circuit>
      <Flow points={[[158.8, 19.3], [79.6, 19.3], [79.6, 23.6]]} />
      <Flow points={[[79.6, 66.8], [79.6, 81.2], [137.2, 81.2]]} />
      <Flow points={[[180.4, 81.2], [238, 81.2], [238, 95.6]]} />
      <Flow points={[[238, 138.8], [238, 143.1], [158.8, 143.1]]} />
    </>
  ),

  // both phases on: the field stands midway between two poles, and the magnet has just come round to it
  stepper: (
    <>
      <g transform="translate(108 88)">
        <circle r={46} fill="none" stroke="var(--foreground)" strokeOpacity={0.2} strokeWidth={STROKE.thin} />
        {[0, 90, 180, 270].map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <Bar x={52} y={-15} w={18} h={30} r={3} color={a === 0 || a === 270 ? trace.fourth : trace.third} />
          </g>
        ))}
        <g transform="rotate(-45)">
          <Bar x={-38} y={-9} w={38} h={18} r={3} tone="soft" />
          <Bar x={0} y={-9} w={38} h={18} r={3} color={trace.second} />
        </g>
      </g>
      <Arrow x={108} y={88} to={[142, 54]} color={trace.voltage} width={STROKE.subject} />
      {range(4).map((i) => (
        <g key={i}>
          <Bar x={204 + i * 26} y={134 - 96 * increment(2 ** i)} w={16} h={96 * increment(2 ** i)} r={2} color={trace.second} />
          <Word x={212 + i * 26} y={150} size={13} middle tone="mid">
            {i ? `1/${2 ** i}` : "1"}
          </Word>
        </g>
      ))}
    </>
  ),

  // the pulse asks for 90°; the arm runs past it, comes back and settles
  servo: (
    <>
      <Line d="M24 60H36V28H72V60H112" color={trace.voltage} width={STROKE.join} />
      <Word x={54} y={76} size={14} middle>
        1.5 ms
      </Word>
      <g transform="translate(68 142)">
        <Line d="M-38 0a38 38 0 0 1 76 0" tone="soft" />
        <Bar x={-20} y={0} w={40} h={16} r={3} tone="soft" />
        <Line d="M0 0V-32" color={trace.second} width={7} />
        <Dot x={0} y={0} r={4.5} tone="ink" />
      </g>
      <Axes x={136} y={24} w={160} h={124} />
      <Line d="M136 62H296" color={trace.voltage} dash width={STROKE.join} />
      <Line d={swing.map(([t, a], i) => `${i ? "L" : "M"}${(136 + 160 * t).toFixed(1)} ${(148 - (a / 90) * 86).toFixed(1)}`).join("")} color={trace.second} width={STROKE.subject} />
      <Word x={292} y={50} size={14} middle end color={trace.voltage}>
        90°
      </Word>
    </>
  ),

  // step 1 of six: A to the supply, B to ground, C floating; the table is the whole turn, one column per 60°
  brushless: (
    <>
      <g transform="translate(92 88)">
        <circle r={58} fill="none" stroke="var(--foreground)" strokeOpacity={0.44} strokeWidth={STROKE.join} />
        {STEPS[0].map((leg, i) => (
          <g key={i} transform={`rotate(${i * 120})`}>
            {leg ? <Bar x={-15} y={-54} w={30} h={17} r={3} color={PHASE[i]} /> : <Line d="M-15 -54h30v17h-30Z" tone="mid" dash />}
          </g>
        ))}
        <g transform="rotate(60)">
          <Bar x={-7} y={0} w={14} h={30} r={3} tone="soft" />
          <Bar x={-7} y={-30} w={14} h={30} r={3} color={trace.second} />
        </g>
      </g>
      {["A", "B", "C"].map((name, row) => (
        <g key={name}>
          <Word x={176} y={52 + row * 40} size={15} middle color={PHASE[row]}>
            {name}
          </Word>
          <Line d={`M192 ${52 + row * 40}h102`} tone="soft" />
          {STEPS.map((step, k) =>
            step[row] ? <Bar key={k} x={193 + k * 17} y={step[row] > 0 ? 38 + row * 40 : 52 + row * 40} w={15} h={14} r={2} color={PHASE[row]} /> : null,
          )}
        </g>
      ))}
    </>
  ),
} satisfies ChapterArt
