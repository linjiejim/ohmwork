import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Bjt, Capacitor, Ground, Junction, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Plot, Port, Rail, Readout, Resistor, Schematic, SliderField, TAU, Tex, Wire, fixed, formatSI, sig, trace } from "@/lab"

const VCC = 12
const RC = 4700
const RE = 470
const BETA = 200
const ALPHA = BETA / (BETA + 1)
const IS = 1.4e-14 // saturation current: VBE ≈ 0.65 V at 1.2 mA
const VT = 0.02585 // thermal voltage at room temperature
const VCE_SAT = 0.2
const I_CUT = 0.08e-3 // below this the transistor is as good as off (its own re has grown past Re)
const WINDOW = 2 // ms: two periods of a 1 kHz sine
const SAMPLES = 400

/**
 * Large-signal model of the stage for a given base voltage.
 * Emitter: vb = VBE + IE·RE with IE = IS·(exp(VBE / VT) − 1), solved by bisection.
 * Collector: VCC − α·IE·RC while active; in saturation it sits VCE_SAT above the emitter.
 */
function stage(vb: number) {
  if (vb <= 0) return { ve: 0, vc: VCC, ic: 0, sat: false }
  let lo = 0
  let hi = Math.min(vb, 0.9)
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2
    if (mid + IS * (Math.exp(mid / VT) - 1) * RE < vb) lo = mid
    else hi = mid
  }
  const ve = Math.max(0, vb - (lo + hi) / 2)
  const active = VCC - ALPHA * (ve / RE) * RC
  const floor = ve + VCE_SAT
  const sat = active < floor
  const vc = sat ? floor : active
  return { ve, vc, ic: (VCC - vc) / RC, sat }
}

/** The load line: every (VCE, IC) pair the resistors allow. */
const loadLine = (vce: number) => (VCC - vce) / (RC + RE / ALPHA)
// where the load line meets saturation
const VE_SAT = (VCC - VCE_SAT) / ((ALPHA * RC) / RE + 1)
const IC_SAT = (VCC - VCE_SAT - VE_SAT) / RC

const volts = (v: number) => `${fixed(v, 2)} V`

const COPY = {
  zh: {
    qSat: (vc: string) => `偏置太高，没有信号时三极管就已经饱和：集电极电压 ${vc}，只比发射极高 0.2 V。输入再怎么变，输出也只是跟着基极小幅晃动，不再放大。把偏置调低。`,
    qCut: `偏置太低，没有信号时三极管几乎不导通（截止），集电极电压贴在电源的 12 V 上。只有输入往上摆的那一小段能把它打开，其余时间输出都是平的。把偏置调高。`,
    idle: (ic: string, vc: string) => `没有输入信号：电路停在静态工作点，集电极电流 ${ic}，集电极电压 ${vc}。`,
    both: "输入太大：输出往下撞到饱和，往上撞到截止，两头都被削平了。减小输入幅度。",
    satClip: (ic: string, vcMin: string) => `工作点偏高（静态电流 ${ic}）：集电极电压往下摆到 ${vcMin} 就饱和了，只比发射极高 0.2 V，再也下不去，波形底部被削平。这叫饱和失真，把偏置调低。`,
    cutClip: (ic: string) => `工作点偏低（静态电流 ${ic}）：电流减到 0 时三极管截止，集电极电压顶在电源的 12 V 上，波形顶部被削平。这叫截止失真，把偏置调高。`,
    clean: (vin: string, vout: string, times: string) => `不失真：输入峰峰值 ${vin}，输出峰峰值 ${vout}，放大约 ${times} 倍。输入往上走时输出往下走，两者反相。`,
    title: "共射放大电路实验台",
    hint: "拖动基极偏置，让工作点 Q 沿着负载线移动；再加大输入，看输出先在哪一头被削平。",
    circuit: "分压式偏置的共射放大电路",
    input: "输入",
    output: "输出",
    loadLineAria: "负载线和静态工作点",
    loadLine: "负载线",
    swing: "信号摆动的范围",
    sat: "饱和",
    cut: "截止",
    qSatLabel: "Q（饱和）",
    qCutLabel: "Q（截止）",
    waveAria: "基极和集电极的电压波形",
    time: "时间 (ms)",
    voltage: "电压 (V)",
    collector: "集电极电压（输出）",
    base: "基极电压（偏置 + 输入）",
    quiescent: "静态时的集电极电压",
    supply: "电源 12 V",
    bias: "基极偏置 VB（调 R2）",
    amp: "输入幅度（峰值）",
    ic: "静态 IC",
    vce: "静态 VCE",
    saturated: "已饱和",
    cutOff: "已截止",
    active: "放大区",
    gain: "电压增益",
    times: (g: string) => `${g} 倍`,
    noGain: "不再放大",
    vpp: "输出峰峰值",
    clipped: "已削波",
  },
  en: {
    qSat: (vc: string) =>
      `The bias is too high: the transistor is already saturated with no signal. The collector is at ${vc}, only 0.2 V above the emitter. However the input changes, the output only wobbles slightly along with the base and no longer amplifies. Turn the bias down.`,
    qCut: `The bias is too low: with no signal the transistor barely conducts (cut-off), and the collector sits at the 12 V supply. Only the small top part of the input's swing turns it on; the rest of the time the output is flat. Turn the bias up.`,
    idle: (ic: string, vc: string) => `No input signal: the circuit rests at its Q point, with a collector current of ${ic} and a collector voltage of ${vc}.`,
    both: "The input is too large: the output runs into saturation going down and cut-off going up, so both ends are flattened. Reduce the input amplitude.",
    satClip: (ic: string, vcMin: string) =>
      `The operating point is too high (quiescent current ${ic}): the collector voltage saturates when it swings down to ${vcMin}, just 0.2 V above the emitter, and can't go lower, so the bottom of the waveform is flattened. This is saturation distortion; turn the bias down.`,
    cutClip: (ic: string) =>
      `The operating point is too low (quiescent current ${ic}): when the current falls to 0 the transistor cuts off and the collector voltage is stuck at the 12 V supply, so the top of the waveform is flattened. This is cut-off distortion; turn the bias up.`,
    clean: (vin: string, vout: string, times: string) =>
      `No distortion: ${vin} peak-to-peak in, ${vout} peak-to-peak out, a gain of about ${times}. When the input goes up the output goes down: they're inverted.`,
    title: "Common-emitter amplifier bench",
    hint: "Drag the base bias to move the operating point Q along the load line. Then turn up the input and see which end of the output gets clipped first.",
    circuit: "Common-emitter amplifier with divider bias",
    input: "In",
    output: "Out",
    loadLineAria: "Load line and Q point",
    loadLine: "Load line",
    swing: "Range of the signal swing",
    sat: "Saturation",
    cut: "Cut-off",
    qSatLabel: "Q (saturated)",
    qCutLabel: "Q (cut off)",
    waveAria: "Base and collector voltage waveforms",
    time: "Time (ms)",
    voltage: "Voltage (V)",
    collector: "Collector voltage (output)",
    base: "Base voltage (bias + input)",
    quiescent: "Collector voltage at rest",
    supply: "Supply 12 V",
    bias: "Base bias VB (set by R2)",
    amp: "Input amplitude (peak)",
    ic: "Quiescent IC",
    vce: "Quiescent VCE",
    saturated: "saturated",
    cutOff: "cut off",
    active: "active region",
    gain: "Voltage gain",
    times: (g: string) => `${g}×`,
    noGain: "no longer amplifying",
    vpp: "Output peak-to-peak",
    clipped: "clipped",
  },
}

/** Common-emitter amplifier with divider bias and an emitter resistor: move the operating point, watch the output clip. */
export function CommonEmitterLab() {
  const t = useCopy(COPY)
  const [vbias, setVbias] = React.useState(1.2)
  const [amp, setAmp] = React.useState(0.2)

  const q = stage(vbias)
  const qVce = q.vc - q.ve
  const qCut = q.ic < I_CUT
  // small-signal gain at the operating point: slope of the collector voltage against the base voltage
  const gain = (stage(vbias + 0.001).vc - stage(vbias - 0.001).vc) / 0.002

  const wave = React.useMemo(() => {
    const base: [number, number][] = []
    const collector: [number, number][] = []
    let vcMin = Infinity
    let vcMax = -Infinity
    let vceMin = Infinity
    let vceMax = -Infinity
    let icMin = Infinity
    let satHit = false
    for (let k = 0; k <= SAMPLES; k++) {
      const t = (WINDOW * k) / SAMPLES
      const vb = vbias + amp * Math.sin(TAU * t)
      const s = stage(vb)
      base.push([t, vb])
      collector.push([t, s.vc])
      vcMin = Math.min(vcMin, s.vc)
      vcMax = Math.max(vcMax, s.vc)
      vceMin = Math.min(vceMin, s.vc - s.ve)
      vceMax = Math.max(vceMax, s.vc - s.ve)
      icMin = Math.min(icMin, s.ic)
      satHit = satHit || s.sat
    }
    return { base, collector, vcMin, vcMax, vceMin, vceMax, satHit, cutHit: icMin < I_CUT }
  }, [vbias, amp])

  const vpp = wave.vcMax - wave.vcMin
  const clipped = amp > 0 && (wave.satHit || wave.cutHit)

  let tone: "neutral" | "good" | "warn" | "bad" = "good"
  let note: string
  if (q.sat) {
    tone = "bad"
    note = t.qSat(volts(q.vc))
  } else if (qCut) {
    tone = "bad"
    note = t.qCut
  } else if (amp === 0) {
    tone = "neutral"
    note = t.idle(formatSI(q.ic, "A"), volts(q.vc))
  } else if (wave.satHit && wave.cutHit) {
    tone = "bad"
    note = t.both
  } else if (wave.satHit) {
    tone = "bad"
    note = t.satClip(formatSI(q.ic, "A"), volts(wave.vcMin))
  } else if (wave.cutHit) {
    tone = "bad"
    note = t.cutClip(formatSI(q.ic, "A"))
  } else {
    note = t.clean(formatSI(2 * amp, "V"), formatSI(vpp, "V"), sig(vpp / (2 * amp), 2))
  }

  const satEndFree = !q.sat && (IC_SAT - q.ic) * 1000 > 0.35
  const cutEndFree = q.ic * 1000 > 0.35

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setVbias(1.2)
        setAmp(0.2)
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          {/*
           * Supply bus along y = 40, rail at (145, 40).
           * Bias divider on x = 96: R1 (96, 70) → base node (96, 140) → R2 (96, 180) → ground (96, 210).
           * Transistor (180, 140): base (150, 140), collector (194, 110), emitter (194, 170).
           * Rc (194, 70): ends (194, 40) and (194, 100). Re (194, 200): ends (194, 170) and (194, 230).
           * C1 (50, 140): ends (20, 140) and (80, 140). C2 (252, 104): ends (222, 104) and (282, 104).
           */}
          <Schematic width={312} height={256} label={t.circuit}>
            <Wire points={[[145, 40], [96, 40]]} />
            <Wire points={[[145, 40], [194, 40]]} current={q.ic} scale={IC_SAT} />
            <Rail x={145} y={40} label="12 V" />
            <Resistor x={96} y={70} rot={90} label="R1" labelSide="left" />
            <Wire points={[[96, 100], [96, 150]]} />
            <Resistor x={96} y={180} rot={90} label="R2" labelSide="left" variable />
            <Ground x={96} y={210} />
            <Junction x={96} y={140} />
            <Wire points={[[96, 140], [150, 140]]} />
            <Resistor x={194} y={70} rot={90} label="Rc" value="4.7 kΩ" labelSide="left" />
            <Wire points={[[194, 100], [194, 110]]} />
            <Junction x={194} y={104} />
            <Bjt x={180} y={140} />
            <Resistor x={194} y={200} rot={90} label="Re" value="470 Ω" />
            <Ground x={194} y={230} />
            <Wire points={[[14, 140], [20, 140]]} />
            <Capacitor x={50} y={140} label="C1" />
            <Wire points={[[80, 140], [96, 140]]} />
            <Port x={14} y={140} label={t.input} side="top" />
            <Wire points={[[194, 104], [222, 104]]} />
            <Capacitor x={252} y={104} label="C2" labelSide="bottom" />
            <Wire points={[[282, 104], [294, 104]]} />
            <Port x={294} y={104} label={t.output} side="top" />
            <Label x={123} y={132} color={trace.second}>
              {volts(vbias)}
            </Label>
            <Label x={208} y={84} anchor="start" color={trace.voltage}>
              {volts(q.vc)}
            </Label>
            <Label x={206} y={176} anchor="start" muted>
              {volts(q.ve)}
            </Label>
          </Schematic>
          <Plot
            height={230}
            ariaLabel={t.loadLineAria}
            x={{ min: 0, max: 12, label: "VCE (V)", ticks: [0, 3, 6, 9, 12] }}
            y={{ min: 0, max: 3, label: "IC (mA)" }}
            series={[
              { fn: (v) => loadLine(v) * 1000, label: t.loadLine, color: trace.ref },
              {
                points: [
                  [wave.vceMin, loadLine(wave.vceMin) * 1000],
                  [wave.vceMax, loadLine(wave.vceMax) * 1000],
                ],
                label: t.swing,
                color: trace.voltage,
                width: 4,
              },
            ]}
            markers={[
              ...(q.sat ? [] : [{ x: VCE_SAT, y: IC_SAT * 1000, label: satEndFree ? t.sat : undefined, color: trace.ref }]),
              { x: VCC, y: 0, label: cutEndFree ? t.cut : undefined, color: trace.ref },
              { x: qVce, y: q.ic * 1000, label: q.sat ? t.qSatLabel : qCut ? t.qCutLabel : "Q", color: trace.current },
            ]}
          />
        </div>
        <div className="mt-4">
          <Plot
            height={230}
            ariaLabel={t.waveAria}
            x={{ min: 0, max: WINDOW, label: t.time }}
            y={{ min: 0, max: 14, label: t.voltage, ticks: [0, 3, 6, 9, 12] }}
            series={[
              { points: wave.collector, label: t.collector, color: trace.voltage },
              { points: wave.base, label: t.base, color: trace.second },
              {
                points: [
                  [0, q.vc],
                  [WINDOW, q.vc],
                ],
                label: t.quiescent,
                color: trace.ref,
                dashed: true,
                width: 1.25,
              },
            ]}
            lines={[{ y: VCC, label: t.supply }]}
          />
        </div>
      </LabStage>
      <LabControls>
        <SliderField label={t.bias} value={vbias} onChange={setVbias} min={0.4} max={2.4} step={0.01} format={volts} color={trace.second} />
        <SliderField label={t.amp} value={amp} onChange={setAmp} min={0} max={0.8} step={0.01} format={(v) => formatSI(v, "V")} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.ic} value={formatSI(q.ic, "A")} color={trace.current} />
        <Readout label={t.vce} value={volts(qVce)} sub={q.sat ? t.saturated : qCut ? t.cutOff : t.active} />
        <Readout label={t.gain} value={q.sat || qCut ? "—" : t.times(fixed(gain, 1))} sub={q.sat || qCut ? t.noGain : <Tex>{String.raw`\approx -R_c / R_e = -10`}</Tex>} />
        <Readout label={t.vpp} value={formatSI(vpp, "V")} color={trace.voltage} sub={clipped ? t.clipped : undefined} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
