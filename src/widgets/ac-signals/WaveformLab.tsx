import * as React from "react"
import { useCopy } from "@/i18n/react"
import { ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, Segmented, SliderField, TAU, Tex, formatSI, sig, tex, trace } from "@/lab"

type Shape = "sine" | "square" | "triangle"

/** The screen always shows the same 4 ms, so a higher frequency packs more cycles into it. */
const WINDOW_MS = 4

const volts = (v: number) => formatSI(v, "V")

const COPY = {
  zh: {
    dcRms: "直流的有效值就是它本身",
    acPart: (v: string) => `其中交流部分 ${v}`,
    sineRms: "幅度 × 0.707",
    triangleRms: "幅度 × 0.577",
    squareRms: "方波：等于幅度",
    flat: (v: string) => `幅度是 0，波形成了一条平线：这就是 ${v} 的直流，电压不再随时间变化。`,
    adcReady: "整条波形都落在 0–3.3 V 之间，没有负电压，可以直接送进 3.3 V 单片机的 ADC 引脚。",
    square: (duty: string, hi: string, lo: string, mean: string) => `方波在一个周期里有 ${duty}% 的时间停在 ${hi}，其余时间停在 ${lo}，所以平均值是 ${mean}。`,
    lifted: (rms: string) => `偏置把整条波形抬到了 0 V 以上：电压还在起伏，但方向不再改变。有效值 ${rms} 把直流部分也算了进去。`,
    offset: (offset: string, rms: string) => `波形以 ${offset} 为中心上下摆动，平均值就是这个偏置。有效值 ${rms} 由直流和交流两部分合成。`,
    sine: (sum: React.ReactNode, rms: string) => (
      <>
        正弦波的有效值是幅度的 0.707 倍：{sum}。它让电阻发的热，和 {rms} 的直流一样多。
      </>
    ),
    triangle: (sum: React.ReactNode) => (
      <>
        三角波的有效值是幅度的 0.577 倍：{sum}。幅度相同时，它发的热比正弦波少。
      </>
    ),
    title: "波形参数实验台",
    hint: "换波形，调幅度、频率和偏置。两条横虚线是波形的最高点和最低点，间距就是峰峰值；竖虚线标出一个周期。",
    xLabel: "时间 (ms)",
    yLabel: "电压 (V)",
    voltage: "电压",
    mean: "平均值",
    period: "周期",
    periodLine: (p: string) => `周期 ${p}`,
    maxLine: (v: string) => `最高 ${v}`,
    shape: "波形",
    sineWave: "正弦波",
    squareWave: "方波",
    triangleWave: "三角波",
    amplitude: "幅度（峰值）",
    frequency: "频率",
    dcOffset: "直流偏置",
    duty: "占空比（只对方波有效）",
    peakToPeak: "峰峰值",
    range: (lo: string, hi: string) => `${lo} 到 ${hi}`,
    rms: "有效值",
    followsDuty: "随占空比变化",
    equalsOffset: "等于直流偏置",
  },
  en: {
    dcRms: "The RMS of DC is the DC itself",
    acPart: (v: string) => `AC part ${v}`,
    sineRms: "Amplitude × 0.707",
    triangleRms: "Amplitude × 0.577",
    squareRms: "Square: equals the amplitude",
    flat: (v: string) => `The amplitude is 0, so the waveform is a flat line: this is ${v} DC, and the voltage no longer changes over time.`,
    adcReady: "The whole waveform sits between 0 and 3.3 V, with no negative voltage, so it can go straight into the ADC pin of a 3.3 V microcontroller.",
    square: (duty: string, hi: string, lo: string, mean: string) => `For ${duty}% of each period the square wave sits at ${hi}, and the rest of the time at ${lo}, so its mean is ${mean}.`,
    lifted: (rms: string) => `The offset lifts the whole waveform above 0 V: the voltage still rises and falls, but its direction no longer changes. The RMS value, ${rms}, includes the DC part too.`,
    offset: (offset: string, rms: string) => `The waveform swings up and down around ${offset}, and its mean is that offset. The RMS value, ${rms}, combines the DC and AC parts.`,
    sine: (sum: React.ReactNode, rms: string) => (
      <>
        A sine wave's RMS value is 0.707 times its amplitude: {sum}. It heats a resistor just as much as {rms} of DC would.
      </>
    ),
    triangle: (sum: React.ReactNode) => (
      <>
        A triangle wave's RMS value is 0.577 times its amplitude: {sum}. At the same amplitude it produces less heat than a sine wave.
      </>
    ),
    title: "Waveform parameters bench",
    hint: "Change the shape, then adjust amplitude, frequency and offset. The two horizontal dashed lines mark the waveform's highest and lowest points, and the gap between them is the peak-to-peak value; the vertical dashed line marks one period.",
    xLabel: "Time (ms)",
    yLabel: "Voltage (V)",
    voltage: "Voltage",
    mean: "Mean",
    period: "Period",
    periodLine: (p: string) => `Period ${p}`,
    maxLine: (v: string) => `Max ${v}`,
    shape: "Shape",
    sineWave: "Sine",
    squareWave: "Square",
    triangleWave: "Triangle",
    amplitude: "Amplitude (peak)",
    frequency: "Frequency",
    dcOffset: "DC offset",
    duty: "Duty cycle (square wave only)",
    peakToPeak: "Peak-to-peak",
    range: (lo: string, hi: string) => `${lo} to ${hi}`,
    rms: "RMS",
    followsDuty: "Follows the duty cycle",
    equalsOffset: "Equals the DC offset",
  },
}

/** The waveform as [time in ms, volts]. Square and triangle waves get exact corner points so edges stay sharp. */
function waveform(shape: Shape, amp: number, offset: number, freq: number, duty: number): [number, number][] {
  const period = 1000 / freq
  const pts: [number, number][] = []
  if (shape === "sine") {
    const n = 800
    for (let k = 0; k <= n; k++) {
      const t = (WINDOW_MS * k) / n
      pts.push([t, offset + amp * Math.sin((TAU * t) / period)])
    }
    return pts
  }
  if (shape === "triangle") {
    // a corner every quarter period: centre, top, centre, bottom … (the plot clips what runs past the window)
    const levels = [0, 1, 0, -1]
    for (let k = 0; (k - 1) * (period / 4) < WINDOW_MS; k++) pts.push([(k * period) / 4, offset + amp * levels[k % 4]])
    return pts
  }
  const hi = offset + amp
  const lo = offset - amp
  for (let k = 0; k * period < WINDOW_MS; k++) {
    const t0 = k * period
    const fall = t0 + duty * period
    pts.push([t0, hi], [fall, hi], [fall, lo], [t0 + period, lo])
  }
  return pts
}

/** A function generator feeding a scope: pick a shape, set amplitude / frequency / offset, read Vpp, RMS, period and mean. */
export function WaveformLab() {
  const t = useCopy(COPY)
  const [shape, setShape] = React.useState<Shape>("sine")
  const [amp, setAmp] = React.useState(3)
  const [freq, setFreq] = React.useState(500)
  const [offset, setOffset] = React.useState(0)
  const [dutyPct, setDutyPct] = React.useState(50)

  const duty = dutyPct / 100
  const points = React.useMemo(() => waveform(shape, amp, offset, freq, duty), [shape, amp, offset, freq, duty])

  const vmax = offset + amp
  const vmin = offset - amp
  // mean = the DC part; the AC part's RMS depends on the shape; the two add like the sides of a right triangle
  const mean = shape === "square" ? offset + amp * (2 * duty - 1) : offset
  const acRms = shape === "sine" ? amp / Math.SQRT2 : shape === "triangle" ? amp / Math.sqrt(3) : 2 * amp * Math.sqrt(duty * (1 - duty))
  const rms = Math.hypot(mean, acRms)
  const period = 1 / freq

  const unipolar = vmin >= -1e-9
  const rmsHint =
    amp === 0
      ? t.dcRms
      : Math.abs(mean) > 1e-9
        ? t.acPart(volts(acRms))
        : shape === "sine"
          ? t.sineRms
          : shape === "triangle"
            ? t.triangleRms
            : t.squareRms

  let tone: "neutral" | "good" = "neutral"
  let note: React.ReactNode
  if (amp === 0) {
    note = t.flat(volts(offset))
  } else if (unipolar && vmax <= 3.3 + 1e-9) {
    tone = "good"
    note = t.adcReady
  } else if (shape === "square") {
    note = t.square(sig(dutyPct, 3), volts(vmax), volts(vmin), volts(mean))
  } else if (unipolar) {
    note = t.lifted(volts(rms))
  } else if (offset !== 0) {
    note = t.offset(volts(offset), volts(rms))
  } else if (shape === "sine") {
    note = t.sine(<Tex>{String.raw`${tex.si(amp, "V")} \times 0.707 = ${tex.si(rms, "V")}`}</Tex>, volts(rms))
  } else {
    note = t.triangle(<Tex>{String.raw`${tex.si(amp, "V")} \times 0.577 = ${tex.si(rms, "V")}`}</Tex>)
  }

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setShape("sine")
        setAmp(3)
        setFreq(500)
        setOffset(0)
        setDutyPct(50)
      }}
    >
      <LabStage>
        <Plot
          height={250}
          x={{ min: 0, max: WINDOW_MS, label: t.xLabel }}
          y={{ min: -8, max: 8, label: t.yLabel, ticks: [-8, -4, 0, 4, 8] }}
          series={[
            { points, label: t.voltage, color: trace.voltage },
            {
              points: [
                [0, mean],
                [WINDOW_MS, mean],
              ],
              label: t.mean,
              color: trace.second,
              dashed: true,
              width: 1.5,
            },
          ]}
          lines={amp > 0 ? [{ x: period * 1000, label: t.periodLine(formatSI(period, "s")) }, { y: vmax, label: t.maxLine(volts(vmax)) }, { y: vmin }] : []}
        />
      </LabStage>
      <LabControls>
        <ControlField label={t.shape}>
          <Segmented
            aria-label={t.shape}
            value={shape}
            onValueChange={setShape}
            options={[
              { value: "sine", label: t.sineWave },
              { value: "square", label: t.squareWave },
              { value: "triangle", label: t.triangleWave },
            ]}
          />
        </ControlField>
        <SliderField label={t.amplitude} value={amp} onChange={setAmp} min={0} max={5} step={0.05} unit="V" color={trace.voltage} />
        <SliderField label={t.frequency} value={freq} onChange={setFreq} min={250} max={2500} step={50} unit="Hz" />
        <SliderField label={t.dcOffset} value={offset} onChange={setOffset} min={-3} max={3} step={0.05} unit="V" color={trace.second} />
        <SliderField label={t.duty} value={dutyPct} onChange={setDutyPct} min={5} max={95} step={1} unit="%" disabled={shape !== "square"} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.peakToPeak} value={volts(2 * amp)} sub={t.range(volts(vmin), volts(vmax))} color={trace.voltage} />
        <Readout label={t.rms} value={volts(rms)} sub={rmsHint} />
        <Readout label={t.period} value={formatSI(period, "s")} sub={<Tex>{`1/${tex.si(freq, "Hz")}`}</Tex>} />
        <Readout label={t.mean} value={volts(mean)} sub={shape === "square" ? t.followsDuty : t.equalsOffset} color={trace.second} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
