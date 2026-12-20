import * as React from "react"
import { useCopy } from "@/i18n/react"
import {
  Arrow, ControlField, Diode, Ground, Junction, Lab, LabControls, LabNote, LabReadouts, LabStage,
  Label, Port, Rail, Readout, Resistor, Schematic, Segmented, SliderField, Wire, fixed, formatSI, trace,
} from "@/lab"

const COPY = {
  zh: {
    title: "双二极管钳位",
    hint: "把输入拖到两端，沿蓝色箭头找电流路径。再调大电阻。",
    input: "输入电压", resistance: "限流电阻 R", kind: "二极管类型",
    silicon: "硅 PN", schottky: "肖特基",
    upper: "上管", lower: "下管", on: "导通", off: "截止",
    output: "输出", current: "限流电流", limits: "钳位范围",
    high: "上管导通，输入 → R → 上管 → VCC。",
    low: "下管导通，GND → 下管 → R → 输入。负号表示电流流回信号源。",
    idle: "两管截止，电阻上没有压降，输出跟着输入走。",
  },
  en: {
    title: "Two-diode clamp",
    hint: "Drag the input to each end. Trace the blue arrows, then increase R.",
    input: "Input voltage", resistance: "Series resistor R", kind: "Diode type",
    silicon: "Silicon PN", schottky: "Schottky",
    upper: "Upper", lower: "Lower", on: "on", off: "off",
    output: "Output", current: "Current in R", limits: "Clamp range",
    high: "Upper diode on. Input → R → upper diode → VCC.",
    low: "Lower diode on. GND → lower diode → R → input. Negative current flows back to the source.",
    idle: "Both diodes off. No voltage drops across R, so the output follows the input.",
  },
}

const VCC = 3.3
const volts = (v: number) => `${fixed(v, 1)} V`

/** High-impedance input, stiff rails and a constant drop. Positive current flows from IN to OUT. */
export function DiodeClampLab() {
  const t = useCopy(COPY)
  const [input, setInput] = React.useState(1.5)
  const [r, setR] = React.useState(1000)
  const [kind, setKind] = React.useState<"diode" | "schottky">("diode")
  // Compute the two boundaries in tenths of a volt so 3.3 + 0.3 lands exactly on the 3.6 V slider step.
  const dropTenths = kind === "diode" ? 7 : 3
  const min = -dropTenths / 10
  const max = (VCC * 10 + dropTenths) / 10
  const output = Math.min(max, Math.max(min, input))
  const current = (input - output) / r
  const high = current > 0
  const low = current < 0
  const path = high ? t.high : low ? t.low : t.idle
  const active = current !== 0 ? trace.current : undefined
  const upper = high ? trace.current : trace.ref
  const lower = low ? trace.current : trace.ref

  return (
    <Lab title={t.title} hint={t.hint} onReset={() => { setInput(1.5); setR(1000); setKind("diode") }}>
      <LabStage className="px-2">
        <Schematic width={296} height={222} label={path}>
          {/* Both cathode bars face up. The output draws no current. */}
          <Wire points={[[26, 110], [60, 110]]} current={current} scale={0.003} color={active} />
          <Resistor x={90} y={110} label={formatSI(r, "Ω")} color={active} />
          <Wire points={[[120, 110], [166, 110]]} current={current} scale={0.003} color={active} />
          <Wire points={[[166, 110], [262, 110]]} />
          <Port x={26} y={110} label="IN" side="top" />
          <Label x={26} y={134} color={trace.voltage}>{volts(input)}</Label>
          <Port x={262} y={110} label="OUT" side="top" />
          <Label x={262} y={134} color={trace.voltage}>{volts(output)}</Label>
          {active && <Arrow from={[high ? 62 : 118, 132]} to={[high ? 118 : 62, 132]} color={active} />}

          <Rail x={166} y={32} label={`VCC ${volts(VCC)}`} color={high ? upper : undefined} />
          <Wire points={[[166, 38], [166, 32]]} color={upper} />
          <Wire points={[[166, 110], [166, 98]]} color={upper} />
          <Wire points={[[166, 122], [166, 110]]} color={lower} />
          <Wire points={[[166, 190], [166, 182]]} color={lower} />
          <Ground x={166} y={190} color={low ? lower : undefined} />
          <Label x={186} y={206} anchor="start">GND</Label>
          {[
            { y: 68, name: t.upper, on: high, color: upper },
            { y: 152, name: t.lower, on: low, color: lower },
          ].map(({ y, name, on, color }) => (
            <g key={y}>
              <Diode x={166} y={y} rot={270} variant={kind} color={color} />
              <Label x={147} y={y - 11} muted>K</Label>
              <Label x={147} y={y + 20} muted>A</Label>
              {on && <Arrow from={[188, y + 17]} to={[188, y - 17]} color={color} />}
              <Label x={202} y={y + 4} anchor="start" muted={!on} color={on ? color : undefined}>
                {name} {on ? t.on : t.off}
              </Label>
            </g>
          ))}
          <Junction x={166} y={110} color={active} />
        </Schematic>
      </LabStage>
      <LabControls columns={3} className="@xl:grid-cols-3 @xl:gap-x-4">
        <SliderField label={t.input} value={input} onChange={setInput} min={-2} max={6} step={0.1} format={volts} color={trace.voltage} />
        <SliderField label={t.resistance} value={r} onChange={setR} min={500} max={5000} step={500} unit="Ω" />
        <ControlField label={t.kind}>
          <Segmented
            aria-label={t.kind}
            value={kind}
            onValueChange={setKind}
            options={[{ value: "diode", label: t.silicon }, { value: "schottky", label: t.schottky }]}
          />
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={t.output} value={volts(output)} color={trace.voltage} />
        <Readout label={t.current} value={formatSI(current, "A")} color={trace.current} />
        <Readout label={t.limits} value={`${volts(min)} … ${volts(max)}`} />
      </LabReadouts>
      <LabNote tone={active ? "warn" : "neutral"}>{path}</LabNote>
    </Lab>
  )
}
