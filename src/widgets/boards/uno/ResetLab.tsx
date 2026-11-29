import * as React from "react"
import { useCopy } from "@/i18n/react"
import { ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, Segmented, SliderField, SwitchField, formatSI, trace } from "@/lab"

/** RN1D, the RESET pull-up. */
const R = 10e3
/** Where D2 holds RESET when it conducts: 5 V plus a diode drop. */
const CLAMP = 5.6

const COPY = {
  zh: {
    title: "RESET 脚上的电压",
    hint: "选「打开串口」或「关闭串口」，再改 C5 的大小、拆掉 D2，看 RESET 怎么变。",
    plot: "DTR 和 RESET 的电压随时间变化",
    time: "时间 (ms)",
    volts: "电压 (V)",
    dtr: "DTR",
    reset: "RESET",
    event: "电脑这时",
    open: "打开串口",
    close: "关闭串口",
    c5: "C5",
    d2: "装着 D2",
    tau: "时间常数 τ = R × C",
    low: "RESET 低于 1 V 的时间",
    peak: "RESET 最高",
    notes: {
      open: (low: string) => `DTR 落下的瞬间 RESET 也被拽到 0 V，再沿 RC 曲线爬回 5 V。它在 1 V 以下待了约 ${low}：328P 只需要复位脚低几微秒，这足够了。`,
      tiny: (low: string) => `C5 太小，RESET 只低了约 ${low}，复位勉强能成，再小就不可靠了。`,
      close: "DTR 跳回 5 V，D2 导通，把 RESET 钳在 5.6 V 左右，再慢慢回到 5 V。",
      noClamp: "没有 D2：DTR 的跳变原样传过来，RESET 冲到接近 10 V，超过了 328P 引脚的耐压。",
    },
  },
  en: {
    title: "The voltage on the RESET pin",
    hint: "Pick “Open the port” or “Close the port”, then change C5 and remove D2, and watch how RESET changes.",
    plot: "DTR and RESET voltages over time",
    time: "Time (ms)",
    volts: "Voltage (V)",
    dtr: "DTR",
    reset: "RESET",
    event: "What the computer does",
    open: "Open the port",
    close: "Close the port",
    c5: "C5",
    d2: "D2 fitted",
    tau: "Time constant τ = R × C",
    low: "Time RESET stays below 1 V",
    peak: "RESET peak",
    notes: {
      open: (low: string) => `The moment DTR falls, RESET is dragged to 0 V too, then climbs back to 5 V along the RC curve. It stays below 1 V for about ${low}: the 328P needs its reset pin low for only a few microseconds, so that's plenty.`,
      tiny: (low: string) => `C5 is too small: RESET is low for only about ${low}. Reset barely works; any smaller and it's unreliable.`,
      close: "DTR jumps back to 5 V, D2 conducts and clamps RESET at about 5.6 V, then RESET settles slowly back to 5 V.",
      noClamp: "Without D2, DTR's jump comes straight through and RESET shoots up to nearly 10 V, beyond what the 328P's pins can withstand.",
    },
  },
}

export function UnoResetLab() {
  const t = useCopy(COPY)
  const [closing, setClosing] = React.useState(false)
  const [c, setC] = React.useState(100e-9)
  const [d2, setD2] = React.useState(true)
  const reset = () => {
    setClosing(false)
    setC(100e-9)
    setD2(true)
  }
  const tau = R * c
  const ms = (s: number) => s * 1000
  // t in ms; the edge is at 0
  const dtr = (x: number) => (x < 0 ? (closing ? 0 : 5) : closing ? 5 : 0)
  const resetV = (x: number) => {
    if (x < 0) return 5
    const decay = Math.exp(-x / ms(tau))
    if (!closing) return 5 * (1 - decay)
    return d2 ? 5 + (CLAMP - 5) * decay : 5 + 5 * decay
  }
  const lowFor = closing ? 0 : -tau * Math.log(1 - 1 / 5) // time spent below 1 V after falling to 0
  const peak = closing ? (d2 ? CLAMP : 10) : 5
  const span = Math.max(2, Math.min(20, ms(tau) * 5))
  const note = closing ? (d2 ? t.notes.close : t.notes.noClamp) : lowFor < 50e-6 ? t.notes.tiny(formatSI(lowFor, "s")) : t.notes.open(formatSI(lowFor, "s"))

  return (
    <Lab title={t.title} hint={t.hint} onReset={reset}>
      <LabStage plain>
        <Plot
          ariaLabel={t.plot}
          height={220}
          x={{ min: -span * 0.15, max: span, label: t.time }}
          y={{ min: -0.5, max: 10.5, label: t.volts, ticks: [0, 5, 10] }}
          series={[
            { fn: dtr, label: t.dtr, color: trace.second, step: true },
            { fn: resetV, label: t.reset, color: trace.voltage },
          ]}
          lines={[{ x: 0 }]}
          samples={400}
        />
      </LabStage>
      <LabControls>
        <ControlField label={t.event} className="col-span-full">
          <Segmented<"open" | "close">
            size="sm"
            value={closing ? "close" : "open"}
            onValueChange={(v) => setClosing(v === "close")}
            options={[
              { value: "open", label: t.open },
              { value: "close", label: t.close },
            ]}
          />
        </ControlField>
        <SliderField label={t.c5} value={c} onChange={setC} min={10e-9} max={1e-6} log snap="E12" unit="F" />
        <SwitchField label={t.d2} checked={d2} onChange={setD2} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.tau} value={formatSI(tau, "s")} />
        <Readout label={closing ? t.peak : t.low} value={closing ? formatSI(peak, "V") : formatSI(lowFor, "s")} color={trace.voltage} />
      </LabReadouts>
      <LabNote tone={closing && !d2 ? "bad" : "neutral"}>{note}</LabNote>
    </Lab>
  )
}
