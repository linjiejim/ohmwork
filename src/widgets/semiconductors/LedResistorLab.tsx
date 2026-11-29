import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Battery, ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Led, Plot, Readout, Resistor, Schematic, Segmented, SliderField, Wire, fixed, formatSI, percent, solveDiodeLoop, trace } from "@/lab"

type Hue = "red" | "green" | "blue" | "white"

/*
 * Each LED is a Shockley junction plus a little series resistance, pinned so
 * that it drops `vf` at 10 mA. Red then reads 1.76 V at 1 mA and 2.08 V at
 * 20 mA; blue / white 2.75 V and 3.15 V — the spread real parts show.
 */
const LEDS: Record<Hue, { vf: number; nVt: number; rs: number }> = {
  red: { vf: 2.0, nVt: 0.05, rs: 5 },
  green: { vf: 2.2, nVt: 0.05, rs: 6 },
  blue: { vf: 3.0, nVt: 0.07, rs: 10 },
  white: { vf: 3.0, nVt: 0.07, rs: 10 },
}

const HUES_ZH: Record<Hue, string> = { red: "红", green: "绿", blue: "蓝", white: "白" }

const COPY = {
  zh: {
    /** The colour on the switch. */
    hues: HUES_ZH,
    /** The colour in a sentence. */
    hueWords: HUES_ZH,
    burnNow: (i: string, ratio: string) => `电流 ${i}，是 20 mA 上限的 ${ratio} 倍，LED 会立刻烧毁。把电阻换大。`,
    burnSoon: (i: string) => `电流 ${i}，远超 20 mA 的上限。LED 会过热、很快变暗，用不了多久就烧毁。把电阻换大。`,
    overRated: (i: string) => `电流 ${i}，超过了 20 mA 的额定值。一时烧不掉，但 LED 发热变多、寿命缩短。把电阻换大一档。`,
    tooLow: (vs: string, vf: string) => `电源只有 ${vs} V，比这颗 LED 的导通电压（约 ${vf} V）还低，电流几乎为 0，点不亮。换多小的电阻都没用。`,
    dim: (i: string) => `电流只有 ${i}，LED 很暗，亮一点的环境里几乎看不出来。把电阻换小。`,
    indicator: (i: string) => `电流 ${i}：不算亮，但做指示灯够用，还省电。`,
    good: (i: string, v: string, vr: string) => `电流 ${i}，落在 5–20 mA 之间，亮度合适。LED 自己占 ${v} V，电阻分担剩下的 ${vr} V。`,
    tight: "电源电压和 LED 的导通电压太接近，Vf 稍有偏差电流就差一大截，这种搭配亮度很难做一致。",
    hotQuarter: (p: string) => `电阻要耗 ${p}，普通的 1/4 W 电阻也会烧。`,
    hot0603: (p: string) => `电阻要耗 ${p}，0603 贴片电阻（0.1 W）扛不住，要换大一号的封装。`,
    title: "LED 限流电阻实验台",
    hint: "换电源电压和 LED 颜色，再调电阻：电流要落在 20 mA 以下。试试把电阻拖到最小。",
    circuit: "电源、限流电阻和一颗 LED 串成的回路",
    supply: "电源",
    plotAria: "LED 电流随限流电阻变化的曲线",
    xLabel: "限流电阻 (Ω)",
    yLabel: "LED 电流 (mA)",
    series: (vs: string, hue: string) => `${vs} V 电源下${hue}色 LED 的电流`,
    limit: "上限 20 mA",
    suggest: (r: string) => `推荐 ${r}`,
    supplyVoltage: "电源电压",
    resistor: "限流电阻 R",
    color: "LED 颜色",
    current: "LED 电流",
    voltage: "LED 两端电压",
    brightness: "亮度",
    brightnessSub: "以 20 mA 为 100%",
    power: "电阻功耗",
    suggested: "推荐阻值",
    suggestedSub: "按 10 mA 算，往大取标准值",
    noLight: "电源电压不够点亮",
  },
  en: {
    hues: { red: "Red", green: "Green", blue: "Blue", white: "White" },
    hueWords: { red: "red", green: "green", blue: "blue", white: "white" },
    burnNow: (i: string, ratio: string) => `The current is ${i}, ${ratio} times the 20 mA limit, and the LED burns out at once. Use a larger resistor.`,
    burnSoon: (i: string) => `The current is ${i}, far over the 20 mA limit. The LED overheats, dims quickly and soon burns out. Use a larger resistor.`,
    overRated: (i: string) => `The current is ${i}, over the 20 mA rating. It won't burn out right away, but the LED runs hotter and its life gets shorter. Go one resistor size up.`,
    tooLow: (vs: string, vf: string) => `The supply is only ${vs} V, below this LED's turn-on voltage (about ${vf} V), so the current is almost 0 and it won't light. No resistor, however small, will help.`,
    dim: (i: string) => `The current is only ${i}, so the LED is very dim and hard to see in a bright room. Use a smaller resistor.`,
    indicator: (i: string) => `The current is ${i}: not very bright, but enough for an indicator, and it saves power.`,
    good: (i: string, v: string, vr: string) => `The current is ${i}, within 5–20 mA, so the brightness is right. The LED itself takes ${v} V and the resistor takes the remaining ${vr} V.`,
    tight: " The supply voltage is too close to the LED's turn-on voltage: a slight spread in Vf shifts the current a lot, so with this pairing it's hard to get consistent brightness.",
    hotQuarter: (p: string) => ` The resistor dissipates ${p}, enough to burn out even an ordinary 1/4 W resistor.`,
    hot0603: (p: string) => ` The resistor dissipates ${p}, more than an 0603 chip resistor (0.1 W) can take, so use a bigger package.`,
    title: "LED resistor bench",
    hint: "Change the supply voltage and the LED color, then adjust the resistor: keep the current under 20 mA. Try dragging the resistor all the way down.",
    circuit: "A loop of a supply, a current-limiting resistor and an LED",
    supply: "Supply",
    plotAria: "Curve of the LED current against the current-limiting resistor",
    xLabel: "Current-limiting resistor (Ω)",
    yLabel: "LED current (mA)",
    series: (vs: string, hue: string) => `Current of a ${hue} LED on a ${vs} V supply`,
    limit: "Limit 20 mA",
    suggest: (r: string) => `Suggested ${r}`,
    supplyVoltage: "Supply voltage",
    resistor: "Current-limiting resistor R",
    color: "LED color",
    current: "LED current",
    voltage: "Voltage across LED",
    brightness: "Brightness",
    brightnessSub: "20 mA = 100%",
    power: "Resistor power",
    suggested: "Suggested value",
    suggestedSub: "For 10 mA, rounded up to a standard value",
    noLight: "Supply too low to light it",
  },
}

/** Vf in the table above is quoted at this current; it is also the current the suggested resistor aims for. */
const I_NOM = 0.01
/** Rated continuous current of an ordinary indicator LED. */
const I_MAX = 0.02

function ledLoop(vs: number, r: number, led: { vf: number; nVt: number; rs: number }) {
  const is = I_NOM / (Math.exp((led.vf - I_NOM * led.rs) / led.nVt) - 1)
  const { vd, id } = solveDiodeLoop(vs, r + led.rs, is, led.nVt)
  return { i: id, v: vd + id * led.rs }
}

const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2]

/** The smallest E12 value that is not below `v` (v > 0): rounding a current-limiting resistor up is the safe direction. */
function ceilE12(v: number): number {
  const decade = 10 ** Math.floor(Math.log10(v))
  for (const d of [decade, decade * 10]) {
    for (const b of E12) {
      const c = Number((b * d).toPrecision(3))
      if (c >= v * 0.999) return c
    }
  }
  return v
}

/** Supply + resistor + LED: pick the colour, set the resistor, see the current, the glow and what the resistor burns. */
export function LedResistorLab() {
  const t = useCopy(COPY)
  const [vs, setVs] = React.useState(5)
  const [r, setR] = React.useState(330)
  const [hue, setHue] = React.useState<Hue>("red")
  const led = LEDS[hue]

  const { i, v } = ledLoop(vs, r, led)
  const pr = i * i * r
  const headroom = vs - led.vf
  const suggested = headroom > 0 ? ceilE12(headroom / I_NOM) : null
  const over = i > I_MAX

  let tone: "neutral" | "good" | "warn" | "bad" = "neutral"
  let note: string
  if (over) {
    tone = "bad"
    note =
      i > 0.1
        ? t.burnNow(formatSI(i, "A"), fixed(i / I_MAX, 0))
        : i > 0.03
          ? t.burnSoon(formatSI(i, "A"))
          : t.overRated(formatSI(i, "A"))
  } else if (i < 1e-4 && headroom <= 0) {
    tone = "warn"
    note = t.tooLow(fixed(vs, 1), fixed(led.vf, 1))
  } else if (i < 1e-3) {
    tone = "warn"
    note = t.dim(formatSI(i, "A"))
  } else if (i < 5e-3) {
    note = t.indicator(formatSI(i, "A"))
  } else {
    tone = "good"
    note = t.good(formatSI(i, "A"), fixed(v, 2), fixed(vs - v, 2))
  }
  if (!over && i >= 1e-4 && headroom < 0.8) {
    if (tone === "good") tone = "neutral"
    note += t.tight
  }
  if (pr > 0.25) note += t.hotQuarter(formatSI(pr, "W"))
  else if (pr > 0.1 && !over) note += t.hot0603(formatSI(pr, "W"))

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setVs(5)
        setR(330)
        setHue("red")
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          {/*
           * Battery (40,100) vertical: + (40,70), − (40,130).
           * Resistor (125,40): terminals (95,40) / (155,40).
           * LED (210,100) vertical: anode (210,70), cathode (210,130); its glow reaches 26 px out.
           */}
          <Schematic width={260} height={190} label={t.circuit}>
            <Wire points={[[40, 70], [40, 40], [95, 40]]} current={i} scale={0.02} />
            <Wire points={[[155, 40], [210, 40], [210, 70]]} current={i} scale={0.02} />
            <Wire points={[[210, 130], [210, 160], [40, 160], [40, 130]]} current={i} scale={0.02} />
            <Battery x={40} y={100} rot={90} label={t.supply} value={`${fixed(vs, 1)} V`} />
            <Resistor x={125} y={40} label={`R = ${formatSI(r, "Ω")}`} />
            <Led x={210} y={100} rot={90} color={hue} brightness={i / I_MAX} label="LED" value={`${fixed(v, 2)} V`} labelSide="left" />
            <Label x={125} y={180} color={over ? trace.power : trace.current}>
              I = {formatSI(i, "A")}
            </Label>
          </Schematic>
          <Plot
            height={220}
            ariaLabel={t.plotAria}
            x={{ min: 10, max: 10000, log: true, label: t.xLabel }}
            y={{ min: 0, max: 40, label: t.yLabel }}
            series={[{ fn: (rx) => ledLoop(vs, rx, led).i * 1000, label: t.series(fixed(vs, 1), t.hueWords[hue]), color: trace.current }]}
            // off-scale currents stay pinned to the top edge; the label still says the real value
            markers={[{ x: r, y: Math.min(i * 1000, 40), label: formatSI(i, "A"), color: over ? trace.power : trace.current }]}
            lines={[{ y: I_MAX * 1000, label: t.limit, color: trace.power }, ...(suggested != null ? [{ x: suggested, label: t.suggest(formatSI(suggested, "Ω")), color: trace.good }] : [])]}
          />
        </div>
      </LabStage>
      <LabControls columns={3}>
        <SliderField label={t.supplyVoltage} value={vs} onChange={setVs} min={1.5} max={12} step={0.1} format={(x) => `${fixed(x, 1)} V`} color={trace.voltage} />
        <SliderField label={t.resistor} value={r} onChange={setR} min={10} max={10000} log snap="E12" unit="Ω" />
        <ControlField label={t.color}>
          <Segmented
            aria-label={t.color}
            value={hue}
            onValueChange={setHue}
            options={[
              { value: "red", label: t.hues.red },
              { value: "green", label: t.hues.green },
              { value: "blue", label: t.hues.blue },
              { value: "white", label: t.hues.white },
            ]}
          />
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={t.current} value={formatSI(i, "A")} color={over ? trace.power : trace.current} />
        <Readout label={t.voltage} value={`${fixed(v, 2)} V`} color={trace.voltage} />
        <Readout label={t.brightness} value={percent(Math.min(1, i / I_MAX))} sub={t.brightnessSub} />
        <Readout label={t.power} value={formatSI(pr, "W")} color={trace.power} />
        <Readout label={t.suggested} value={suggested != null ? formatSI(suggested, "Ω") : "—"} sub={suggested != null ? t.suggestedSub : t.noLight} color={trace.good} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
