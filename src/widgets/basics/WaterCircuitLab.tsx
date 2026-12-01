import * as React from "react"
import { useCopy } from "@/i18n/react"
import { catVar } from "jim-learn/kit/lib"
import { Battery, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Readout, Resistor, Schematic, SliderField, Switch, SwitchField, Wire, formatSI, lerp, trace } from "@/lab"

const WATER = catVar("teal")

const COPY = {
  zh: {
    title: "水路和电路",
    hint: "左边是水，右边是电。调电压和电阻，再把回路断开试试。",
    water: "水泵推着水流过一段细管的闭合水路",
    valve: (on: boolean) => `阀门${on ? "（开）" : "（关）"}`,
    pump: "水泵",
    pumpRole: "提供水压",
    pipe: "细管",
    pipeRole: "阻碍水流",
    waterCaption: "水路：水泵 → 细管 → 回到水泵",
    circuit: "电池、开关和电阻组成的闭合电路",
    switch: "开关",
    battery: "电池",
    batteryRole: "提供电压",
    resistor: "电阻",
    resistorRole: "阻碍电流",
    circuitCaption: "电路：电池 → 电阻 → 回到电池",
    voltageSlider: "电压（水压）",
    resistanceSlider: "电阻（管子越细越大）",
    closeLoop: "接通回路",
    voltage: "电压",
    resistance: "电阻",
    current: "电流",
    on: (v: string, r: string, i: string) => `${v} 的电压推着电荷流过 ${r} 的电阻，形成 ${i} 的电流。`,
    off: "回路断开了：电池的电压还在，但电荷无路可走，电流是 0。",
  },
  en: {
    title: "Water and circuit",
    hint: "Water on the left, electricity on the right. Change the voltage and resistance, then try opening the loop.",
    water: "A closed water loop where a pump pushes water through a narrow pipe",
    valve: (on: boolean) => `Valve ${on ? "(open)" : "(shut)"}`,
    pump: "Pump",
    pumpRole: "pressure",
    pipe: "Narrow pipe",
    pipeRole: "resistance",
    waterCaption: "Water: pump → narrow pipe → back to the pump",
    circuit: "A closed circuit of a battery, a switch and a resistor",
    switch: "Switch",
    battery: "Battery",
    batteryRole: "voltage",
    resistor: "Resistor",
    resistorRole: "resistance",
    circuitCaption: "Circuit: battery → resistor → back to the battery",
    voltageSlider: "Voltage (water pressure)",
    resistanceSlider: "Resistance (narrower pipe)",
    closeLoop: "Close the loop",
    voltage: "Voltage",
    resistance: "Resistance",
    current: "Current",
    on: (v: string, r: string, i: string) => `${v} pushes charge through ${r} of resistance, making a current of ${i}.`,
    off: "The loop is open: the battery still has its voltage, but the charge has nowhere to go, so the current is 0.",
  },
}

/** The water analogy next to the real thing: pump ↔ battery, narrow pipe ↔ resistor, valve ↔ switch. */
export function WaterCircuitLab() {
  const t = useCopy(COPY)
  const [v, setV] = React.useState(6)
  const [r, setR] = React.useState(300)
  const [on, setOn] = React.useState(true)
  const i = on ? v / r : 0
  // the narrow pipe gets thinner as resistance grows (log scale, like the slider)
  const bore = lerp(13, 2.5, Math.log(r / 100) / Math.log(20))
  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setV(6)
        setR(300)
        setOn(true)
      }}
    >
      <LabStage>
        <div className="flex flex-wrap justify-center gap-x-10 gap-y-4">
          <figure>
            <Schematic width={250} height={180} label={t.water}>
              <path d="M40 30H210V150H40Z" stroke="var(--input)" strokeWidth={16} />
              {/* the narrow section, with funnels at both ends */}
              <path d="M210 58V122" stroke="var(--sunken)" strokeWidth={18} strokeLinecap="butt" />
              <path d={`M202 58H218L${210 + bore / 2} 72V108L218 122H202L${210 - bore / 2} 108V72Z`} fill="var(--input)" stroke="none" />
              <Wire points={[[40, 150], [40, 30], [210, 30], [210, 150], [40, 150]]} current={i} scale={0.06} color="none" dotColor={WATER} />
              {/* valve */}
              <path d="M116 22L134 38V22L116 38Z" fill={on ? "var(--background)" : "currentColor"} />
              <Label x={125} y={14} muted>
                {t.valve(on)}
              </Label>
              {/* pump */}
              <circle cx={40} cy={90} r={17} fill="var(--background)" />
              <path d="M33 96L40 82L47 96Z" fill={WATER} stroke="none" />
              <Label x={64} y={86} anchor="start">
                {t.pump}
              </Label>
              <Label x={64} y={102} anchor="start" muted>
                {t.pumpRole}
              </Label>
              <Label x={194} y={86} anchor="end">
                {t.pipe}
              </Label>
              <Label x={194} y={102} anchor="end" muted>
                {t.pipeRole}
              </Label>
            </Schematic>
            <figcaption className="mt-1 text-center text-caption text-muted-foreground">{t.waterCaption}</figcaption>
          </figure>
          <figure>
            <Schematic width={250} height={180} label={t.circuit}>
              <Wire points={[[40, 60], [40, 30], [95, 30]]} current={i} scale={0.06} />
              <Wire points={[[155, 30], [210, 30], [210, 60]]} current={i} scale={0.06} />
              <Wire points={[[210, 120], [210, 150], [40, 150], [40, 120]]} current={i} scale={0.06} />
              <Switch x={125} y={30} closed={on} onClick={() => setOn((o) => !o)} label={t.switch} labelSide="bottom" />
              <Battery x={40} y={90} rot={90} label={t.battery} value={t.batteryRole} />
              <Resistor x={210} y={90} rot={90} label={t.resistor} value={t.resistorRole} labelSide="left" />
            </Schematic>
            <figcaption className="mt-1 text-center text-caption text-muted-foreground">{t.circuitCaption}</figcaption>
          </figure>
        </div>
      </LabStage>
      <LabControls columns={3}>
        <SliderField label={t.voltageSlider} value={v} onChange={setV} min={1} max={12} step={0.5} unit="V" color={trace.voltage} />
        <SliderField label={t.resistanceSlider} value={r} onChange={setR} min={100} max={2000} log unit="Ω" />
        <SwitchField label={t.closeLoop} checked={on} onChange={setOn} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.voltage} value={formatSI(v, "V")} color={trace.voltage} />
        <Readout label={t.resistance} value={formatSI(r, "Ω")} />
        <Readout label={t.current} value={formatSI(i, "A")} color={trace.current} />
      </LabReadouts>
      <LabNote tone={on ? "neutral" : "warn"}>{on ? t.on(formatSI(v, "V"), formatSI(r, "Ω"), formatSI(i, "A")) : t.off}</LabNote>
    </Lab>
  )
}
