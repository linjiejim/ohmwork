import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Arrow, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Plot, Readout, Schematic, SliderField, Tex, fixed, formatSI, percent, sig, tex, trace } from "@/lab"

/** LM35: 10 mV per °C, 0 V at 0 °C. */
const SENSITIVITY = 0.01
/** ADC reference: the highest voltage it can tell apart. */
const VREF = 3.3
/** The range this thermometer is supposed to cover. */
const T_FULL = 100

const COPY = {
  zh: {
    clipped: (v: string, max: number, t: string) => `放大后本该是 ${v}，但 ADC 最高只认 3.3 V：读数顶在 ${max} 不动，${t} °C 以上的温度全读成同一个数。这就是饱和。`,
    willClip: (t: string) => `现在没事，但温度一过 ${t} °C 就会饱和，0–100 °C 的上半段读不出来。放大倍数要降到 3.3 倍以内。`,
    good: (used: string, deg: string) => `0–100 °C 用掉了 ADC 量程的 ${used}，没有饱和。现在读数每跳 1 格代表 ${deg} °C。`,
    unused: (v: string, used: string) => `100 °C 时放大后也只有 ${v}，只用了 ADC 量程的 ${used}，其余的码白白空着。加大放大倍数，每一格代表的温度会更小。`,
    title: "信号链实验台",
    hint: "温度先变成电压，放大后再变成数字。调放大倍数和 ADC 位数，看读数的一格代表多少度；再把放大倍数拉大，看它怎么饱和。",
    chain: "信号链：温度经 LM35 变成电压，放大后送进 ADC",
    sensor: "传感器",
    amplify: "放大",
    convert: "模数转换",
    bits: (n: number) => `${n} 位`,
    reading: (code: number) => `读数 ${code}`,
    xLabel: "温度 (°C)",
    yLabel: "电压 (V)",
    limit: "ADC 上限 3.3 V",
    sensorOut: "传感器输出",
    amplified: "放大后（进 ADC）",
    temp: "温度",
    gain: "放大倍数",
    times: (g: string) => `${g} 倍`,
    adcBits: "ADC 位数",
    afterAmp: "放大后",
    saturated: "已饱和",
    adcReading: "ADC 读数",
    max: (n: number) => `最大 ${n}`,
    perLsb: "1 格（1 LSB）代表",
  },
  en: {
    clipped: (v: string, max: number, t: string) => `Amplified, it should be ${v}, but the ADC accepts 3.3 V at most: the reading is stuck at ${max}, and every temperature above ${t} °C reads as the same number. This is saturation.`,
    willClip: (t: string) => `Fine for now, but above ${t} °C it saturates, and the top part of 0–100 °C can't be read. The gain has to come down to 3.3 or less.`,
    good: (used: string, deg: string) => `0–100 °C uses ${used} of the ADC's range without saturating. Each step of the reading now stands for ${deg} °C.`,
    unused: (v: string, used: string) => `Even at 100 °C the amplified signal is only ${v}, using just ${used} of the ADC's range; the remaining codes go to waste. Raise the gain and each step stands for a smaller temperature.`,
    title: "Signal chain bench",
    hint: "Temperature becomes a voltage, gets amplified, then becomes a number. Adjust the gain and the ADC's bits to see how many degrees one step of the reading stands for; then turn the gain up and watch it saturate.",
    chain: "Signal chain: the LM35 turns temperature into a voltage, which is amplified and fed to the ADC",
    sensor: "Sense",
    amplify: "Amplify",
    convert: "Digitize",
    bits: (n: number) => `${n}-bit`,
    reading: (code: number) => `Code ${code}`,
    xLabel: "Temperature (°C)",
    yLabel: "Voltage (V)",
    limit: "ADC limit 3.3 V",
    sensorOut: "Sensor output",
    amplified: "Amplified (into the ADC)",
    temp: "Temperature",
    gain: "Gain",
    times: (g: string) => `×${g}`,
    adcBits: "ADC resolution",
    afterAmp: "Amplified",
    saturated: "Saturated",
    adcReading: "ADC reading",
    max: (n: number) => `max ${n}`,
    perLsb: "One step (1 LSB) is",
  },
}

/**
 * One signal chain, stage by stage: temperature → LM35 (10 mV/°C) → amplifier → ADC.
 * Shows how gain and bit count set "how many °C is one LSB", and what clipping costs.
 */
export function SensorChainLab() {
  const t = useCopy(COPY)
  const [temp, setTemp] = React.useState(25)
  const [gain, setGain] = React.useState(1)
  const [bits, setBits] = React.useState(12)

  const vSensor = temp * SENSITIVITY
  const vIdeal = vSensor * gain
  const vAdc = Math.min(VREF, vIdeal)
  const clipped = vIdeal > VREF * 1.0005
  const levels = 2 ** bits
  const lsb = VREF / levels
  const code = Math.min(levels - 1, Math.floor(vAdc / lsb + 1e-9))
  const degPerLsb = lsb / (SENSITIVITY * gain)
  // the temperature at which the amplified signal reaches the top of the ADC
  const tClip = VREF / (SENSITIVITY * gain)
  const vFull = T_FULL * SENSITIVITY * gain
  const willClip = vFull > VREF * 1.0005
  const used = Math.min(1, vFull / VREF)

  const tone = clipped ? "bad" : willClip ? "warn" : used >= 0.7 ? "good" : "neutral"
  const note = clipped
    ? t.clipped(formatSI(vIdeal, "V"), levels - 1, fixed(tClip, 0))
    : willClip
      ? t.willClip(fixed(tClip, 0))
      : used >= 0.7
        ? t.good(percent(used), sig(degPerLsb, 2))
        : t.unused(formatSI(vFull, "V"), percent(used))

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setTemp(25)
        setGain(1)
        setBits(12)
      }}
    >
      <LabStage>
        <div className="grid gap-4">
          {/*
            Layout (340 × 110). Blocks sit on y = 32…82, signal line at y = 57.
            sensor box x 14…84 · amplifier triangle x 148…198 · ADC box x 256…326
            row above (y 22): what each block is; row below (y 101): its live value.
          */}
          <Schematic width={340} height={110} label={t.chain}>
            <Label x={49} y={22} size={12} muted>
              {t.sensor}
            </Label>
            <Label x={173} y={22} size={12} muted>
              {t.amplify}
            </Label>
            <Label x={291} y={22} size={12} muted>
              {t.convert}
            </Label>

            <rect x={14} y={32} width={70} height={50} rx={3} fill="var(--background)" />
            <Label x={49} y={54} weight={600}>
              LM35
            </Label>
            <Label x={49} y={71} size={12} muted>
              10 mV/°C
            </Label>

            <Arrow from={[84, 57]} to={[148, 57]} color="var(--foreground)" />
            <Label x={116} y={48} color={trace.voltage}>
              {formatSI(vSensor, "V")}
            </Label>

            <path d="M148 32V82L198 57Z" fill="var(--background)" />

            <Arrow from={[198, 57]} to={[256, 57]} color="var(--foreground)" />
            <Label x={227} y={48} color={clipped ? trace.power : trace.voltage}>
              {formatSI(vAdc, "V")}
            </Label>

            <rect x={256} y={32} width={70} height={50} rx={3} fill="var(--background)" />
            <Label x={291} y={54} weight={600}>
              ADC
            </Label>
            <Label x={291} y={71} size={12} muted>
              {t.bits(bits)}
            </Label>

            <Label x={49} y={101}>{temp} °C</Label>
            <Label x={173} y={101}>×{sig(gain)}</Label>
            <Label x={291} y={101} color={clipped ? trace.power : undefined}>
              {t.reading(code)}
            </Label>
          </Schematic>
          <Plot
            height={200}
            x={{ min: 0, max: T_FULL, label: t.xLabel }}
            y={{ min: 0, max: 4, label: t.yLabel }}
            series={[
              { fn: () => VREF, label: t.limit, color: trace.ref, dashed: true },
              { fn: (t) => t * SENSITIVITY, label: t.sensorOut, color: trace.second, dashed: true },
              { fn: (t) => Math.min(VREF, t * SENSITIVITY * gain), label: t.amplified, color: trace.voltage },
            ]}
            markers={[{ x: temp, y: vAdc, label: formatSI(vAdc, "V"), color: clipped ? trace.power : trace.voltage }]}
          />
        </div>
      </LabStage>
      <LabControls columns={3}>
        <SliderField label={t.temp} value={temp} onChange={setTemp} min={0} max={T_FULL} step={1} format={(v) => `${v} °C`} />
        <SliderField label={t.gain} value={gain} onChange={setGain} min={1} max={10} step={0.1} format={(v) => t.times(sig(v))} color={trace.voltage} />
        <SliderField label={t.adcBits} value={bits} onChange={setBits} min={8} max={16} step={2} format={(v) => t.bits(v)} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.sensorOut} value={formatSI(vSensor, "V")} color={trace.second} />
        <Readout label={t.afterAmp} value={formatSI(vAdc, "V")} color={trace.voltage} sub={clipped ? t.saturated : undefined} />
        <Readout label={t.adcReading} value={String(code)} sub={t.max(levels - 1)} />
        <Readout label={t.perLsb} value={`${sig(degPerLsb, 2)} °C`} sub={<Tex>{String.raw`${tex.si(lsb, "V")} / ${tex.num(sig(SENSITIVITY * gain * 1000))}\,\mathrm{mV/{}^{\circ}C}`}</Tex>} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
