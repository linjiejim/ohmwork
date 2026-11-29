import * as React from "react"
import { useCopy } from "@/i18n/react"
import { ControlField, Ground, Junction, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, OpAmp, Plot, Port, Readout, Resistor, Schematic, Segmented, SliderField, TAU, Tex, Wire, clamp, dbV, fixed, formatSI, sig, tex, trace } from "@/lab"

const RAIL = 5 // ±5 V supply, output swings rail to rail
const WINDOW = 2 // ms: two periods of a 1 kHz sine
const SAMPLES = 400

type Mode = "inv" | "non" | "fol"

const COPY = {
  zh: {
    clipping: (ideal: string) => `输出本该摆到 ±${ideal}，可电源只有 ±5 V：超出的部分被削平了（削顶失真）。减小输入幅度，或者把增益调低。`,
    attenuate: (formula: React.ReactNode) => (
      <>
        增益 {formula}：Rf 比 Rin 小，输出比输入还小。反相放大器也能当衰减器用。
      </>
    ),
    inverting: (formula: React.ReactNode, times: string) => (
      <>
        增益 {formula}：输出是输入的 {times} 倍，而且上下颠倒。
      </>
    ),
    nonInverting: (formula: React.ReactNode) => (
      <>
        增益 {formula}：输出和输入同相，增益最小也是 1。
      </>
    ),
    follower: "输出原样跟着输入走：增益是 1，不放大电压，只负责替信号源出电流。Rf 和 Rin 在这个电路里用不上。",
    title: "运放放大电路实验台",
    hint: "切换电路，调 Rf 和 Rin 改变增益；再把输入幅度加大，直到输出撞上电源轨。",
    circuitInv: "反相放大电路",
    circuitNon: "同相放大电路",
    circuitFol: "电压跟随器",
    virtualGround: "虚地",
    time: "时间 (ms)",
    voltage: "电压 (V)",
    vin: "输入 Vin",
    vout: "输出 Vout",
    wanted: "本该有的输出",
    rails: "电源轨 ±5 V",
    circuit: "电路",
    circuitAria: "电路类型",
    inv: "反相",
    non: "同相",
    fol: "跟随",
    amp: "输入幅度（峰值）",
    rf: "反馈电阻 Rf",
    rin: "输入电阻 Rin",
    gain: "电压增益",
    times: (g: string) => `${g} 倍`,
    db: (db: string, inverted: boolean) => `${db} dB${inverted ? "，反相" : ""}`,
    peak: "输出峰值",
    shouldBe: (v: string) => `本该 ${v}`,
    zin: "输入阻抗",
    veryHigh: "极高",
    drivesRin: "信号源要推动 Rin",
    intoPlus: "信号直接进同相端",
  },
  en: {
    clipping: (ideal: string) => `The output should swing to ±${ideal}, but the supply is only ±5 V: the part beyond it is flattened (clipping distortion). Lower the input amplitude or turn the gain down.`,
    attenuate: (formula: React.ReactNode) => (
      <>
        Gain {formula}: Rf is smaller than Rin, so the output is even smaller than the input. An inverting amplifier works as an attenuator too.
      </>
    ),
    inverting: (formula: React.ReactNode, times: string) => (
      <>
        Gain {formula}: the output is {times} times the input, and upside down.
      </>
    ),
    nonInverting: (formula: React.ReactNode) => (
      <>
        Gain {formula}: the output is in phase with the input, and the gain is never less than 1.
      </>
    ),
    follower: "The output follows the input exactly: the gain is 1, so it doesn't amplify voltage; it only supplies current on the source's behalf. Rf and Rin play no part in this circuit.",
    title: "Op-amp amplifier bench",
    hint: "Switch circuits and adjust Rf and Rin to change the gain. Then turn up the input amplitude until the output runs into the supply rails.",
    circuitInv: "Inverting amplifier",
    circuitNon: "Non-inverting amplifier",
    circuitFol: "Voltage follower",
    virtualGround: "Virtual ground",
    time: "Time (ms)",
    voltage: "Voltage (V)",
    vin: "Input Vin",
    vout: "Output Vout",
    wanted: "Output it should have",
    rails: "Supply rails ±5 V",
    circuit: "Circuit",
    circuitAria: "Circuit type",
    inv: "Inverting",
    non: "Non-inverting",
    fol: "Follower",
    amp: "Input amplitude (peak)",
    rf: "Feedback resistor Rf",
    rin: "Input resistor Rin",
    gain: "Voltage gain",
    times: (g: string) => `${g}×`,
    db: (db: string, inverted: boolean) => `${db} dB${inverted ? ", inverted" : ""}`,
    peak: "Output peak",
    shouldBe: (v: string) => `should be ${v}`,
    zin: "Input impedance",
    veryHigh: "Very high",
    drivesRin: "the source has to drive Rin",
    intoPlus: "the signal goes straight into +",
  },
}

/** Inverting / non-inverting / follower: gain set by two resistors, output clipped at the supply rails. */
export function OpampGainLab() {
  const t = useCopy(COPY)
  const [mode, setMode] = React.useState<Mode>("inv")
  const [rf, setRf] = React.useState(47e3)
  const [rin, setRin] = React.useState(10e3)
  const [amp, setAmp] = React.useState(0.5)

  const gain = mode === "inv" ? -rf / rin : mode === "non" ? 1 + rf / rin : 1
  const ideal = Math.abs(gain) * amp
  const clipping = ideal > RAIL + 1e-9
  const peak = Math.min(ideal, RAIL)

  const { input, wanted, output } = React.useMemo(() => {
    const input: [number, number][] = []
    const wanted: [number, number][] = []
    const output: [number, number][] = []
    for (let k = 0; k <= SAMPLES; k++) {
      const t = (WINDOW * k) / SAMPLES
      const vi = amp * Math.sin(TAU * t)
      input.push([t, vi])
      wanted.push([t, gain * vi])
      output.push([t, clamp(gain * vi, -RAIL, RAIL)])
    }
    return { input, wanted, output }
  }, [gain, amp])

  let tone: "neutral" | "bad" = "neutral"
  let note: React.ReactNode
  if (clipping) {
    tone = "bad"
    note = t.clipping(formatSI(ideal, "V"))
  } else if (mode === "inv") {
    note =
      rf < rin
        ? t.attenuate(<Tex>{String.raw`= -\frac{R_f}{R_{\mathrm{in}}} = ${tex.num(sig(gain))}`}</Tex>)
        : t.inverting(<Tex>{String.raw`= -\frac{R_f}{R_{\mathrm{in}}} = -\frac{${tex.si(rf, "Ω")}}{${tex.si(rin, "Ω")}} = ${tex.num(sig(gain))}`}</Tex>, sig(-gain))
  } else if (mode === "non") {
    note = t.nonInverting(<Tex>{String.raw`= 1 + \frac{R_f}{R_{\mathrm{in}}} = 1 + \frac{${tex.si(rf, "Ω")}}{${tex.si(rin, "Ω")}} = ${tex.num(sig(gain))}`}</Tex>)
  } else {
    note = t.follower
  }

  const rfText = formatSI(rf, "Ω")
  const rinText = formatSI(rin, "Ω")

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setMode("inv")
        setRf(47e3)
        setRin(10e3)
        setAmp(0.5)
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          {/*
           * Op-amp centre (180, 110), − on top: − (140, 96), + (140, 124), output (224, 110).
           * Feedback path leaves the output at (234, 110), runs along y = 50 and comes down to the − node (130, 96).
           * Rin (90, 96): ends (60, 96) and (120, 96). Rf (180, 50): ends (150, 50) and (210, 50).
           * The two modes swap what sits on Rin's left end (40, 96) and on the + input (≈ 100–110, 124).
           */}
          <Schematic width={300} height={170} label={mode === "inv" ? t.circuitInv : mode === "non" ? t.circuitNon : t.circuitFol}>
            <OpAmp x={180} y={110} />
            <Wire points={[[224, 110], [256, 110]]} />
            <Junction x={234} y={110} />
            <Port x={256} y={110} label="Vout" color={trace.voltage} />
            {mode === "fol" ? (
              <Wire points={[[140, 96], [130, 96], [130, 50], [234, 50], [234, 110]]} />
            ) : (
              <>
                <Wire points={[[120, 96], [140, 96]]} />
                <Wire points={[[130, 96], [130, 50], [150, 50]]} />
                <Wire points={[[210, 50], [234, 50], [234, 110]]} />
                <Junction x={130} y={96} />
                <Resistor x={180} y={50} label="Rf" value={rfText} />
                <Resistor x={90} y={96} label="Rin" value={rinText} />
              </>
            )}
            {mode === "inv" ? (
              <>
                <Wire points={[[40, 96], [60, 96]]} />
                <Port x={40} y={96} label="Vin" side="top" color={trace.second} />
                <Wire points={[[140, 124], [110, 124], [110, 134]]} />
                <Ground x={110} y={134} />
                <Label x={138} y={116} anchor="end" muted>
                  {t.virtualGround}
                </Label>
              </>
            ) : (
              <>
                <Wire points={[[100, 124], [140, 124]]} />
                <Port x={100} y={124} label="Vin" side="left" color={trace.second} />
              </>
            )}
            {mode === "non" && (
              <>
                <Wire points={[[60, 96], [40, 96], [40, 106]]} />
                <Ground x={40} y={106} />
              </>
            )}
          </Schematic>
          <Plot
            height={230}
            x={{ min: 0, max: WINDOW, label: t.time }}
            y={{ min: -7.5, max: 7.5, label: t.voltage, ticks: [-5, -2.5, 0, 2.5, 5] }}
            series={[
              { points: input, label: t.vin, color: trace.second, dashed: true },
              { points: output, label: t.vout, color: trace.voltage },
              ...(clipping ? [{ points: wanted, label: t.wanted, color: trace.voltage, dashed: true, width: 1.25 }] : []),
              {
                points: [
                  [0, RAIL],
                  [WINDOW, RAIL],
                ],
                label: t.rails,
                color: trace.ref,
                dashed: true,
                width: 1.25,
              },
              {
                points: [
                  [0, -RAIL],
                  [WINDOW, -RAIL],
                ],
                color: trace.ref,
                dashed: true,
                width: 1.25,
              },
            ]}
          />
        </div>
      </LabStage>
      <LabControls>
        <ControlField label={t.circuit}>
          <Segmented
            aria-label={t.circuitAria}
            value={mode}
            onValueChange={setMode}
            options={[
              { value: "inv", label: t.inv },
              { value: "non", label: t.non },
              { value: "fol", label: t.fol },
            ]}
          />
        </ControlField>
        <SliderField label={t.amp} value={amp} onChange={setAmp} min={0.1} max={3} step={0.1} unit="V" color={trace.second} />
        <SliderField label={t.rf} value={rf} onChange={setRf} min={1e3} max={1e6} log snap="E12" unit="Ω" disabled={mode === "fol"} />
        <SliderField label={t.rin} value={rin} onChange={setRin} min={1e3} max={100e3} log snap="E12" unit="Ω" disabled={mode === "fol"} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.gain} value={t.times(sig(gain))} sub={t.db(fixed(dbV(Math.abs(gain)), 1), gain < 0)} />
        <Readout label={t.peak} value={formatSI(peak, "V")} color={trace.voltage} sub={clipping ? t.shouldBe(formatSI(ideal, "V")) : undefined} />
        <Readout label={t.zin} value={mode === "inv" ? rinText : t.veryHigh} sub={mode === "inv" ? t.drivesRin : t.intoPlus} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
