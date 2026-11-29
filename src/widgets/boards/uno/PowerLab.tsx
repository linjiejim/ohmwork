import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Chip, Diode, Fuse, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Mosfet, OpAmp, Port, Rail, Readout, Schematic, SliderField, SwitchField, Wire, chipPins, formatSI, trace, type ChipSpec } from "@/lab"

/*
 * Plug in USB, an adapter, or both, and watch which one ends up on +5V. Canvas 380 × 260, drawn to fit a
 * phone without scrolling (minScale 0.82).
 *   adapter row y 50: port (24) → D1 40…100 → VIN → U1 IN (131); U1 box 145…235; OUT (249, 50) → +5V at x 330
 *   VIN tap (115, 50) ↓ (115, 140) → U5A + (170, 140); − (170, 168) ← "3.3 V"; U5A at (210, 154), out (254, 154)
 *   gate: (254, 154) → (280, 154) → (280, 206) → T1 gate (302, 206); T1 flipped at (316, 206): source (330, 176) ↑ +5V
 *   USB row y 236: port (24) → F1 40…100 → (330, 236) = T1 drain
 * Simplified on purpose: the divider is one tap, the 3.3 V is a fixed reference.
 */
const U1: ChipSpec = { x: 190, y: 50, w: 90, h: 44, left: ["IN"], right: ["OUT"] }

/** Forward drop of D1 (an M7, 1N4007 class) at the board's current, roughly. */
const D1_DROP = 0.7
/** NCP1117 dropout, roughly: below VIN ≈ 6.1 V its output sags. */
const DROPOUT = 1.1

const COPY = {
  zh: {
    title: "谁在给 +5V 供电",
    hint: "开关 USB 和适配器，再拖适配器的电压。看比较器什么时候翻转、T1 什么时候断开。",
    label: "简化的 Uno 电源选择电路：适配器经二极管和稳压器，USB 经保险丝和 P 沟道 MOSFET，都接到 +5V；比较器比较 VIN 的一半和 3.3 V",
    usb: "插着 USB",
    adapterPort: "适配器",
    adapter: "插着适配器",
    adapterV: "适配器电压",
    vin: "VIN",
    half: "VIN 的一半",
    cmp: "比较器输出",
    high: "高",
    low: "低",
    t1: "T1",
    on: "导通",
    off: "关断",
    rail: "+5V",
    from: "+5V 来自",
    none: "没电",
    fromUsb: "USB",
    fromAdapter: "适配器",
    fromBoth: "两路都接着",
    notes: {
      none: "什么都没插，板子没电。",
      usb: "只有 USB：VIN 是 0，比较器输出低，T1 导通，USB 经 F1 和 T1 给 +5V 供电。",
      adapter: (v: string) => `只有适配器：VIN ≈ ${v}，U1 把它稳成 5 V。比较器输出高，T1 关断，USB 那一路本来也没东西。`,
      both: (v: string) => `适配器把 VIN 抬到 ${v}，一半超过了 3.3 V，比较器输出高，T1 关断：适配器接管，USB 只给 16U2 那颗芯片供电。`,
      tie: (v: string) => `VIN 只有 ${v}，一半没到 3.3 V，比较器还是低，T1 仍然导通：USB 和 U1 同时接在 +5V 上。适配器要高过约 7.4 V（6.6 V 加 D1 的压降）才会接管，这也是官方建议 7–12 V 的原因之一。`,
      sag: (v: string) => `适配器太低：VIN ${v}，U1 的输出到不了 5 V。`,
    },
  },
  en: {
    title: "Who's powering +5V",
    hint: "Switch USB and the adapter on and off, then drag the adapter voltage. Watch when the comparator flips and when T1 turns off.",
    label: "Simplified Uno power selection: the adapter through a diode and a regulator, and USB through a fuse and a P-channel MOSFET, both to +5V; a comparator compares half of VIN with 3.3 V",
    usb: "USB plugged in",
    adapterPort: "Adapter",
    adapter: "Adapter plugged in",
    adapterV: "Adapter voltage",
    vin: "VIN",
    half: "VIN/2 =",
    cmp: "Comparator output",
    high: "High",
    low: "Low",
    t1: "T1",
    on: "On",
    off: "Off",
    rail: "+5V",
    from: "+5V comes from",
    none: "Nothing",
    fromUsb: "USB",
    fromAdapter: "Adapter",
    fromBoth: "Both at once",
    notes: {
      none: "Nothing is plugged in, so the board has no power.",
      usb: "USB only: VIN is 0, the comparator output is low, T1 is on, and USB feeds +5V through F1 and T1.",
      adapter: (v: string) => `Adapter only: VIN ≈ ${v}, and U1 regulates it to 5 V. The comparator output is high and T1 is off; there was nothing on the USB side anyway.`,
      both: (v: string) => `The adapter lifts VIN to ${v}. Half of that is above 3.3 V, so the comparator output goes high and T1 turns off: the adapter takes over, and USB powers only the 16U2 chip.`,
      tie: (v: string) => `VIN is only ${v}. Half of that hasn't reached 3.3 V, so the comparator is still low and T1 stays on: USB and U1 are both connected to +5V at once. The adapter has to be above about 7.4 V (6.6 V plus D1's drop) to take over, which is one reason the official recommendation is 7–12 V.`,
      sag: (v: string) => `The adapter is too low: with VIN at ${v}, U1's output can't reach 5 V.`,
    },
  },
}

export function UnoPowerLab() {
  const t = useCopy(COPY)
  const [usb, setUsb] = React.useState(true)
  const [adapter, setAdapter] = React.useState(false)
  const [vAd, setVAd] = React.useState(9)
  const reset = () => {
    setUsb(true)
    setAdapter(false)
    setVAd(9)
  }

  const vin = adapter ? Math.max(0, vAd - D1_DROP) : 0
  const half = vin / 2
  const cmpHigh = half > 3.3
  const t1On = usb && !cmpHigh
  const u1Out = vin > 0 ? Math.min(5, Math.max(0, vin - DROPOUT)) : 0
  const rail = Math.max(t1On ? 5 : 0, u1Out)
  const source = t1On && u1Out > 0 ? "both" : t1On ? "usb" : u1Out > 0 ? "adapter" : "none"

  const u1 = chipPins(U1)
  // current along each path, for the dots (amps, nominal 100 mA load)
  const iAd = source === "adapter" ? 0.1 : source === "both" ? 0.05 : 0
  const iUsb = source === "usb" ? 0.1 : source === "both" ? 0.05 : 0
  const v = formatSI(vin, "V")
  const note =
    source === "none" ? t.notes.none : source === "usb" ? t.notes.usb : source === "both" ? t.notes.tie(v) : u1Out < 4.9 ? t.notes.sag(v) : usb ? t.notes.both(v) : t.notes.adapter(v)

  return (
    <Lab title={t.title} hint={t.hint} onReset={reset}>
      <LabStage>
        <Schematic width={380} height={260} minScale={0.82} label={t.label}>
          {/* adapter → D1 → VIN → U1 → +5V */}
          <g opacity={adapter ? 1 : 0.3}>
            <Port x={24} y={50} label={t.adapterPort} side="top" />
            <Wire points={[[24, 50], [40, 50]]} current={iAd} scale={0.1} />
            <Diode x={70} y={50} label="D1" />
            <Wire points={[[100, 50], u1.IN]} current={iAd} scale={0.1} />
            <Chip {...U1} label="U1" sub="5 V" />
            <Wire points={[u1.OUT, [330, 50]]} current={iAd} scale={0.1} />
          </g>
          <Rail x={330} y={50} label={`+5V ${formatSI(rail, "V")}`} color={rail > 0 ? trace.voltage : undefined} />

          {/* VIN/2 → comparator ← 3.3 V */}
          <Wire points={[[115, 50], [115, 140], [170, 140]]} color={adapter ? trace.voltage : undefined} />
          <Label x={109} y={104} anchor="end" size={12} muted>
            {`${t.half} ${formatSI(half, "V")}`}
          </Label>
          <Wire points={[[146, 168], [170, 168]]} />
          <Label x={140} y={172} anchor="end" size={12} muted>
            3.3 V
          </Label>
          <OpAmp x={210} y={154} plusOnTop label="U5A" labelSide="top" />
          <Wire points={[[254, 154], [280, 154], [280, 206], [302, 206]]} color={cmpHigh ? trace.voltage : undefined} />
          <Label x={258} y={146} anchor="start" size={12} color={cmpHigh ? trace.voltage : "var(--muted-foreground)"}>
            {cmpHigh ? t.high : t.low}
          </Label>

          {/* USB → F1 → T1 → +5V */}
          <g opacity={usb ? 1 : 0.3}>
            <Port x={24} y={236} label="USB" side="top" />
            <Wire points={[[24, 236], [40, 236]]} current={iUsb} scale={0.1} />
            <Fuse x={70} y={236} label="F1" labelSide="bottom" />
            <Wire points={[[100, 236], [330, 236]]} current={iUsb} scale={0.1} />
          </g>
          <Mosfet x={316} y={206} type="p" flip label="T1" value={t1On ? t.on : t.off} color={t1On ? trace.good : undefined} />
          <Wire points={[[330, 176], [330, 50]]} current={iUsb} scale={0.1} />
        </Schematic>
      </LabStage>
      <LabControls>
        <SwitchField label={t.usb} checked={usb} onChange={setUsb} />
        <SwitchField label={t.adapter} checked={adapter} onChange={setAdapter} />
        <SliderField label={t.adapterV} value={vAd} onChange={setVAd} min={5} max={12} step={0.1} unit="V" color={trace.voltage} disabled={!adapter} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.vin} value={formatSI(vin, "V")} color={trace.voltage} />
        <Readout label={t.cmp} value={cmpHigh ? t.high : t.low} />
        <Readout label={t.t1} value={t1On ? t.on : t.off} />
        <Readout label={t.from} value={{ none: t.none, usb: t.fromUsb, adapter: t.fromAdapter, both: t.fromBoth }[source]} />
      </LabReadouts>
      <LabNote tone={source === "none" || (source === "adapter" && u1Out < 4.9) ? "warn" : source === "both" ? "warn" : "neutral"}>{note}</LabNote>
    </Lab>
  )
}
