import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Battery, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Plot, Readout, Resistor, Schematic, SliderField, Tex, Wire, formatSI, tex, trace } from "@/lab"

const COPY = {
  zh: {
    title: "欧姆定律实验台",
    hint: "拖动滑块：电压升高或电阻减小，电流都会变大。蓝点的快慢代表电流大小。",
    circuit: "一节电池接一只电阻组成的回路",
    battery: "电池",
    resistor: "电阻",
    xLabel: "电压 (V)",
    yLabel: "电流 (mA)",
    series: (r: string) => `这只 ${r} 电阻的伏安特性`,
    voltage: "电压 V",
    resistance: "电阻 R",
    current: "电流",
  },
  en: {
    title: "Ohm's law bench",
    hint: "Drag the sliders: raise the voltage or lower the resistance, and the current goes up. The faster the blue dots move, the larger the current.",
    circuit: "A loop of one battery and one resistor",
    battery: "Battery",
    resistor: "Resistor",
    xLabel: "Voltage (V)",
    yLabel: "Current (mA)",
    series: (r: string) => `I–V curve of this ${r} resistor`,
    voltage: "Voltage V",
    resistance: "Resistance R",
    current: "Current",
  },
}

/** Battery + resistor loop beside its I–V line: change V or R, watch the current and the operating point move. */
export function OhmsLawLab({ compact }: { /** Shorter version for the home page. */ compact?: boolean }) {
  const t = useCopy(COPY)
  const [v, setV] = React.useState(6)
  const [r, setR] = React.useState(330)
  const i = v / r
  return (
    <Lab
      title={t.title}
      hint={compact ? undefined : t.hint}
      onReset={() => {
        setV(6)
        setR(330)
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          <Schematic width={250} height={180} label={t.circuit}>
            <Label x={125} y={19} color={trace.current}>
              I = {formatSI(i, "A")}
            </Label>
            <Wire points={[[40, 60], [40, 30], [210, 30], [210, 60]]} current={i} scale={0.05} />
            <Wire points={[[210, 120], [210, 150], [40, 150], [40, 120]]} current={i} scale={0.05} />
            <Battery x={40} y={90} rot={90} label={t.battery} value={formatSI(v, "V")} />
            <Resistor x={210} y={90} rot={90} label={t.resistor} value={formatSI(r, "Ω")} labelSide="left" />
          </Schematic>
          <Plot
            height={compact ? 170 : 200}
            x={{ min: 0, max: 12, label: t.xLabel }}
            y={{ min: 0, max: 120, label: t.yLabel }}
            series={[{ fn: (x) => (x / r) * 1000, label: t.series(formatSI(r, "Ω")), color: trace.current }]}
            markers={[{ x: v, y: i * 1000, label: formatSI(i, "A"), color: trace.current }]}
          />
        </div>
      </LabStage>
      <LabControls>
        <SliderField label={t.voltage} value={v} onChange={setV} min={0} max={12} step={0.1} unit="V" color={trace.voltage} />
        <SliderField label={t.resistance} value={r} onChange={setR} min={100} max={10000} log snap="E12" unit="Ω" />
      </LabControls>
      {compact ? (
        <LabNote>
          <Tex>{`I = \\frac{V}{R} = \\frac{${tex.si(v, "V")}}{${tex.si(r, "Ω")}} = ${tex.si(i, "A")}`}</Tex>
        </LabNote>
      ) : (
        <LabReadouts>
          <Readout label={t.voltage} value={formatSI(v, "V")} color={trace.voltage} />
          <Readout label={t.resistance} value={formatSI(r, "Ω")} />
          <Readout label={<>{t.current} <Tex>{"I = V/R"}</Tex></>} value={formatSI(i, "A")} color={trace.current} />
        </LabReadouts>
      )}
    </Lab>
  )
}
