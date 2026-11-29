import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, SliderField, formatSI, trace } from "@/lab"

/*
 * The race inside esptool's reset: EN is let go at t = 0 and climbs along R11 × C; a moment later RTS rises and
 * Q2 pulls IO0 low. The chip leaves reset when EN passes 75% of 3.3 V and reads IO0 right then.
 * Time is in milliseconds on the plot, seconds in the model.
 */

/** R11, the EN pull-up. */
const R = 10e3
const VDD = 3.3
/** EN counts as high above 0.75 VDD (the datasheet's V_IH for CHIP_PU). */
const VTH = 0.75 * VDD
/** How long esptool keeps IO0 low before letting go (its default reset delay). */
const IO0_LOW = 0.05
/** The strapping pins must hold for at least this long after EN goes high. */
const HOLD = 1e-3

const COPY = {
  zh: {
    title: "EN 上的电容和「Failed to connect」",
    hint: "t = 0 时 EN 被放开，紧接着 IO0 被拉低。两步之间隔多久要看电脑和驱动，没人能保证。拖电容和间隔，看芯片离开复位那一刻 IO0 落下了没有。",
    plot: "EN 和 IO0 的电压随时间变化",
    time: "时间 (ms)",
    volts: "电压 (V)",
    en: "EN",
    io0: "IO0",
    threshold: "门槛 75%",
    release: "离开复位",
    c: "EN 上的电容",
    gap: "IO0 晚落下",
    tau: "τ = R11 × C",
    tRel: "EN 过门槛",
    tIo0: "IO0 落下",
    result: "结果",
    download: "下载模式",
    fail: "连不上",
    notes: {
      ok: (gap: string, rel: string, margin: string) => `IO0 在 ${gap} 就落下了，EN 到 ${rel} 才升过门槛，中间还有 ${margin} 的余量：芯片离开复位时读到 IO0 是低，进入下载模式。`,
      fail: (gap: string, rel: string) =>
        `EN 在 ${rel} 就升过了门槛，IO0 到 ${gap} 才落下：芯片离开复位时 IO0 还是高，照常跑原来的程序。esptool 等不到回应，报「Failed to connect」。加大 EN 上的电容，或者按住 BOOT 键再下载。`,
    },
  },
  en: {
    title: "The capacitor on EN and “Failed to connect”",
    hint: "At t = 0 EN is let go, and right after that IO0 is pulled low. How long passes between the two depends on the computer and the driver, and nobody can guarantee it. Drag the capacitor and the delay, and see whether IO0 has fallen by the moment the chip leaves reset.",
    plot: "EN and IO0 voltages over time",
    time: "Time (ms)",
    volts: "Voltage (V)",
    en: "EN",
    io0: "IO0",
    threshold: "75% threshold",
    release: "Leaves reset",
    c: "Capacitor on EN",
    gap: "IO0 falls later by",
    tau: "τ = R11 × C",
    tRel: "EN crosses threshold",
    tIo0: "IO0 falls",
    result: "Result",
    download: "Download mode",
    fail: "Can't connect",
    notes: {
      ok: (gap: string, rel: string, margin: string) => `IO0 falls at ${gap}, and EN doesn't pass the threshold until ${rel}, leaving ${margin} to spare: when the chip leaves reset it reads IO0 low and enters download mode.`,
      fail: (gap: string, rel: string) =>
        `EN passes the threshold at ${rel}, but IO0 doesn't fall until ${gap}: when the chip leaves reset IO0 is still high, so it runs the old program as usual. esptool gets no reply and reports “Failed to connect”. Make the capacitor on EN bigger, or hold down the BOOT button and upload again.`,
    },
  },
}

export function Esp32EnLab() {
  const t = useCopy(COPY)
  const [c, setC] = React.useState(200e-9)
  const [gap, setGap] = React.useState(1e-3)
  const reset = () => {
    setC(200e-9)
    setGap(1e-3)
  }

  const tau = R * c
  const tRel = tau * Math.log(VDD / (VDD - VTH))
  const ok = gap < tRel && tRel + HOLD < gap + IO0_LOW
  const ms = (s: number) => s * 1000
  const en = (x: number) => (x < 0 ? 0 : VDD * (1 - Math.exp(-x / ms(tau))))
  const io0 = (x: number) => (x < ms(gap) ? VDD : 0)
  const f = (s: number) => formatSI(s, "s")

  return (
    <Lab title={t.title} hint={t.hint} onReset={reset}>
      <LabStage plain>
        <Plot
          ariaLabel={t.plot}
          height={220}
          x={{ min: -1, max: 16, label: t.time }}
          y={{ min: -0.3, max: 3.9, label: t.volts, ticks: [0, 1, 2, 3] }}
          series={[
            { fn: io0, label: t.io0, color: trace.fourth, step: true },
            { fn: en, label: t.en, color: trace.voltage },
          ]}
          lines={[
            { y: VTH, label: t.threshold },
            { x: ms(tRel), label: t.release, color: ok ? trace.good : trace.power },
          ]}
          samples={500}
        />
      </LabStage>
      <LabControls>
        <SliderField label={t.c} value={c} onChange={setC} min={10e-9} max={1e-6} log snap="E24" unit="F" color={trace.voltage} />
        <SliderField label={t.gap} value={gap} onChange={setGap} min={0.1e-3} max={5e-3} step={0.1e-3} unit="s" color={trace.fourth} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.tau} value={f(tau)} />
        <Readout label={t.tRel} value={f(tRel)} color={trace.voltage} />
        <Readout label={t.tIo0} value={f(gap)} color={trace.fourth} />
        <Readout label={t.result} value={ok ? t.download : t.fail} />
      </LabReadouts>
      <LabNote tone={ok ? "good" : "bad"}>{ok ? t.notes.ok(f(gap), f(tRel), f(tRel - gap)) : t.notes.fail(f(gap), f(tRel))}</LabNote>
    </Lab>
  )
}
