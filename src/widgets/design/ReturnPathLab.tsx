import * as React from "react"
import { useCopy } from "@/i18n/react"
import { catVar } from "@/lib/categorical"
import { Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Readout, Schematic, SliderField, SwitchField, Wire, formatSI, percent, trace, type Pt } from "@/lab"

/*
 * Where does the return current flow in a ground plane? A qualitative sketch,
 * not a field solver. The share that hugs the trace follows the usual
 * "inductive part of an impedance" curve,
 *
 *   s = x / √(1 + x²),   x = f / f_c,   f_c ≈ 30 kHz
 *
 * so the plane is resistive (straight-line return) at 1 kHz and inductive
 * (return under the trace) by 1 MHz, which is the order of magnitude seen on
 * real boards.
 *
 * Canvas 320 × 220, top view:
 *   plane 10..310 × 10..210
 *   driver A box 48..72 × 158..182 (centre 60, 170); receiver B box 248..272 × 158..182 (centre 260, 170)
 *   signal trace (top layer): (60, 158) → (60, 60) → (260, 60) → (260, 158)
 *   low-frequency return: seven arcs from B to A, bulging to y = 170 ± 10, ± 20, ± 30 at mid-span (140..200)
 *   high-frequency return: the trace's path backwards, drawn as a 12 px band under it
 *   slot in the plane: x 156..164, y 10..106; the band then dips around its end through (160, 124)
 */
const FC = 30e3
const PLANE = catVar("amber", true)

const ARCS = [-3, -2, -1, 0, 1, 2, 3].map((k) => ({
  k,
  // quadratic Bézier from B (260, 170) to A (60, 170), control point (160, 170 + 20k)
  points: Array.from({ length: 21 }, (_, n): Pt => {
    const t = n / 20
    return [260 - 200 * t, 170 + 40 * k * t * (1 - t)]
  }),
}))

const UNDER_TRACE = "M260 158V60H60V158"
const AROUND_SLOT = "M260 158V60H208L172 112L160 124L148 112L112 60H60V158"
const EXTRA_LOOP = "M208 60L172 112L160 124L148 112L112 60Z"

const COPY = {
  zh: {
    spread: "散开，走直线",
    both: "两条路都有",
    detour: "被槽逼着绕路",
    under: "紧贴信号线下方",
    low: (f: string, slot: boolean) => `${f} 算低频。对它来说地平面就是一大片电阻，回流电流散开，沿 A、B 之间最短的直线回去。${slot ? "这条槽没挡在直线上，几乎没有影响。" : ""}`,
    mid: (slot: boolean) => `过渡区：一部分电流还在走直线，另一部分已经往信号线下面挤。频率越高，电感说了算的成分越多。${slot ? "往信号线下面挤的那部分，被槽挡住了去路。" : ""}`,
    high: (f: string) => `${f} 算高频。电流挑电感最小的路走，也就是回路面积最小的路：回流电流紧贴在信号线正下方，像影子一样跟着它。`,
    slotted: "高频回流过不了槽，只能绕到槽的尽头再折回来。多出来的这一圈就是一副环形天线：往外辐射，也把外面的干扰收进来；旁边一起绕路的信号还会互相串扰。高速线不要跨过地平面上的槽和分割。",
    title: "回流电流走哪条路",
    hint: "拖动频率，看地平面里的回流电流从「散开走直线」变成「贴着信号线走」；再在地平面上开一条槽。定性示意，不是场仿真。",
    label: "俯视图：信号线在顶层从 A 绕一个弯到 B，回流电流在下面的地平面里从 B 流回 A",
    driver: "驱动",
    receiver: "接收",
    trace: "信号线（顶层）",
    plane: "地平面（整层铜）",
    slot: "开槽",
    bigger: "回路变大",
    out: "信号线里的电流（去）",
    back: "地平面里的回流电流（回）",
    freq: "信号频率",
    slotSwitch: "地平面上开一条槽",
    slotHint: "槽正好横在信号线下面",
    share: "贴着信号线回流的比例（示意）",
    path: "回流电流怎么走",
  },
  en: {
    spread: "Spread out, direct",
    both: "Both paths",
    detour: "Forced around the slot",
    under: "Right under the trace",
    low: (f: string, slot: boolean) =>
      `${f} counts as low frequency. To it the ground plane is one big sheet of resistance, so the return current spreads out and comes back along the shortest straight line between A and B.${slot ? " The slot isn't in that straight path, so it makes almost no difference." : ""}`,
    mid: (slot: boolean) =>
      `The transition zone: some of the current still takes the straight line, and some is already crowding in under the signal trace. The higher the frequency, the more inductance decides.${slot ? " The part crowding in under the trace finds its way blocked by the slot." : ""}`,
    high: (f: string) => `${f} counts as high frequency. The current takes the path of least inductance, which is the path of smallest loop area: the return current hugs the plane right under the signal trace and follows it like a shadow.`,
    slotted: "The high-frequency return can't cross the slot, so it has to go around the end of the slot and come back. That extra loop is a loop antenna: it radiates outward and picks up interference from outside, and other signals detouring alongside it crosstalk with each other. Don't run fast traces across slots or splits in the ground plane.",
    title: "Where does the return current go",
    hint: "Drag the frequency and watch the return current in the ground plane change from “spread out, straight line” to “following the signal trace”; then cut a slot in the plane. A qualitative sketch, not a field simulation.",
    label: "Top view: the signal trace runs on the top layer from A around a bend to B, and the return current flows in the ground plane below from B back to A",
    driver: "Driver",
    receiver: "Load",
    trace: "Top-layer trace",
    plane: "Solid ground plane",
    slot: "Slot",
    bigger: "Bigger loop",
    out: "Current in the signal trace (out)",
    back: "Return current in the ground plane (back)",
    freq: "Signal frequency",
    slotSwitch: "Cut a slot in the ground plane",
    slotHint: "The slot runs right across under the signal trace",
    share: "Share returning under the trace (sketch)",
    path: "Return path",
  },
}

/** Return current in a ground plane: spread out at low frequency, under the trace at high frequency, forced around a slot. */
export function ReturnPathLab() {
  const t = useCopy(COPY)
  const [f, setF] = React.useState(1000)
  const [slot, setSlot] = React.useState(false)

  const x = f / FC
  const s = x / Math.sqrt(1 + x * x)
  const direct = 1 - s

  const where = s < 0.2 ? t.spread : s < 0.8 ? t.both : slot ? t.detour : t.under
  let tone: "neutral" | "good" | "warn" | "bad" = "neutral"
  let note: string
  if (s < 0.2) {
    note = t.low(formatSI(f, "Hz"), slot)
  } else if (s < 0.8) {
    tone = slot ? "warn" : "neutral"
    note = t.mid(slot)
  } else if (!slot) {
    tone = "good"
    note = t.high(formatSI(f, "Hz"))
  } else {
    tone = "bad"
    note = t.slotted
  }

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setF(1000)
        setSlot(false)
      }}
    >
      <LabStage>
        <Schematic width={320} height={220} label={t.label}>
          <rect x={10} y={10} width={300} height={200} rx={6} fill={PLANE} stroke="var(--border)" />
          {/* low-frequency return: fans out around the straight line from B back to A */}
          {direct > 0.02 &&
            ARCS.map((a) => {
              const weight = 1 - 0.18 * Math.abs(a.k)
              return (
                <g key={a.k} opacity={0.2 + 0.8 * direct * weight}>
                  <Wire points={a.points} current={direct * weight} scale={1} color={trace.current} width={1.5} />
                </g>
              )
            })}
          {/* high-frequency return: a band in the plane right under the trace */}
          {s > 0.02 && slot && <path d={EXTRA_LOOP} fill="var(--destructive)" opacity={0.18 * s} stroke="none" />}
          {s > 0.02 && <path d={slot ? AROUND_SLOT : UNDER_TRACE} stroke={trace.current} strokeWidth={12} opacity={0.12 + 0.48 * s} />}
          {slot && <rect x={156} y={10} width={8} height={96} fill="var(--sunken)" stroke="var(--muted-foreground)" strokeWidth={1} />}
          {/* the signal trace on the top layer, current flowing A → B */}
          <Wire points={[[60, 158], [60, 60], [260, 60], [260, 158]]} current={1} scale={1} width={2.5} />
          <rect x={48} y={158} width={24} height={24} rx={3} fill="var(--background)" />
          <rect x={248} y={158} width={24} height={24} rx={3} fill="var(--background)" />
          <Label x={60} y={174.5} weight={600}>
            A
          </Label>
          <Label x={260} y={174.5} weight={600}>
            B
          </Label>
          <Label x={42} y={174.5} anchor="end" muted>
            {t.driver}
          </Label>
          <Label x={278} y={174.5} anchor="start" muted>
            {t.receiver}
          </Label>
          <Label x={105} y={50}>
            {t.trace}
          </Label>
          <Label x={302} y={30} anchor="end" muted>
            {t.plane}
          </Label>
          {slot && (
            <Label x={170} y={46} anchor="start" muted>
              {t.slot}
            </Label>
          )}
          {slot && s > 0.5 && (
            <Label x={132} y={122} anchor="end" color="var(--destructive)">
              {t.bigger}
            </Label>
          )}
        </Schematic>
        <p className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="h-0.5 w-4 bg-foreground" />
            {t.out}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="h-1.5 w-4 rounded-full opacity-60" style={{ background: trace.current }} />
            {t.back}
          </span>
        </p>
      </LabStage>
      <LabControls>
        <SliderField label={t.freq} value={f} onChange={setF} min={100} max={1e8} log unit="Hz" />
        <SwitchField label={t.slotSwitch} hint={t.slotHint} checked={slot} onChange={setSlot} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.freq} value={formatSI(f, "Hz")} />
        <Readout label={t.share} value={percent(s)} color={trace.current} />
        <Readout label={t.path} value={where} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
