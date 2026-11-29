import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Button, Capacitor, Chip, ControlField, Ground, Inductor, Junction, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Port, Rail, Readout, Resistor, Schematic, SliderField, SwitchField, Wire, chipPins, formatSI, percent, trace, type ChipSpec } from "@/lab"

/*
 * Feed VSYS anything from 1.8 to 5.5 V and watch U2 keep 3V3 where it is. Canvas 380 × 250, drawn to fit a
 * phone (minScale 0.82).
 *   VSYS row y 90: port (40) → U2 VIN (136); junction 80, R5 80 × 90…150, R6 80 × 150…210 to ground, labels left
 *   ADC tap (80, 150) → port (116, 150), name and reading under it
 *   U2 box 150…270 × 70…170 (pitch 60): LX1 (180, 56), LX2 (240, 56) up to L1 180…240 at y 36; VOUT (284, 120)
 *     → rail at (350, 120), junction 310, C2 310 × 120…180, labels right; PS (210, 184) → GPIO23 port (210, 214)
 *   ripple sketch 292…372 × 54…64, name above it at y 32
 * Simplified on purpose: no D1, no Q1 (the walks show them), and U2 is ideal: power in = power out.
 */
const U2: ChipSpec = { x: 210, y: 120, w: 120, h: 100, left: ["VIN", ""], top: ["LX1", "LX2"], right: ["VOUT"], bottom: ["PS"], pitch: 60 }

/** VSYS on USB: 5 V less the drop across D1, a Schottky (a few tenths of a volt at the board's current, roughly). */
const USB_VSYS = 4.7
const LI_ION = 3.7
const THREE_AA = 4.5
/** Nominal load on 3V3 for the moving dots, amps. */
const LOAD = 0.1
/** Within this of 3.3 V the converter is between its two modes. */
const BAND = 0.15

const COPY = {
  zh: {
    title: "VSYS 变，3V3 不变",
    hint: "点一种电源，或者拖 VSYS。看 U2 什么时候降压、什么时候升压，ADC3 又读到多少。",
    label: "简化的 Pico 电源：VSYS 进升降压芯片 U2，输出 3V3；VSYS 经 200 kΩ 和 100 kΩ 分压成三分之一送到 ADC3；GPIO23 接 U2 的 PS 脚",
    source: "接上",
    usb: "USB",
    liion: "一节锂电池",
    aa: "3 节 AA",
    vsys: "VSYS",
    ps: "GPIO23 拉高（PS = PWM）",
    adc: "ADC3",
    ripple: "纹波（示意）",
    high: "高",
    low: "低",
    mode: "U2 在",
    modes: { buck: "降压", mid: "过渡", boost: "升压" },
    out: "3V3",
    reading: "ADC3 读到",
    ldo: "换成 LDO",
    ldoNo: "出不来 3.3 V",
    ldoEff: (p: string) => `效率最多 ${p}`,
    notes: {
      buck: (v: string, adc: string) => `VSYS ${v} 比 3.3 V 高，U2 降压，3V3 稳在 3.3 V。ADC3 读到 ${adc}，乘 3 就是 VSYS。`,
      mid: (v: string) => `VSYS ${v} 和 3.3 V 差不多，U2 在降压和升压之间过渡，3V3 照样是 3.3 V。换成 LDO 这时就稳不住了：它的输入要比输出高出一个压差。`,
      boost: (v: string) => `VSYS 只有 ${v}，比 3.3 V 还低，U2 升压。从 VSYS 取的电流比 3V3 送出去的还大：功率差不多不变，电压低了，电流就大。`,
      pfm: "PS 是低，默认的 PFM：轻载时省电，纹波大一点。",
      pwm: "GPIO23 把 PS 拉高，换成 PWM：纹波小，轻载时多耗一点电。读 ADC 时这样更稳。",
    },
  },
  en: {
    title: "VSYS changes, 3V3 doesn't",
    hint: "Click a power source, or drag VSYS. Watch when U2 steps down and when it steps up, and what ADC3 reads.",
    label: "Simplified Pico power: VSYS goes into the buck-boost chip U2, which outputs 3V3; VSYS is divided to one third by 200 kΩ and 100 kΩ and goes to ADC3; GPIO23 connects to U2's PS pin",
    source: "Connect",
    usb: "USB",
    liion: "One Li-ion cell",
    aa: "Three AA cells",
    vsys: "VSYS",
    ps: "GPIO23 high (PS = PWM)",
    adc: "ADC3",
    ripple: "Ripple (sketch)",
    high: "high",
    low: "low",
    mode: "U2 mode",
    modes: { buck: "Buck", mid: "Both", boost: "Boost" },
    out: "3V3",
    reading: "ADC3 reads",
    ldo: "With an LDO",
    ldoNo: "Can't make 3.3 V",
    ldoEff: (p: string) => `At most ${p} efficient`,
    // pfm and pwm follow one of the sentences above in the same note, so they start with a space
    notes: {
      buck: (v: string, adc: string) => `VSYS, at ${v}, is above 3.3 V, so U2 steps down and 3V3 holds at 3.3 V. ADC3 reads ${adc}; times 3, that's VSYS.`,
      mid: (v: string) => `VSYS, at ${v}, is close to 3.3 V. U2 is changing over between stepping down and stepping up, and 3V3 is still 3.3 V. An LDO couldn't hold its output here: its input has to be above its output by the dropout voltage.`,
      boost: (v: string) => `VSYS is only ${v}, below 3.3 V, so U2 steps up. It draws more current from VSYS than 3V3 delivers: the power stays about the same, so at a lower voltage the current is higher.`,
      pfm: " PS is low, the default PFM: it saves power at light load, with a little more ripple.",
      pwm: " GPIO23 pulls PS high, switching to PWM: less ripple, and a little more power used at light load. ADC readings are steadier this way.",
    },
  },
}

/** A sketch of the ripple on 3V3: PFM comes in bursts with gaps, PWM is a steady fine sawtooth. */
function ripplePath(pwm: boolean) {
  const x0 = 292
  if (pwm) {
    let d = `M${x0} 60`
    for (let i = 0; i < 10; i++) d += `L${x0 + i * 8 + 4} 57.5L${x0 + i * 8 + 8} 60.5`
    return d
  }
  // a short burst of switching pumps the output up, then it sags slowly until the next burst
  let d = `M${x0} 64`
  for (const x of [x0, x0 + 40]) d += `L${x + 2} 60L${x + 3} 61L${x + 5} 57L${x + 6} 58L${x + 8} 54L${x + 40} 64`
  return d
}

export function PicoPowerLab() {
  const t = useCopy(COPY)
  const [vsys, setVsys] = React.useState(USB_VSYS)
  const [pwm, setPwm] = React.useState(false)
  const reset = () => {
    setVsys(USB_VSYS)
    setPwm(false)
  }

  const mode = vsys > 3.3 + BAND ? "buck" : vsys < 3.3 - BAND ? "boost" : "mid"
  const adc = vsys / 3
  const iIn = (3.3 * LOAD) / vsys
  const v = formatSI(vsys, "V")
  const a = formatSI(adc, "V")
  const ldo = vsys < 3.3 ? t.ldoNo : t.ldoEff(percent(3.3 / vsys))
  const note = `${mode === "buck" ? t.notes.buck(v, a) : mode === "mid" ? t.notes.mid(v) : t.notes.boost(v)}${pwm ? t.notes.pwm : t.notes.pfm}`
  const u2 = chipPins(U2)

  return (
    <Lab title={t.title} hint={t.hint} onReset={reset}>
      <LabStage>
        <Schematic width={380} height={250} minScale={0.82} label={t.label}>
          {/* VSYS → U2 */}
          <Port x={40} y={90} label={`${t.vsys} ${v}`} side="top" color={trace.voltage} />
          <Wire points={[[40, 90], u2.VIN]} current={iIn} scale={0.2} color={trace.voltage} />
          <Junction x={80} y={90} />

          {/* VSYS ÷ 3 → ADC3 */}
          <Resistor x={80} y={120} rot={90} label="R5" value="200 kΩ" labelSide="left" />
          <Junction x={80} y={150} />
          <Resistor x={80} y={180} rot={90} label="R6" value="100 kΩ" labelSide="left" />
          <Ground x={80} y={210} />
          <Wire points={[[80, 150], [116, 150]]} />
          <Port x={116} y={150} label={t.adc} side="bottom" />
          <Label x={116} y={185} size={12} color={trace.voltage}>
            {a}
          </Label>

          {/* U2 and L1 */}
          <Chip {...U2} label="U2" sub={t.modes[mode]} />
          <Wire points={[u2.LX1, [180, 36]]} />
          <Wire points={[u2.LX2, [240, 36]]} />
          <Inductor x={210} y={36} label="L1" />

          {/* 3V3 out */}
          <Wire points={[u2.VOUT, [350, 120]]} current={LOAD} scale={0.2} color={trace.voltage} />
          <Junction x={310} y={120} />
          <Capacitor x={310} y={150} rot={90} label="C2" value="47 µF" />
          <Ground x={310} y={180} />
          <Rail x={350} y={120} label="3V3" color={trace.voltage} />

          {/* ripple on 3V3, by PS mode */}
          <Label x={332} y={32} size={12} muted>
            {t.ripple}
          </Label>
          <path d={ripplePath(pwm)} stroke={trace.voltage} strokeWidth={1.4} />

          {/* PS ← GPIO23 */}
          <Wire points={[u2.PS, [210, 214]]} color={pwm ? trace.voltage : undefined} />
          <Port x={210} y={214} label={`GPIO23 ${pwm ? t.high : t.low}`} side="right" color={pwm ? trace.voltage : undefined} />
        </Schematic>
      </LabStage>
      <LabControls>
        <ControlField label={t.source} className="col-span-full">
          <Button size="sm" onClick={() => setVsys(USB_VSYS)}>
            {t.usb}
          </Button>
          <Button size="sm" onClick={() => setVsys(LI_ION)}>
            {t.liion}
          </Button>
          <Button size="sm" onClick={() => setVsys(THREE_AA)}>
            {t.aa}
          </Button>
        </ControlField>
        <SliderField label={t.vsys} value={vsys} onChange={setVsys} min={1.8} max={5.5} step={0.05} unit="V" color={trace.voltage} />
        <SwitchField label={t.ps} checked={pwm} onChange={setPwm} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.mode} value={t.modes[mode]} />
        <Readout label={t.out} value={formatSI(3.3, "V")} color={trace.voltage} />
        <Readout label={t.reading} value={a} />
        <Readout label={t.ldo} value={ldo} />
      </LabReadouts>
      <LabNote>{note}</LabNote>
    </Lab>
  )
}
