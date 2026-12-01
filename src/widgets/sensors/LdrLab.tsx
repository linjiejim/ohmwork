import * as React from "react"
import { useCopy } from "@/i18n/react"
import { catVar } from "jim-learn/kit/lib"
import { Arrow, Ground, Junction, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Led, OpAmp, Plot, Port, Rail, Readout, Resistor, Schematic, SliderField, Wire, fixed, formatSI, sig, trace } from "@/lab"

const VCC = 3.3
/** Fixed resistor on top of the divider. */
const R_TOP = 10_000
/**
 * Photoresistor as a power law, R = R10 · (E / 10 lx)^−γ: 15 kΩ at 10 lx, γ = 0.6.
 * Roughly a GL5528-class part; real ones vary a lot from piece to piece.
 */
const R_AT_10LX = 15_000
const GAMMA = 0.6
const ldr = (lux: number) => R_AT_10LX * (lux / 10) ** -GAMMA
const divider = (lux: number) => (VCC * ldr(lux)) / (ldr(lux) + R_TOP)

const LUX_MIN = 0.1
const LUX_MAX = 100_000
const LIGHT = catVar("amber")

type Scene = "moon" | "dusk" | "indoor" | "overcast" | "sun"

function scene(lux: number): Scene {
  if (lux < 1) return "moon"
  if (lux < 50) return "dusk"
  if (lux < 1000) return "indoor"
  if (lux < 20_000) return "overcast"
  return "sun"
}

const COPY = {
  zh: {
    scenes: {
      moon: "月光下",
      dusk: "黄昏或路灯下",
      indoor: "室内灯光",
      overcast: "阴天室外",
      sun: "晴天阳光下",
    } as Record<Scene, string>,
    twitchy: (mv: string) => `分压输出离阈值只差 ${mv} mV：一点噪声、一片云影就会让灯忽亮忽灭。实际电路要给比较器加一点迟滞。`,
    on: (scene: string, lux: string, r: string, v: string) => `${scene}（${lux} lx）：光敏电阻升到 ${r}，分压输出 ${v} V 高过阈值，比较器输出高电平，灯亮了。`,
    off: (scene: string, lux: string, r: string, v: string, luxSwitch: string) => `${scene}（${lux} lx）：光敏电阻只有 ${r}，分压输出 ${v} V 低于阈值，灯不亮。照度降到约 ${luxSwitch} lx 以下才会开灯。`,
    title: "天黑自动开灯",
    hint: "把光照往暗处拖，看分压输出越过阈值、灯亮起来。光敏电阻的阻值按幂律近似计算（10 lx 时 15 kΩ，γ = 0.6），真实器件个体差异很大。",
    circuit: "光敏电阻分压接到比较器的同相端，比较器输出点亮一只 LED",
    ldr: "光敏电阻",
    comparator: "比较器",
    threshold: (v: string) => `阈值 ${v} V`,
    lamp: "灯",
    xLabel: "光照 (lx)",
    yLabel: "分压输出 (V)",
    series: "分压输出：越暗越高",
    thresholdLine: "阈值",
    switchPoint: "开灯点",
    light: "光照",
    vth: "比较器阈值",
    ldrReadout: "光敏电阻",
    out: "分压输出",
    switchLux: "开灯的照度",
    about: (lux: string) => `约 ${lux} lx`,
    below: "低于它就开灯",
    lit: "亮",
    unlit: "灭",
    high: "比较器输出高",
    low: "比较器输出低",
  },
  en: {
    scenes: {
      moon: "Moonlight",
      dusk: "Dusk or streetlight",
      indoor: "Indoor lighting",
      overcast: "Overcast outdoors",
      sun: "Direct sunlight",
    } as Record<Scene, string>,
    twitchy: (mv: string) => `The divider output is only ${mv} mV from the threshold: a little noise or a passing cloud will make the lamp flicker on and off. A real circuit gives the comparator a little hysteresis.`,
    on: (scene: string, lux: string, r: string, v: string) => `${scene} (${lux} lx): the photoresistor has risen to ${r}, the divider output of ${v} V is above the threshold, the comparator output goes high, and the lamp is on.`,
    off: (scene: string, lux: string, r: string, v: string, luxSwitch: string) => `${scene} (${lux} lx): the photoresistor is only ${r}, the divider output of ${v} V is below the threshold, and the lamp stays off. It comes on only when the light falls below about ${luxSwitch} lx.`,
    title: "Lights on at dusk",
    hint: "Drag the light level toward dark and watch the divider output cross the threshold and the lamp come on. The photoresistor follows an approximate power law (15 kΩ at 10 lx, γ = 0.6); real parts vary a lot from one to the next.",
    circuit: "A photoresistor divider feeds the comparator's non-inverting input; the comparator's output lights an LED",
    ldr: "LDR",
    comparator: "Comparator",
    threshold: (v: string) => `Threshold ${v} V`,
    lamp: "Lamp",
    xLabel: "Illuminance (lx)",
    yLabel: "Divider output (V)",
    series: "Divider output: higher when darker",
    thresholdLine: "Threshold",
    switchPoint: "Switch-on point",
    light: "Light level",
    vth: "Comparator threshold",
    ldrReadout: "Photoresistor",
    out: "Divider output",
    switchLux: "Switch-on light level",
    about: (lux: string) => `about ${lux} lx`,
    below: "The lamp comes on below this",
    lit: "On",
    unlit: "Off",
    high: "Comparator output high",
    low: "Comparator output low",
  },
}

/**
 * Photoresistor + divider + comparator: a dusk switch. Light sets the divider
 * voltage; when it climbs above the threshold the comparator turns the lamp on.
 */
export function LdrLab() {
  const t = useCopy(COPY)
  const [lux, setLux] = React.useState(200)
  const [vth, setVth] = React.useState(1.65)

  const r = ldr(lux)
  const v = divider(lux)
  const iDivider = VCC / (r + R_TOP)
  const lampOn = v > vth
  // the illuminance at which the divider output equals the threshold
  const rSwitch = (R_TOP * vth) / (VCC - vth)
  const luxSwitch = 10 * (rSwitch / R_AT_10LX) ** (-1 / GAMMA)
  const margin = Math.abs(v - vth)
  const twitchy = margin < 0.05

  const tone = twitchy ? "warn" : lampOn ? "good" : "neutral"
  const note = twitchy
    ? t.twitchy(fixed(margin * 1000, 0))
    : lampOn
      ? t.on(t.scenes[scene(lux)], sig(lux), formatSI(r, "Ω"), fixed(v, 2))
      : t.off(t.scenes[scene(lux)], sig(lux), formatSI(r, "Ω"), fixed(v, 2), sig(luxSwitch, 2))

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setLux(200)
        setVth(1.65)
      }}
    >
      <LabStage>
        <div className="grid gap-4">
          {/*
            Layout (340 × 216).
            Divider on x = 80: rail (80, 40) · R centre (80, 70), terminals (80, 40) / (80, 100)
              · node (80, 110) · LDR centre (80, 150), terminals (80, 120) / (80, 180) · ground (80, 180).
            Comparator centre (200, 124): + input (160, 110), − input (160, 138), output (244, 124).
            Threshold: (160, 138) → (140, 138) → port (140, 166), label below it.
            Output: (244, 124) → 330 Ω centre (280, 124), terminals (250, 124) / (310, 124)
              → LED centre (310, 160), terminals (310, 130) / (310, 190) → ground (310, 190).
          */}
          <Schematic width={340} height={216} label={t.circuit}>
            <Rail x={80} y={40} label="3.3 V" />
            <Resistor x={80} y={70} rot={90} label="R" value="10 kΩ" labelSide="left" />
            <Wire points={[[80, 100], [80, 120]]} current={iDivider} scale={0.0004} />
            <Wire points={[[80, 110], [160, 110]]} />
            <Junction x={80} y={110} />
            <Label x={120} y={102} color={trace.voltage}>
              {fixed(v, 2)} V
            </Label>
            <Resistor x={80} y={150} rot={90} label={t.ldr} value={formatSI(r, "Ω")} labelSide="left" color={LIGHT} />
            <Arrow from={[112, 132]} to={[98, 146]} color={LIGHT} />
            <Arrow from={[112, 148]} to={[98, 162]} color={LIGHT} />
            <Ground x={80} y={180} />

            <OpAmp x={200} y={124} plusOnTop label={t.comparator} />
            <Wire points={[[160, 138], [140, 138], [140, 166]]} />
            <Port x={140} y={166} side="bottom" label={t.threshold(fixed(vth, 2))} color={trace.good} />

            <Wire points={[[244, 124], [250, 124]]} current={lampOn ? 0.004 : 0} scale={0.005} />
            <Resistor x={280} y={124} value="330 Ω" />
            <Wire points={[[310, 124], [310, 130]]} current={lampOn ? 0.004 : 0} scale={0.005} />
            <Led x={310} y={160} rot={90} color="amber" brightness={lampOn ? 1 : 0} label={t.lamp} labelSide="left" />
            <Ground x={310} y={190} />
          </Schematic>
          <Plot
            height={200}
            x={{ min: LUX_MIN, max: LUX_MAX, log: true, label: t.xLabel }}
            y={{ min: 0, max: VCC, ticks: [0, 1, 2, 3], label: t.yLabel }}
            series={[{ fn: divider, label: t.series, color: trace.voltage }]}
            lines={[
              { y: vth, label: t.thresholdLine, color: trace.good },
              { x: luxSwitch, label: t.switchPoint },
            ]}
            markers={[{ x: lux, y: v, label: `${fixed(v, 2)} V`, color: trace.voltage }]}
          />
        </div>
      </LabStage>
      <LabControls>
        <SliderField label={t.light} value={lux} onChange={setLux} min={LUX_MIN} max={LUX_MAX} log format={(e) => `${sig(e)} lx`} color={LIGHT} />
        <SliderField label={t.vth} value={vth} onChange={setVth} min={0.3} max={3} step={0.05} format={(x) => `${fixed(x, 2)} V`} color={trace.good} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.ldrReadout} value={formatSI(r, "Ω")} color={LIGHT} />
        <Readout label={t.out} value={`${fixed(v, 2)} V`} color={trace.voltage} />
        <Readout label={t.switchLux} value={t.about(sig(luxSwitch, 2))} sub={t.below} />
        <Readout label={t.lamp} value={lampOn ? t.lit : t.unlit} sub={lampOn ? t.high : t.low} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
