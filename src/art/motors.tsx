import { Axes, Dot, Line, STROKE, Word, type ChapterArt } from "jim-learn/kit/art"
import { trace } from "@/lab/colors"
import { NO_LOAD_RPM, STALL_A, STALL_NM, rpm, steady } from "@/widgets/motors/dc"
import { Say } from "./parts"

/** The chapter's motor on 12 V: x is the load up to the stall torque, both lines share the height. */
const X = (torque: number) => 44 + (236 * torque) / STALL_NM
const Y = (share: number) => 146 - 112 * share
const free = steady(12, 0)
const best = steady(12, 9.64e-3)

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
} satisfies ChapterArt
