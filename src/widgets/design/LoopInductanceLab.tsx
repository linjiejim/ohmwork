import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Plot, Readout, Schematic, SliderField, Tex, Wire, formatSI, percent, sig, trace } from "@/lab"

/*
 * A decoupling capacitor at distance d from a chip's supply pin.
 *   loop inductance  L ≈ 1 nH per mm of distance   (rule of thumb, a rough estimate)
 *   spike on the pin V = L · di/dt,  di = 100 mA switching in t_r
 */
const NH_PER_MM = 1
const DI = 0.1
const VDD = 3.3

/** Pads are drawn neutral so they never read as part of the coloured loop. */
const PAD = "var(--muted-foreground)"

/** Spike in volts for a distance in mm and an edge time in ns. */
const spike = (d: number, tr: number) => (NH_PER_MM * d * 1e-9 * DI) / (tr * 1e-9)

const COPY = {
  zh: {
    good: (d: number, l: string, tr: number, v: string) => `电容离电源脚 ${d} mm，回路电感约 ${l} nH。100 mA 在 ${tr} ns 里跳变，只激起 ${v} 的尖峰，不到 3.3 V 的 5%，芯片感觉不到。`,
    warn: (v: string, d: number) => `尖峰 ${v}，超过了 3.3 V 的 5%。电流跳变的那几纳秒里，电只能从这颗电容来，却被 ${d} mm 走线的电感挡了一下。把电容再挪近些。`,
    bad: (v: string, share: string, over: boolean) =>
      `尖峰 ${v}，是 3.3 V 的 ${share}。电源脚上这样晃，逻辑电平会被搅乱，ADC 读数乱跳，严重时芯片复位。${over ? "按公式算已经超过了电源电压，实际上电压早被拉垮了。" : ""}这颗电容离得太远，等于没放。`,
    title: "去耦电容离多远",
    hint: "把电容拉远、把电流跳变调快，看电源脚上的尖峰。回路电感按每毫米约 1 nH 粗略估算。",
    picture: (d: number) => `俯视图：去耦电容离芯片电源脚 ${d} mm，电容、电源脚和地脚围成一个电流回路`,
    via: "地孔",
    chip: "芯片",
    loop: "电流回路",
    xLabel: "电容到电源脚的距离 (mm)",
    yLabel: "电压尖峰 (mV)",
    series: (tr: number) => `100 mA 在 ${tr} ns 内跳变`,
    fivePct: "3.3 V 的 5%",
    offChart: (v: string) => `${v}（超出图外）`,
    distance: "电容到电源脚的距离 d",
    edge: "电流跳变用的时间",
    inductance: "回路电感（粗估）",
    about: (l: string) => `约 ${l} nH`,
    slew: "电流变化率",
    spike: "电源脚上的尖峰",
    ofRail: (share: string) => `3.3 V 的 ${share}`,
  },
  en: {
    good: (d: number, l: string, tr: number, v: string) =>
      `The capacitor is ${d} mm from the supply pin, a loop inductance of about ${l} nH. A 100 mA step in ${tr} ns stirs up only a ${v} spike, under 5% of 3.3 V, which the chip won't notice.`,
    warn: (v: string, d: number) =>
      `A ${v} spike, more than 5% of 3.3 V. During the few nanoseconds the current changes, the charge can only come from this capacitor, and the inductance of ${d} mm of trace holds it back. Move the capacitor closer.`,
    bad: (v: string, share: string, over: boolean) =>
      `A ${v} spike, ${share} of 3.3 V. With the supply pin shaking like this, logic levels get scrambled, ADC readings jump around, and at worst the chip resets.${over ? " By the formula it's beyond the supply voltage itself; in reality the voltage has long since collapsed." : ""} This capacitor is so far away it might as well not be there.`,
    title: "How far is the decoupling capacitor",
    hint: "Move the capacitor away and make the current step faster, and watch the spike on the supply pin. The loop inductance is a rough estimate of about 1 nH per millimeter.",
    picture: (d: number) => `Top view: the decoupling capacitor is ${d} mm from the chip's supply pin; the capacitor, the supply pin and the ground pin form a current loop`,
    via: "GND via",
    chip: "Chip",
    loop: "Loop",
    xLabel: "Capacitor to supply pin (mm)",
    yLabel: "Voltage spike (mV)",
    series: (tr: number) => `100 mA step in ${tr} ns`,
    fivePct: "5% of 3.3 V",
    offChart: (v: string) => `${v} (off the chart)`,
    distance: "Capacitor to supply pin, d",
    edge: "Time the current step takes",
    inductance: "Loop inductance (rough)",
    about: (l: string) => `About ${l} nH`,
    slew: "Rate of current change",
    spike: "Spike on the supply pin",
    ofRail: (share: string) => `${share} of 3.3 V`,
  },
}

/** How far the decoupling capacitor sits from the pin decides how big the supply spike is. */
export function LoopInductanceLab() {
  const t = useCopy(COPY)
  const [d, setD] = React.useState(10)
  const [tr, setTr] = React.useState(5)

  const lNh = NH_PER_MM * d
  const v = spike(d, tr)
  const ratio = v / VDD
  const tone = ratio <= 0.05 ? "good" : ratio <= 0.1 ? "warn" : "bad"
  const loopColor = tone === "good" ? trace.good : tone === "warn" ? "var(--warning)" : "var(--destructive)"

  /*
   * Picture (340 × 168), top view:
   *   chip body 252..316 × 38..122; its VDD pin ends at (242, 62), its GND pin at (242, 98).
   *   capacitor: right edge xr = 242 − (6 + 5.4·d), centre cx = xr − 10   (d = 1 → cx 220.6, d = 30 → cx 64)
   *     pads cx±10 × 54..68 (VDD) and 92..106 (GND), body cx±8 × 68..92
   *   loop: (cx, 62) → (262, 62) → (262, 98) → (cx, 98) → back up through the capacitor
   *   supply comes in from the top at (cx, 16); ground via at (cx, 119)
   *   dimension line at y = 140 from xr to 242, text at y = 158
   */
  const xr = 242 - (6 + 5.4 * d)
  const cx = xr - 10
  const note =
    tone === "good"
      ? t.good(d, sig(lNh, 3), tr, formatSI(v, "V"))
      : tone === "warn"
        ? t.warn(formatSI(v, "V"), d)
        : t.bad(formatSI(v, "V"), percent(ratio), v > VDD)

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setD(10)
        setTr(5)
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @2xl:grid-cols-[auto_minmax(0,1fr)]">
          <Schematic width={340} height={168} minScale={0.8} label={t.picture(d)}>
            {/* the loop: tinted area, then the path the fast current takes */}
            <rect x={cx} y={62} width={262 - cx} height={36} fill={loopColor} opacity={0.14} stroke="none" />
            <Wire points={[[cx, 62], [262, 62], [262, 98], [cx, 98], [cx, 62]]} current={1} scale={1} color={loopColor} width={3} />
            {/* supply coming in, and the capacitor's ground via */}
            <path d={`M${cx} 16V54M${cx} 106V114`} />
            <circle cx={cx} cy={119} r={5} fill="var(--background)" />
            <circle cx={cx} cy={119} r={1.5} fill="currentColor" stroke="none" />
            <Label x={cx + 8} y={28} anchor="start" color={trace.voltage}>
              3.3 V
            </Label>
            <Label x={cx - 10} y={123.5} anchor="end" muted>
              {t.via}
            </Label>
            {/* capacitor: two pads and the body */}
            <rect x={cx - 10} y={54} width={20} height={14} fill={PAD} stroke="none" />
            <rect x={cx - 10} y={92} width={20} height={14} fill={PAD} stroke="none" />
            <rect x={cx - 8} y={68} width={16} height={24} fill="var(--background)" strokeWidth={1.25} />
            <Label x={cx} y={84.5} size={12}>
              C
            </Label>
            {/* chip */}
            <path d="M316 56H326M316 80H326M316 104H326" />
            <rect x={252} y={38} width={64} height={84} rx={3} fill="var(--background)" />
            <Label x={258} y={66.5} anchor="start" size={12} muted>
              VDD
            </Label>
            <Label x={258} y={102.5} anchor="start" size={12} muted>
              GND
            </Label>
            <Label x={294} y={86} weight={600}>
              {t.chip}
            </Label>
            {d >= 10 && (
              <Label x={(cx + 10 + 242) / 2} y={84.5} color={loopColor}>
                {t.loop}
              </Label>
            )}
            {/* distance */}
            <path d={`M${xr} 140H242M${xr} 134V146M242 134V146`} stroke="var(--muted-foreground)" strokeWidth={1.25} />
            <Label x={(xr + 242) / 2} y={160} muted>
              d = {d} mm
            </Label>
          </Schematic>
          <Plot
            height={210}
            x={{ min: 0, max: 30, label: t.xLabel }}
            y={{ min: 0, max: 1000, label: t.yLabel }}
            series={[{ fn: (x) => spike(x, tr) * 1000, label: t.series(tr), color: trace.voltage }]}
            lines={[
              { y: 165, label: t.fivePct },
              { y: 330, label: "10%" },
            ]}
            markers={[{ x: d, y: Math.min(v * 1000, 1000), label: v > 1 ? t.offChart(formatSI(v, "V")) : formatSI(v, "V"), color: trace.voltage }]}
          />
        </div>
      </LabStage>
      <LabControls>
        <SliderField label={t.distance} value={d} onChange={setD} min={1} max={30} step={1} format={(x) => `${x} mm`} />
        <SliderField label={t.edge} value={tr} onChange={setTr} min={1} max={10} step={0.5} format={(x) => `${x} ns`} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.inductance} value={t.about(sig(lNh, 3))} />
        <Readout label={t.slew} value={`${sig((DI / tr) * 1000, 3)} A/μs`} sub={<Tex>{String.raw`100\,\mathrm{mA} / ${tr}\,\mathrm{ns}`}</Tex>} color={trace.current} />
        <Readout label={t.spike} value={formatSI(v, "V")} sub={t.ofRail(percent(ratio, ratio < 0.1 ? 1 : 0))} color={trace.voltage} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
