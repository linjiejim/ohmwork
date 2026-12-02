import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Button, ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, Segmented, SliderField, TAU, fixed, formatSI, percent, trace } from "@/lab"

type Mode = "am" | "fm" | "ask" | "fsk" | "bpsk"

/*
 * Everything is slowed down so the carrier's cycles are visible: an 8 ms
 * window, a 3 kHz carrier, and either a 250 Hz sine or 8 bits at 1 kbit/s as
 * the baseband. Real carriers run thousands of times faster than the data.
 */
const WINDOW = 8 // ms
const CARRIER = 3 // kHz
const TONE = 0.25 // kHz, the analogue baseband
const BIT_RATE = 1 // kbit/s
const SAMPLES = 1600
const INITIAL_BITS = [1, 0, 1, 1, 0, 0, 1, 0]
const TIME_TICKS = [0, 1, 2, 3, 4, 5, 6, 7, 8]

const MODES: { value: Mode; label: string }[] = [
  { value: "am", label: "AM" },
  { value: "fm", label: "FM" },
  { value: "ask", label: "ASK" },
  { value: "fsk", label: "FSK" },
  { value: "bpsk", label: "BPSK" },
]

const INITIAL = { amDepth: 0.6, fmDev: 1.5, askDepth: 1, fskDev: 1, pskShift: 180 }

const COPY = {
  zh: {
    depth: "调制深度",
    bandwidth: "占用带宽",
    twoTone: "两个边带：2 × 基带频率",
    carrierOnly: "只剩载波一根谱线",
    amZero: "调制深度 0：载波的幅度纹丝不动，什么信息也没带上。",
    amOver: "过调制：深度超过 100%，包络碰到零以后翻了上去，接收机检出来的不再是原来的正弦，声音会失真。",
    am: "调幅：载波的幅度跟着基带起伏，虚线画出的包络就是原来的信号。接收机用一只二极管检出包络就能还原，但幅度上的任何干扰也会原样混进去。",
    deviation: "频偏 Δf",
    instant: "瞬时频率",
    beta: "调制指数 β",
    betaSub: "Δf ÷ 基带频率",
    fmBandwidth: "卡森估算：2 × (Δf + 基带频率)",
    fmZero: "频偏 0：只剩一个纯载波，什么信息也没带上。",
    fm: "调频：幅度始终不变，基带高的地方波挤得密，低的地方拉得疏。幅度上的干扰可以直接削掉，所以比调幅抗噪声；代价是频偏越大，占的带宽越宽。",
    zeroAmplitude: "发 0 时的幅度",
    perSymbol: "每个符号",
    oneBit: "1 比特",
    twoBitRate: "约 2 × 比特率",
    askZero: "调制深度 0：发 0 和发 1 的波形一模一样，接收机分不出来。",
    ook: "深度 100% 的 ASK 就是 OOK：发 1 时有载波，发 0 时干脆不发。433 MHz 遥控器几乎都这么做，电路最简单，发 0 时还不耗电。",
    ask: (level: string) => `ASK：发 0 时幅度降到 ${level}。两种幅度差得越少，越容易被噪声搅混。`,
    fskFreqs: "发 0 / 发 1 的频率",
    h: "调制指数 h",
    hSub: "2Δf ÷ 比特率",
    fskBandwidth: "约 2 × (Δf + 比特率)",
    fskZero: "频偏 0：两个频率重合，发 0 和发 1 没有区别。",
    fskNarrow: (h: string) => `调制指数 h = ${h}：两个频率只差一点，肉眼几乎看不出，接收机却分得清，占的带宽也小。蓝牙的 GFSK 就取 h ≈ 0.5。`,
    fsk: "FSK：发 1 用高一点的频率，发 0 用低一点的，幅度不变。频偏越大越好分辨，占的带宽也越宽。",
    shift: "0 和 1 的相位差",
    phase: "相位差",
    pskZero: "相位差 0：发 0 和发 1 的波形一模一样，接收机分不出来。",
    bpsk: "BPSK：发 0 时把载波倒过来（相位差 180°）。两种波形正好相反，是两个符号能拉开的最大距离，所以最抗噪声。看比特交界处波形的突然翻转。",
    pskSmall: (shift: string) => `相位差只有 ${shift}°：两种波形比较像，同样的噪声下比 180° 的 BPSK 更容易判错。`,
    title: "调制实验台",
    hint: "换一种调制方式，拖动深度或频偏：上图是要传的信息，下图是送上天线的波形。",
    bits: "要发送的 8 个比特（点一下翻转）",
    bit: (n: number, b: number) => `第 ${n} 位，现在是 ${b}，点击翻转`,
    time: "时间 (ms)",
    bitStream: "基带：比特流",
    sine: "基带：250 Hz 正弦",
    basebandPlot: "基带信号随时间的波形",
    modulated: "已调波形",
    envelope: "包络",
    modulatedPlot: "已调波形随时间的变化",
    scheme: "调制方式",
    carrier: "载波",
    slowed: "为了看清，放慢了很多",
  },
  en: {
    depth: "Modulation depth",
    bandwidth: "Bandwidth",
    twoTone: "two sidebands: 2 × baseband frequency",
    carrierOnly: "just the carrier, one spectral line",
    amZero: "Depth 0: the carrier's amplitude doesn't move at all, so it carries no information.",
    amOver: "Overmodulation: past 100% depth, the envelope hits zero and folds back up. What the receiver detects is no longer the original sine, and the sound is distorted.",
    am: "AM: the carrier's amplitude rises and falls with the baseband, and the dashed envelope is the original signal. A receiver can recover it by detecting the envelope with a single diode, but any interference on the amplitude gets mixed in just as it is.",
    deviation: "Deviation Δf",
    instant: "Instantaneous frequency",
    beta: "Modulation index β",
    betaSub: "Δf ÷ baseband frequency",
    fmBandwidth: "Carson's rule: 2 × (Δf + baseband frequency)",
    fmZero: "Deviation 0: all that's left is a plain carrier, carrying no information.",
    fm: "FM: the amplitude never changes. Where the baseband is high the cycles crowd together, where it's low they spread out. Interference on the amplitude can simply be clipped off, so FM resists noise better than AM; the price is that the more deviation, the wider the bandwidth.",
    zeroAmplitude: "Amplitude when sending 0",
    perSymbol: "Per symbol",
    oneBit: "1 bit",
    twoBitRate: "about 2 × bit rate",
    askZero: "Depth 0: the waveforms for 0 and 1 are identical, and the receiver can't tell them apart.",
    ook: "ASK at 100% depth is OOK: a 1 sends the carrier, a 0 sends nothing at all. Nearly every 433 MHz remote control works this way: the circuit is as simple as it gets, and sending a 0 uses no power.",
    ask: (level: string) => `ASK: when sending 0 the amplitude drops to ${level}. The closer the two amplitudes, the more easily noise muddles them.`,
    fskFreqs: "Frequency for 0 / 1",
    h: "Modulation index h",
    hSub: "2Δf ÷ bit rate",
    fskBandwidth: "about 2 × (Δf + bit rate)",
    fskZero: "Deviation 0: the two frequencies coincide, and 0 and 1 look the same.",
    fskNarrow: (h: string) => `Modulation index h = ${h}: the two frequencies differ only a little. You can hardly see it, but the receiver can tell them apart, and the bandwidth is small. Bluetooth's GFSK uses h ≈ 0.5.`,
    fsk: "FSK: a 1 uses a slightly higher frequency and a 0 a slightly lower one, with the amplitude unchanged. The larger the deviation, the easier they are to tell apart, and the wider the bandwidth.",
    shift: "Phase difference between 0 and 1",
    phase: "Phase difference",
    pskZero: "Phase difference 0: the waveforms for 0 and 1 are identical, and the receiver can't tell them apart.",
    bpsk: "BPSK: a 0 turns the carrier upside down (a 180° phase difference). The two waveforms are exact opposites, as far apart as two symbols can be, so this resists noise best. Watch the waveform flip suddenly where one bit meets the next.",
    pskSmall: (shift: string) => `A phase difference of only ${shift}°: the two waveforms look fairly alike, and with the same noise they're misread more often than 180° BPSK.`,
    title: "Modulation bench",
    hint: "Pick a modulation scheme and drag the depth or deviation: the top plot is the information to send, the bottom plot is the waveform that goes to the antenna.",
    bits: "The 8 bits to send (click one to flip it)",
    bit: (n: number, b: number) => `Bit ${n}, now ${b}, click to flip`,
    time: "Time (ms)",
    bitStream: "Baseband: bit stream",
    sine: "Baseband: 250 Hz sine",
    basebandPlot: "The baseband signal over time",
    modulated: "Modulated waveform",
    envelope: "Envelope",
    modulatedPlot: "The modulated waveform over time",
    scheme: "Modulation",
    carrier: "Carrier",
    slowed: "slowed down a lot so you can see it",
  },
}

/** One baseband, five ways to put it on a carrier: the top plot is the message, the bottom plot is what goes to the antenna. */
export function ModulationLab() {
  const t = useCopy(COPY)
  const [mode, setMode] = React.useState<Mode>("am")
  const [bits, setBits] = React.useState(INITIAL_BITS)
  const [p, setP] = React.useState(INITIAL)
  const digital = mode === "ask" || mode === "fsk" || mode === "bpsk"
  const set = (key: keyof typeof INITIAL) => (v: number) => setP((old) => ({ ...old, [key]: v }))

  const { wave, envelope } = React.useMemo(() => {
    const wave: [number, number][] = []
    const envelope: [number, number][] = []
    const dt = WINDOW / SAMPLES
    let phase = 0 // FSK keeps its phase continuous across bit edges
    for (let i = 0; i <= SAMPLES; i++) {
      const t = i * dt
      const bit = bits[Math.min(bits.length - 1, Math.floor(t * BIT_RATE))]
      const tone = Math.sin(TAU * TONE * t)
      let y = 0
      if (mode === "am") {
        const a = 1 + p.amDepth * tone
        y = a * Math.cos(TAU * CARRIER * t)
        envelope.push([t, Math.abs(a)])
      } else if (mode === "fm") {
        // phase = ∫ 2π (fc + Δf·sin(2π fm τ)) dτ
        y = Math.cos(TAU * CARRIER * t + (p.fmDev / TONE) * (1 - Math.cos(TAU * TONE * t)))
      } else if (mode === "ask") {
        y = (bit ? 1 : 1 - p.askDepth) * Math.cos(TAU * CARRIER * t)
      } else if (mode === "fsk") {
        y = Math.cos(phase)
        phase += TAU * (CARRIER + (bit ? p.fskDev : -p.fskDev)) * dt
      } else {
        y = Math.cos(TAU * CARRIER * t + (bit ? 0 : (p.pskShift * Math.PI) / 180))
      }
      wave.push([t, y])
    }
    return { wave, envelope }
  }, [mode, bits, p])

  const bitSteps = React.useMemo(() => [...bits.map((b, i) => [i, b] as [number, number]), [bits.length, bits[bits.length - 1]] as [number, number]], [bits])

  // With nothing modulated (depth, deviation or phase shift at 0) the output is a bare carrier: one line, no sidebands.
  const carrierOnly = { label: t.bandwidth, value: formatSI(0, "Hz"), sub: t.carrierOnly }
  let slider: React.ReactNode
  let readouts: { label: string; value: string; sub?: string }[]
  let note: { tone: "neutral" | "good" | "warn" | "bad"; text: string }
  if (mode === "am") {
    slider = <SliderField label={t.depth} value={p.amDepth} onChange={set("amDepth")} min={0} max={1.5} step={0.05} format={(v) => percent(v)} color={trace.voltage} />
    readouts = [
      { label: t.depth, value: percent(p.amDepth) },
      p.amDepth === 0 ? carrierOnly : { label: t.bandwidth, value: formatSI(2 * TONE * 1000, "Hz"), sub: t.twoTone },
    ]
    note =
      p.amDepth === 0
        ? { tone: "warn", text: t.amZero }
        : p.amDepth > 1
          ? { tone: "bad", text: t.amOver }
          : { tone: "neutral", text: t.am }
  } else if (mode === "fm") {
    slider = <SliderField label={t.deviation} value={p.fmDev} onChange={set("fmDev")} min={0} max={2} step={0.05} format={(v) => formatSI(v * 1000, "Hz")} color={trace.voltage} />
    readouts = [
      { label: t.instant, value: `${fixed(CARRIER - p.fmDev, 2)}–${fixed(CARRIER + p.fmDev, 2)} kHz` },
      { label: t.beta, value: fixed(p.fmDev / TONE, 1), sub: t.betaSub },
      p.fmDev === 0 ? carrierOnly : { label: t.bandwidth, value: formatSI(2 * (p.fmDev + TONE) * 1000, "Hz"), sub: t.fmBandwidth },
    ]
    note =
      p.fmDev === 0
        ? { tone: "warn", text: t.fmZero }
        : { tone: "neutral", text: t.fm }
  } else if (mode === "ask") {
    slider = <SliderField label={t.depth} value={p.askDepth} onChange={set("askDepth")} min={0} max={1} step={0.05} format={(v) => percent(v)} color={trace.voltage} />
    readouts = [
      { label: t.zeroAmplitude, value: percent(1 - p.askDepth) },
      { label: t.perSymbol, value: t.oneBit },
      p.askDepth === 0 ? carrierOnly : { label: t.bandwidth, value: formatSI(2 * BIT_RATE * 1000, "Hz"), sub: t.twoBitRate },
    ]
    note =
      p.askDepth === 0
        ? { tone: "bad", text: t.askZero }
        : p.askDepth === 1
          ? { tone: "neutral", text: t.ook }
          : { tone: "neutral", text: t.ask(percent(1 - p.askDepth)) }
  } else if (mode === "fsk") {
    const h = (2 * p.fskDev) / BIT_RATE
    slider = <SliderField label={t.deviation} value={p.fskDev} onChange={set("fskDev")} min={0} max={2} step={0.05} format={(v) => formatSI(v * 1000, "Hz")} color={trace.voltage} />
    readouts = [
      { label: t.fskFreqs, value: `${fixed(CARRIER - p.fskDev, 2)} / ${fixed(CARRIER + p.fskDev, 2)} kHz` },
      { label: t.h, value: fixed(h, 1), sub: t.hSub },
      p.fskDev === 0 ? carrierOnly : { label: t.bandwidth, value: formatSI(2 * (p.fskDev + BIT_RATE) * 1000, "Hz"), sub: t.fskBandwidth },
    ]
    note =
      p.fskDev === 0
        ? { tone: "bad", text: t.fskZero }
        : h <= 0.7
          ? { tone: "neutral", text: t.fskNarrow(fixed(h, 1)) }
          : { tone: "neutral", text: t.fsk }
  } else {
    slider = <SliderField label={t.shift} value={p.pskShift} onChange={set("pskShift")} min={0} max={180} step={5} unit="°" color={trace.voltage} />
    readouts = [
      { label: t.phase, value: `${fixed(p.pskShift, 0)}°` },
      { label: t.perSymbol, value: t.oneBit },
      p.pskShift === 0 ? carrierOnly : { label: t.bandwidth, value: formatSI(2 * BIT_RATE * 1000, "Hz"), sub: t.twoBitRate },
    ]
    note =
      p.pskShift === 0
        ? { tone: "bad", text: t.pskZero }
        : p.pskShift === 180
          ? { tone: "good", text: t.bpsk }
          : { tone: "warn", text: t.pskSmall(fixed(p.pskShift, 0)) }
  }

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setMode("am")
        setBits(INITIAL_BITS)
        setP(INITIAL)
      }}
    >
      <LabStage>
        <div className="flex flex-col gap-3">
          {digital && (
            <div className="pl-11 pr-3.5">
              <p className="mb-1 text-caption text-muted-foreground">{t.bits}</p>
              <div className="grid grid-cols-8 gap-1">
                {bits.map((b, i) => (
                  <Button
                    key={i}
                    size="sm"
                    aria-label={t.bit(i + 1, b)}
                    aria-pressed={b === 1}
                    className={b ? "tabular w-full border-foreground px-0" : "tabular w-full px-0 text-muted-foreground"}
                    onClick={() => setBits((old) => old.map((v, k) => (k === i ? 1 - v : v)))}
                  >
                    {b}
                  </Button>
                ))}
              </div>
            </div>
          )}
          <Plot
            height={digital ? 136 : 150}
            x={{ min: 0, max: WINDOW, label: t.time, ticks: TIME_TICKS }}
            y={digital ? { min: -0.3, max: 1.3, ticks: [0, 1] } : { min: -1.3, max: 1.3, ticks: [-1, 0, 1] }}
            series={[digital ? { points: bitSteps, step: true, label: t.bitStream, color: trace.second } : { fn: (t) => Math.sin(TAU * TONE * t), label: t.sine, color: trace.second }]}
            ariaLabel={t.basebandPlot}
          />
          <Plot
            height={190}
            x={{ min: 0, max: WINDOW, label: t.time, ticks: TIME_TICKS }}
            y={mode === "am" ? { min: -2.6, max: 2.6, ticks: [-2, -1, 0, 1, 2] } : { min: -1.3, max: 1.3, ticks: [-1, 0, 1] }}
            series={[
              { points: wave, label: t.modulated, color: trace.voltage, width: 1.5 },
              ...(mode === "am"
                ? [
                    { points: envelope, label: t.envelope, color: trace.ref, dashed: true, width: 1.5 },
                    { points: envelope.map(([t, a]) => [t, -a] as [number, number]), color: trace.ref, dashed: true, width: 1.5 },
                  ]
                : []),
            ]}
            ariaLabel={t.modulatedPlot}
          />
        </div>
      </LabStage>
      <LabControls>
        <ControlField label={t.scheme}>
          <Segmented size="sm" value={mode} onValueChange={setMode} options={MODES} aria-label={t.scheme} />
        </ControlField>
        {slider}
      </LabControls>
      <LabReadouts>
        <Readout label={t.carrier} value={formatSI(CARRIER * 1000, "Hz")} sub={t.slowed} />
        {readouts.map((r) => (
          <Readout key={r.label} label={r.label} value={r.value} sub={r.sub} />
        ))}
      </LabReadouts>
      <LabNote tone={note.tone}>{note.text}</LabNote>
    </Lab>
  )
}
