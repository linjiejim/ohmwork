import * as React from "react"
import { useCopy } from "@/i18n/react"
import { ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, PlayButton, Readout, Segmented, SliderField, SwitchField, TAU, clamp, formatSI, sig, trace, usePlayback, useTime, useWidth } from "@/lab"

/*
 * A simulated oscilloscope. The signal is 1 kHz (square, sine or PWM); the
 * screen is 10 × 8 divisions with 0 V two divisions above the bottom edge.
 *
 * Trigger model (rising edge): when the trigger is on and its level lies
 * strictly between the signal's minimum and maximum, every sweep starts so
 * that the signal crosses the level, rising, at the centre of the screen: the
 * picture stands still. Otherwise the scope free-runs and each sweep starts
 * at a different phase, shown as a steady drift.
 */
const PERIOD = 1e-3
const TIME_DIVS = [50e-6, 100e-6, 200e-6, 500e-6, 1e-3, 2e-3, 5e-3]
const VOLT_DIVS = [0.2, 0.5, 1, 2, 5]
/** Divisions of screen above and below the 0 V line. */
const DIV_UP = 6
const DIV_DOWN = 2

type Kind = "square" | "sine" | "pwm"
const SIGNALS: Record<Kind, { lo: number; hi: number; duty: number }> = {
  square: { lo: 0, hi: 3.3, duty: 0.5 },
  sine: { lo: -1.5, hi: 1.5, duty: 0 },
  pwm: { lo: 0, hi: 5, duty: 0.25 },
}

const COPY = {
  zh: {
    names: { square: "方波", sine: "正弦波", pwm: "PWM" } satisfies Record<Kind, string>,
    square: "方波",
    sine: "正弦波",
    clipped: "波形超出了屏幕，被边缘削掉了一截：把垂直档位调大。",
    small: "波形还占不到 1 格，读不准：把垂直档位调小。",
    crowded: (n: string) => `一屏挤了 ${n} 个周期，看不清细节：把时基调小。`,
    partial: "一屏装不下一个完整的周期：把时基调大。",
    off: "触发关着。示波器每扫一屏，都从随便哪个时刻开始画，每一屏的起点都不一样，看上去波形就在屏幕上跑。",
    outside: (level: string, lo: string, hi: string) => `触发电平 ${level} 在信号的范围（${lo} 到 ${hi}）之外。信号永远碰不到这条线，示波器等不来触发。这里模拟的是常用的 Auto 模式：等不到就自己扫，波形照样跑；换成 Normal 模式，屏幕会停在上一次触发的画面。`,
    locked: (level: string) => `每一屏都从「信号上升着穿过 ${level}」的那一刻对齐，画的总是同一段，所以波形站住了。`,
    title: "示波器",
    hint: "先打开触发，把触发电平拖进、拖出信号的范围；再调时基和垂直档位，把波形摆到合适的大小。",
    screen: (name: string, stable: boolean) => `示波器屏幕：1 kHz ${name}，${stable ? "已触发，波形稳定" : "未触发，波形在滚动"}`,
    perDiv: (v: string) => `${v}/格`,
    triggered: "已触发",
    untriggered: "未触发",
    stripOn: "已触发",
    stripOff: "未触发",
    signal: "被测信号（都是 1 kHz）",
    signalAria: "被测信号",
    trigger: "触发（上升沿）",
    triggerHint: "对齐每一屏的起点",
    timebase: "时基（横向每格）",
    vertical: "垂直档位（纵向每格）",
    level: "触发电平",
    freq: "频率",
    period: (divs: string, tdiv: string) => `一个周期 ${divs} 格 × ${tdiv}`,
    vpp: "峰峰值",
    vppSub: (divs: string, vdiv: string) => `${divs} 格 × ${vdiv}`,
    trig: "触发",
    stable: "波形稳定",
    freeRun: "自由运行",
    freeRunAuto: "Auto 模式下自由运行",
  },
  en: {
    names: { square: "square wave", sine: "sine wave", pwm: "PWM" },
    square: "Square",
    sine: "Sine",
    clipped: "The waveform runs off the screen and its edges are cut off: increase the volts per division.",
    small: "The waveform takes up less than 1 division and can't be read accurately: decrease the volts per division.",
    crowded: (n: string) => `${n} cycles are crammed onto one screen, too many to see detail: decrease the time base.`,
    partial: "One screen can't hold a whole cycle: increase the time base.",
    off: "The trigger is off. Each sweep starts drawing at whatever moment it happens to start, so every screen begins somewhere different and the waveform seems to run across the screen.",
    outside: (level: string, lo: string, hi: string) =>
      `The ${level} trigger level is outside the signal's range (${lo} to ${hi}). The signal never reaches the line, so the scope never gets a trigger. This simulates the usual Auto mode: it gives up waiting and sweeps on its own, so the waveform keeps running; in Normal mode the screen would hold the last triggered picture instead.`,
    locked: (level: string) => `Every screen is lined up on the moment the signal rises through ${level}, so it always draws the same stretch and the waveform stands still.`,
    title: "Oscilloscope",
    hint: "First turn on the trigger and drag the trigger level into and out of the signal's range; then set the time base and the volts per division to get the waveform to a good size.",
    screen: (name: string, stable: boolean) => `Oscilloscope screen: 1 kHz ${name}, ${stable ? "triggered and stable" : "not triggered, scrolling"}`,
    perDiv: (v: string) => `${v}/div`,
    triggered: "Triggered",
    untriggered: "Not triggered",
    stripOn: "Triggered",
    stripOff: "Free run",
    signal: "Signal (all 1 kHz)",
    signalAria: "Signal",
    trigger: "Trigger (rising edge)",
    triggerHint: "Lines up where each screen starts",
    timebase: "Time base (per horizontal division)",
    vertical: "Volts per division (vertical)",
    level: "Trigger level",
    freq: "Frequency",
    period: (divs: string, tdiv: string) => `One cycle: ${divs} div × ${tdiv}`,
    vpp: "Peak-to-peak",
    vppSub: (divs: string, vdiv: string) => `${divs} div × ${vdiv}`,
    trig: "Trigger",
    stable: "Waveform stable",
    freeRun: "Free-running",
    freeRunAuto: "Free-running in Auto mode",
  },
}

const pick = (list: number[], index: number) => list[clamp(Math.round(index), 0, list.length - 1)]

/** Screen path for the window [t0, t0 + span]; x(t) and y(v) map to pixels. */
function tracePath(kind: Kind, t0: number, span: number, x: (t: number) => number, y: (v: number) => number): string {
  const def = SIGNALS[kind]
  if (kind === "sine") {
    const n = 1200
    let d = ""
    for (let i = 0; i <= n; i++) {
      const t = t0 + (span * i) / n
      d += `${i ? "L" : "M"}${x(t).toFixed(1)} ${y(def.hi * Math.sin((TAU * t) / PERIOD)).toFixed(1)}`
    }
    return d
  }
  // square and PWM: exact edges, rising at k·T and falling at (k + duty)·T
  const first = Math.floor(t0 / PERIOD)
  const phase = t0 / PERIOD - first
  let d = `M${x(t0).toFixed(1)} ${y(phase < def.duty ? def.hi : def.lo).toFixed(1)}`
  for (let k = first; k * PERIOD <= t0 + span; k++) {
    for (const [t, v] of [
      [k * PERIOD, def.hi],
      [(k + def.duty) * PERIOD, def.lo],
    ]) {
      if (t > t0 && t < t0 + span) d += `H${x(t).toFixed(1)}V${y(v).toFixed(1)}`
    }
  }
  return `${d}H${x(t0 + span).toFixed(1)}`
}

/** Time base, vertical scale and trigger on a 1 kHz signal: why a waveform stands still or runs away. */
export function ScopeLab() {
  const t = useCopy(COPY)
  const [kind, setKind] = React.useState<Kind>("square")
  const [ti, setTi] = React.useState(2)
  const [vi, setVi] = React.useState(2)
  const [level, setLevel] = React.useState(1)
  const [trig, setTrig] = React.useState(false)
  const playback = usePlayback()
  const [ref, width] = useWidth<HTMLDivElement>(420)

  const sigDef = SIGNALS[kind]
  const tdiv = pick(TIME_DIVS, ti)
  const vdiv = pick(VOLT_DIVS, vi)
  const inRange = level > sigDef.lo && level < sigDef.hi
  const stable = trig && inRange
  const time = useTime(playback.playing && !stable)

  // the instant the signal rises through the trigger level, within one period
  const tTrig = kind === "sine" ? (Math.asin(clamp(level / sigDef.hi, -1, 1)) / TAU) * PERIOD : 0
  // free-running: the picture starts at an arbitrary phase and slides at 1.7 divisions per second
  const tCentre = stable ? tTrig : (1.3 + time * 1.7) * tdiv
  const span = 10 * tdiv
  const t0 = tCentre - span / 2

  /*
   * Screen geometry (pixels): grid starts at (34, 14) and is 10 × 8 squares of
   * `div`; the left margin holds the "0 V" marker, the right one the trigger
   * arrow, the strip below the scale read-outs.
   */
  const w = clamp(width, 240, 448)
  const gx = 34
  const gy = 14
  const div = (w - gx - 14) / 10
  const gw = div * 10
  const gh = div * 8
  const h = gy + gh + 26
  const yZero = gy + DIV_UP * div
  const xOf = (t: number) => gx + ((t - t0) / span) * gw
  const yOf = (v: number) => clamp(yZero - (v / vdiv) * div, gy, gy + gh)
  const path = tracePath(kind, t0, span, xOf, yOf)
  const yLevel = yZero - (level / vdiv) * div
  const levelOnScreen = yLevel >= gy && yLevel <= gy + gh
  const levelColor = stable ? trace.good : "var(--warning)"

  const vpp = sigDef.hi - sigDef.lo
  const cycles = span / PERIOD
  const clipped = sigDef.hi / vdiv > DIV_UP || -sigDef.lo / vdiv > DIV_DOWN
  let scale = ""
  if (clipped) scale = t.clipped
  else if (vpp / vdiv < 1) scale = t.small
  else if (cycles > 20) scale = t.crowded(sig(cycles, 2))
  else if (cycles < 1) scale = t.partial

  let note: string
  if (!trig) note = t.off
  else if (!inRange) note = t.outside(formatSI(level, "V"), formatSI(sigDef.lo, "V"), formatSI(sigDef.hi, "V"))
  else note = t.locked(formatSI(level, "V"))

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      actions={<PlayButton playback={playback} />}
      onReset={() => {
        setKind("square")
        setTi(2)
        setVi(2)
        setLevel(1)
        setTrig(false)
      }}
    >
      <LabStage>
        <div ref={ref} className="mx-auto w-full max-w-md min-w-0">
          <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={t.screen(t.names[kind], stable)} className="block max-w-full select-none">
            <rect x={gx} y={gy} width={gw} height={gh} fill="var(--background)" stroke="none" />
            <g stroke="var(--border)" strokeWidth={1}>
              {Array.from({ length: 11 }, (_, i) => (
                <line key={`v${i}`} x1={gx + i * div} x2={gx + i * div} y1={gy} y2={gy + gh} />
              ))}
              {Array.from({ length: 9 }, (_, i) => (
                <line key={`h${i}`} x1={gx} x2={gx + gw} y1={gy + i * div} y2={gy + i * div} />
              ))}
            </g>
            {/* centre cross-hair, a little stronger than the grid */}
            <path d={`M${gx + 5 * div} ${gy}V${gy + gh}M${gx} ${gy + 4 * div}H${gx + gw}`} stroke="var(--input)" strokeWidth={1} fill="none" />
            <rect x={gx} y={gy} width={gw} height={gh} fill="none" stroke="var(--input)" strokeWidth={1} />
            {/* 0 V reference */}
            <path d={`M${gx - 7} ${yZero - 4}L${gx - 1} ${yZero}L${gx - 7} ${yZero + 4}Z`} fill={trace.voltage} stroke="none" />
            <text x={gx - 10} y={yZero + 4} textAnchor="end" className="tabular fill-muted-foreground text-caption">
              0 V
            </text>
            {/* trigger level and trigger position */}
            {trig && levelOnScreen && (
              <g>
                <line x1={gx} x2={gx + gw} y1={yLevel} y2={yLevel} stroke={levelColor} strokeWidth={1.25} strokeDasharray="4 4" />
                <path d={`M${gx + gw + 9} ${yLevel - 4.5}L${gx + gw + 2} ${yLevel}L${gx + gw + 9} ${yLevel + 4.5}Z`} fill={levelColor} stroke="none" />
              </g>
            )}
            {trig && <path d={`M${gx + 5 * div - 4.5} ${gy - 9}L${gx + 5 * div} ${gy - 2}L${gx + 5 * div + 4.5} ${gy - 9}Z`} fill={levelColor} stroke="none" />}
            {/* the trace */}
            <path d={path} fill="none" stroke={trace.voltage} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {/* scale read-outs, like the strip along the bottom of a real screen */}
            <g className="tabular text-caption">
              <text x={gx} y={gy + gh + 18} className="fill-muted-foreground">
                {t.perDiv(formatSI(vdiv, "V"))}
              </text>
              <text x={gx + gw / 2} y={gy + gh + 18} textAnchor="middle" className="fill-muted-foreground">
                {t.perDiv(formatSI(tdiv, "s"))}
              </text>
              <text x={gx + gw} y={gy + gh + 18} textAnchor="end" fill={levelColor} className="font-medium">
                {stable ? t.stripOn : t.stripOff}
              </text>
            </g>
          </svg>
        </div>
      </LabStage>
      <LabControls>
        <ControlField label={t.signal}>
          <Segmented aria-label={t.signalAria} value={kind} onValueChange={setKind} options={[{ value: "square", label: t.square }, { value: "sine", label: t.sine }, { value: "pwm", label: "PWM" }]} />
        </ControlField>
        <SwitchField label={t.trigger} hint={t.triggerHint} checked={trig} onChange={setTrig} />
        <SliderField label={t.timebase} value={ti} onChange={setTi} min={0} max={TIME_DIVS.length - 1} step={1} format={(i) => t.perDiv(formatSI(pick(TIME_DIVS, i), "s"))} />
        <SliderField label={t.vertical} value={vi} onChange={setVi} min={0} max={VOLT_DIVS.length - 1} step={1} format={(i) => t.perDiv(formatSI(pick(VOLT_DIVS, i), "V"))} color={trace.voltage} />
        <SliderField label={t.level} value={level} onChange={setLevel} min={-3} max={6} step={0.1} unit="V" disabled={!trig} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.freq} value="1 kHz" sub={t.period(sig(PERIOD / tdiv, 3), formatSI(tdiv, "s"))} />
        <Readout label={t.vpp} value={formatSI(vpp, "V")} color={trace.voltage} sub={t.vppSub(sig(vpp / vdiv, 3), formatSI(vdiv, "V"))} />
        <Readout label={t.trig} value={stable ? t.triggered : t.untriggered} sub={stable ? t.stable : trig ? t.freeRunAuto : t.freeRun} />
      </LabReadouts>
      <LabNote tone={!stable || scale ? "warn" : "good"}>
        {note}
        {scale && ` ${scale}`}
      </LabNote>
    </Lab>
  )
}
