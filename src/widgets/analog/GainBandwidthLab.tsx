import * as React from "react"
import { useCopy } from "@/i18n/react"
import { ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, Segmented, SliderField, Tex, dbV, fixed, formatSI, sig, tex, trace } from "@/lab"

const A0 = 1e5 // open-loop gain at DC: 100 dB, typical for all three parts

const PARTS = {
  LM358: 1e6,
  TL072: 3e6,
  NE5532: 10e6,
} as const
type Part = keyof typeof PARTS

const COPY = {
  zh: {
    title: "增益越高，带宽越窄",
    hint: "把增益往上拖，看平坦的那一段怎么变短；再换一只更快的运放。",
    xLabel: "频率 (Hz)",
    yLabel: "增益 (dB)",
    openLoop: "运放自己的开环增益",
    closedLoop: "接成放大器后的增益",
    gainSet: "设定的增益",
    times: (g: string) => `${g} 倍`,
    part: "运放型号",
    gbw: "增益带宽积 GBW",
    bandwidth: "带宽（−3 dB）",
    bandwidthSub: "≈ GBW ÷ 增益",
    at20k: "20 kHz 处的实际增益",
    constant: (formula: React.ReactNode) => (
      <>
        {formula}
        ：增益和带宽的乘积基本不变。带宽内增益是平的，过了带宽就沿着开环增益那条线往下掉。
      </>
    ),
    short: (fc: string, at20k: string, gain: string) => `带宽只剩 ${fc}，够不到 20 kHz：音频的高音到这里只被放大 ${at20k} 倍，而不是 ${gain} 倍。换一只 GBW 更高的运放，或者分成两级放大。`,
  },
  en: {
    title: "Higher gain, narrower bandwidth",
    hint: "Drag the gain up and watch the flat part get shorter. Then switch to a faster op-amp.",
    xLabel: "Frequency (Hz)",
    yLabel: "Gain (dB)",
    openLoop: "The op-amp's own open-loop gain",
    closedLoop: "Gain wired as an amplifier",
    gainSet: "Gain you set",
    times: (g: string) => `${g}×`,
    part: "Op-amp",
    gbw: "Gain–bandwidth product GBW",
    bandwidth: "Bandwidth (−3 dB)",
    bandwidthSub: "≈ GBW ÷ gain",
    at20k: "Actual gain at 20 kHz",
    constant: (formula: React.ReactNode) => (
      <>
        {formula}: the product of gain and bandwidth stays roughly constant. Within the bandwidth the gain is flat; past it, the gain falls along the open-loop line.
      </>
    ),
    short: (fc: string, at20k: string, gain: string) =>
      `The bandwidth is down to ${fc}, short of 20 kHz: the high end of audio is amplified only ${at20k} times here, not ${gain} times. Use an op-amp with a higher GBW, or split the gain over two stages.`,
  },
}

/**
 * Gain–bandwidth trade-off of a non-inverting amplifier built on a one-pole op-amp:
 * A(f) = A0 / (1 + j·f/fp), fp = GBW / A0, closed loop = A / (1 + A/G).
 */
export function GainBandwidthLab() {
  const t = useCopy(COPY)
  const [gain, setGain] = React.useState(100)
  const [part, setPart] = React.useState<Part>("LM358")

  const gbw = PARTS[part]
  const fp = gbw / A0
  const dc = A0 / (1 + A0 / gain) // a hair under the set gain, because A0 is finite
  const fc = fp * (1 + A0 / gain) // −3 dB point ≈ GBW / gain
  const openLoop = (f: number) => dbV(A0 / Math.hypot(1, f / fp))
  const closedLoop = (f: number) => dbV(dc / Math.hypot(1, f / fc))
  const at20k = dc / Math.hypot(1, 20e3 / fc)
  const audioOk = fc >= 20e3

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setGain(100)
        setPart("LM358")
      }}
    >
      <LabStage>
        <Plot
          height={250}
          x={{ min: 10, max: 1e8, log: true, label: t.xLabel }}
          y={{ min: -20, max: 120, label: t.yLabel, ticks: [-20, 0, 20, 40, 60, 80, 100, 120] }}
          series={[
            { fn: openLoop, label: t.openLoop, color: trace.ref, dashed: true },
            { fn: closedLoop, label: t.closedLoop, color: trace.voltage },
          ]}
          // the dot is the −3 dB point; its value is in the readout (a label here would sit on the open-loop line)
          markers={[{ x: fc, y: dbV(dc) - 3, color: trace.voltage }]}
          lines={[{ x: 20e3, label: "20 kHz" }]}
        />
      </LabStage>
      <LabControls>
        <SliderField label={t.gainSet} value={gain} onChange={setGain} min={1} max={1000} log format={(v) => t.times(sig(v))} color={trace.voltage} />
        <ControlField label={t.part}>
          <Segmented
            aria-label={t.part}
            value={part}
            onValueChange={setPart}
            options={[
              { value: "LM358", label: "LM358" },
              { value: "TL072", label: "TL072" },
              { value: "NE5532", label: "NE5532" },
            ]}
          />
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={t.gbw} value={formatSI(gbw, "Hz")} sub={part} />
        <Readout label={t.gainSet} value={t.times(sig(gain))} sub={`${fixed(dbV(gain), 1)} dB`} />
        <Readout label={t.bandwidth} value={formatSI(fc, "Hz")} color={trace.voltage} sub={t.bandwidthSub} />
        <Readout label={t.at20k} value={t.times(sig(at20k))} />
      </LabReadouts>
      <LabNote tone={audioOk ? "neutral" : "warn"}>
        {audioOk ? (
          t.constant(<Tex>{String.raw`${tex.num(sig(gain))} \times ${tex.si(fc, "Hz")} \approx ${tex.si(gbw, "Hz")}`}</Tex>)
        ) : (
          t.short(formatSI(fc, "Hz"), sig(at20k), sig(gain))
        )}
      </LabNote>
    </Lab>
  )
}
