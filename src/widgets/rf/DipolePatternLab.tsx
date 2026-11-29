import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Button, ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Readout, Schematic, SliderField, TAU, fixed, trace } from "@/lab"

/**
 * Far field of a thin centre-fed dipole with a sinusoidal current, θ measured
 * from the wire: |cos(kL/2·cos θ) − cos(kL/2)| / sin θ, with kL/2 = π·L/λ.
 * On the axis (sin θ → 0) the limit is 0.
 */
function field(length: number, theta: number) {
  const s = Math.sin(theta)
  if (Math.abs(s) < 1e-6) return 0
  const a = Math.PI * length
  return Math.abs((Math.cos(a * Math.cos(theta)) - Math.cos(a)) / s)
}

/** Peak direction, −3 dB width of the main lobe, and directivity by integrating the pattern over the sphere. */
function analyse(length: number) {
  const n = 1440
  const step = Math.PI / n
  let max = 0
  let peak = Math.PI / 2
  let integral = 0
  for (let i = 0; i <= n; i++) {
    const theta = i * step
    const f = field(length, theta)
    // the pattern is mirror-symmetric about 90°, so look for the peak in the first half only
    if (i <= n / 2 && f > max + 1e-9) {
      max = f
      peak = theta
    }
    integral += (i === 0 || i === n ? 0.5 : 1) * f * f * Math.sin(theta) * step
  }
  const half = max * Math.SQRT1_2
  let lo = peak
  let hi = peak
  while (lo > 0 && field(length, lo) >= half) lo -= step
  while (hi < Math.PI && field(length, hi) >= half) hi += step
  const directivity = integral > 0 ? (2 * max * max) / integral : 1
  return { max: max || 1, peakDeg: (peak * 180) / Math.PI, widthDeg: ((hi - lo) * 180) / Math.PI, dbi: 10 * Math.log10(directivity) }
}

const PRESETS = [0.5, 1, 1.25, 1.5]

/* polar plot: 280 × 264, centre (140, 134), radius 100. The antenna lies along the horizontal axis. */
const CX = 140
const CY = 134
const R = 100
/* current plot: 270 × 128, antenna on y = 66, one wavelength = 160 px. */
const AX = 135
const AY = 66
const PX_PER_WAVELENGTH = 160

const COPY = {
  zh: {
    split: (a: number, b: number) => `主瓣分裂了：天线上方向相反的几段电流在垂直方向互相抵消，最强的方向歪到了 ${a}° 和 ${b}°。天线不是越长越好。`,
    long: "超过一个波长：天线上出现了方向相反的电流（曲线翻到下方的部分），方向图冒出旁瓣。1.25λ 附近垂直方向的增益最高，约 5.2 dBi，再长主瓣就要分裂。",
    longer: "天线加长，主瓣变扁变窄，增益升高。但接近一个波长时，馈电点正好落在电流的零点上，阻抗高达上千欧，很难直接接 50 Ω 的线。",
    half: "半波偶极子：电流在中间最大、两端为零，馈电点阻抗约 73 Ω，容易匹配。垂直于天线的方向最强，顺着天线的方向什么也收不到。",
    small: "比半波短很多的「电小天线」：方向图几乎没变，理想增益也只低零点几 dB。代价在别处：辐射电阻只剩几欧到十几欧，还串着很大的容抗，难匹配、带宽窄，损耗吃掉大半功率。",
    title: "偶极子的电流与方向图",
    hint: "拖动天线长度：上图是导线上的电流驻波，下图是它向各个方向辐射的强弱。",
    currentLabel: (l: string) => `长 ${l} 个波长的偶极子上的电流分布`,
    feedPoint: "馈电点",
    currentCaption: "电流分布。翻到下方的部分，电流方向相反。",
    patternLabel: (l: string, peak: number) => `长 ${l} 个波长的偶极子的方向图，最强方向与天线成 ${peak} 度`,
    broadsideMark: "90°（垂直于天线）",
    patternCaption: "方向图：离中心越远，这个方向辐射越强。虚线圈是半功率（−3 dB）。",
    length: "天线总长 L",
    presets: "常见长度",
    peak: "最强方向（与天线的夹角）",
    peaks: (a: number, b: number) => `${a}° 和 ${b}°`,
    broadside: "垂直于天线",
    off: "偏离了垂直方向",
    width: "主瓣宽度（−3 dB）",
    gain: "增益（理想、无损耗）",
    standard: "半波偶极子的标准值",
  },
  en: {
    split: (a: number, b: number) => `The main lobe has split: sections of current flowing in opposite directions on the antenna cancel each other in the perpendicular direction, and the strongest directions have tilted to ${a}° and ${b}°. A longer antenna isn't always better.`,
    long: "Longer than one wavelength: currents flowing in opposite directions appear on the antenna (where the curve dips below the wire), and the pattern grows side lobes. Around 1.25λ the gain in the perpendicular direction is highest, about 5.2 dBi; any longer and the main lobe splits.",
    longer: "As the antenna gets longer, the main lobe gets flatter and narrower and the gain rises. But near one wavelength the feed point lands right on a current null, the impedance reaches thousands of ohms, and it's hard to connect a 50 Ω line directly.",
    half: "Half-wave dipole: the current is largest in the middle and zero at the ends, and the feed-point impedance is about 73 Ω, easy to match. Radiation is strongest perpendicular to the antenna, and nothing is picked up along its axis.",
    small: "An “electrically small antenna”, much shorter than a half wave: the pattern hardly changes, and the ideal gain is only a few tenths of a dB lower. The cost is elsewhere: the radiation resistance drops to a few ohms or a few tens of ohms, with a large capacitive reactance in series, so it's hard to match, the bandwidth is narrow, and losses eat most of the power.",
    title: "A dipole's current and radiation pattern",
    hint: "Drag the antenna length: the top picture is the standing wave of current on the wire, the bottom one shows how strongly it radiates in each direction.",
    currentLabel: (l: string) => `Current distribution on a dipole ${l} wavelengths long`,
    feedPoint: "Feed point",
    currentCaption: "Current distribution. Where it dips below the wire, the current flows the other way.",
    patternLabel: (l: string, peak: number) => `Radiation pattern of a dipole ${l} wavelengths long; the strongest direction is at ${peak} degrees to the antenna`,
    broadsideMark: "90° (perpendicular to the antenna)",
    patternCaption: "Radiation pattern: the farther from the center, the stronger the radiation in that direction. The dashed circle is half power (−3 dB).",
    length: "Antenna length L",
    presets: "Common lengths",
    peak: "Strongest direction (angle to the antenna)",
    peaks: (a: number, b: number) => `${a}° and ${b}°`,
    broadside: "Perpendicular to the antenna",
    off: "Tilted away from perpendicular",
    width: "Main lobe width (−3 dB)",
    gain: "Gain (ideal, lossless)",
    standard: "The standard half-wave dipole value",
  },
}

/** A dipole of adjustable length: the standing wave of current on it, and the radiation pattern that current produces. */
export function DipolePatternLab() {
  const t = useCopy(COPY)
  const [length, setLength] = React.useState(0.5)
  const { max, peakDeg, widthDeg, dbi } = React.useMemo(() => analyse(length), [length])
  const broadside = peakDeg > 89.5
  const peakText = Math.round(peakDeg)

  // radiation pattern, one point per degree all the way round
  let pattern = ""
  for (let deg = 0; deg <= 360; deg++) {
    const theta = (deg * Math.PI) / 180
    const r = (R * field(length, theta)) / max
    pattern += `${deg ? "L" : "M"}${(CX + r * Math.cos(theta)).toFixed(1)} ${(CY - r * Math.sin(theta)).toFixed(1)}`
  }
  pattern += "Z"
  const peaks = broadside ? [90, 270] : [peakDeg, 180 - peakDeg, 180 + peakDeg, 360 - peakDeg]

  // current along the wire: sin(k·(L/2 − |z|)), normalised to its largest value
  const half = length / 2
  const currentMax = length >= 0.5 ? 1 : Math.sin(Math.PI * length)
  let current = ""
  const steps = 120
  for (let i = 0; i <= steps; i++) {
    const z = -half + (length * i) / steps
    const amp = Math.sin(TAU * (half - Math.abs(z))) / currentMax
    current += `${i ? "L" : "M"}${(AX + z * PX_PER_WAVELENGTH).toFixed(1)} ${(AY - 36 * amp).toFixed(1)}`
  }
  const armPx = half * PX_PER_WAVELENGTH

  let note: { tone: "neutral" | "good" | "warn"; text: string }
  if (!broadside) note = { tone: "warn", text: t.split(peakText, 180 - peakText) }
  else if (length > 1.02) note = { tone: "neutral", text: t.long }
  else if (length >= 0.6) note = { tone: "neutral", text: t.longer }
  else if (length > 0.4) note = { tone: "good", text: t.half }
  else note = { tone: "warn", text: t.small }

  return (
    <Lab title={t.title} hint={t.hint} onReset={() => setLength(0.5)}>
      <LabStage>
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
          <figure>
            <Schematic width={270} height={128} label={t.currentLabel(fixed(length, 2))}>
              <Label x={AX} y={14} size={12} muted>
                {t.feedPoint}
              </Label>
              <path d={`${current}L${(AX + armPx).toFixed(1)} ${AY}L${(AX - armPx).toFixed(1)} ${AY}Z`} fill={trace.current} opacity={0.12} stroke="none" />
              <path d={current} stroke={trace.current} strokeWidth={2} />
              <path d={`M${(AX - armPx).toFixed(1)} ${AY}H${AX - 3}M${AX + 3} ${AY}H${(AX + armPx).toFixed(1)}`} strokeWidth={3} strokeLinecap="butt" />
              <path d={`M${(AX - armPx).toFixed(1)} 110H${(AX + armPx).toFixed(1)}M${(AX - armPx).toFixed(1)} 106V114M${(AX + armPx).toFixed(1)} 106V114`} stroke="var(--muted-foreground)" strokeWidth={1.25} />
              <Label x={AX} y={125} size={12} muted>
                L = {fixed(length, 2)} λ
              </Label>
            </Schematic>
            <figcaption className="mt-1 max-w-[270px] text-center text-caption text-muted-foreground">{t.currentCaption}</figcaption>
          </figure>
          <figure>
            <Schematic width={280} height={264} label={t.patternLabel(fixed(length, 2), peakText)}>
              <g stroke="var(--border)" strokeWidth={1}>
                {[0, 30, 60, 90, 120, 150].map((deg) => {
                  const dx = R * Math.cos((deg * Math.PI) / 180)
                  const dy = R * Math.sin((deg * Math.PI) / 180)
                  return <line key={deg} x1={(CX - dx).toFixed(1)} y1={(CY + dy).toFixed(1)} x2={(CX + dx).toFixed(1)} y2={(CY - dy).toFixed(1)} />
                })}
                <circle cx={CX} cy={CY} r={25} />
                <circle cx={CX} cy={CY} r={50} />
                <circle cx={CX} cy={CY} r={75} />
              </g>
              <circle cx={CX} cy={CY} r={R} stroke="var(--input)" strokeWidth={1} />
              <circle cx={CX} cy={CY} r={R * Math.SQRT1_2} stroke="var(--muted-foreground)" strokeWidth={1} strokeDasharray="3 4" />
              <path d={pattern} fill={trace.voltage} fillOpacity={0.12} stroke={trace.voltage} strokeWidth={2} />
              <path d={`M${CX - 14} ${CY}H${CX - 3}M${CX + 3} ${CY}H${CX + 14}`} strokeWidth={3} strokeLinecap="butt" />
              {peaks.map((deg) => (
                <circle key={deg} cx={(CX + R * Math.cos((deg * Math.PI) / 180)).toFixed(1)} cy={(CY - R * Math.sin((deg * Math.PI) / 180)).toFixed(1)} r={4} fill={trace.voltage} stroke="var(--sunken)" strokeWidth={1.5} />
              ))}
              <Label x={CX} y={21} size={12} muted>
                {t.broadsideMark}
              </Label>
              <Label x={CX} y={254} size={12} muted>
                90°
              </Label>
              <Label x={CX + R + 6} y={CY + 4} anchor="start" size={12} muted>
                0°
              </Label>
              <Label x={CX - R - 6} y={CY + 4} anchor="end" size={12} muted>
                180°
              </Label>
            </Schematic>
            <figcaption className="mt-1 max-w-[280px] text-center text-caption text-muted-foreground">{t.patternCaption}</figcaption>
          </figure>
        </div>
      </LabStage>
      <LabControls>
        <SliderField label={t.length} value={length} onChange={setLength} min={0.1} max={1.5} step={0.01} format={(v) => `${fixed(v, 2)} λ`} />
        <ControlField label={t.presets}>
          {PRESETS.map((v) => (
            <Button key={v} size="sm" aria-pressed={length === v} className={length === v ? "border-foreground" : undefined} onClick={() => setLength(v)}>
              {v} λ
            </Button>
          ))}
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={t.peak} value={broadside ? "90°" : t.peaks(peakText, 180 - peakText)} color={trace.voltage} sub={broadside ? t.broadside : t.off} />
        <Readout label={t.width} value={`${fixed(widthDeg, 0)}°`} />
        <Readout label={t.gain} value={`${fixed(dbi, 2)} dBi`} sub={Math.abs(length - 0.5) < 0.005 ? t.standard : undefined} />
      </LabReadouts>
      <LabNote tone={note.tone}>{note.text}</LabNote>
    </Lab>
  )
}
