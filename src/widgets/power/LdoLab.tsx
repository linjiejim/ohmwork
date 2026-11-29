import * as React from "react"
import { useCopy } from "@/i18n/react"
import {
  ControlField,
  Lab,
  LabControls,
  LabNote,
  LabReadouts,
  LabStage,
  Label,
  Plot,
  Readout,
  Resistor,
  Schematic,
  Segmented,
  SliderField,
  Source,
  Tex,
  Wire,
  fixed,
  formatSI,
  percent,
  tex,
  trace,
} from "@/lab"

type Target = "3.3" | "5"
type Regulator = "ams1117" | "modern"
type Package = "sot23" | "sot223" | "to220"

/** Dropout voltage: how far the input must stay above the output. */
const DROPOUT: Record<Regulator, number> = { ams1117: 1.1, modern: 0.2 }
/** Junction-to-ambient thermal resistance in °C/W, typical order of magnitude on a small board without a heatsink. */
const THETA_JA: Record<Package, number> = { sot23: 250, sot223: 90, to220: 60 }
const AMBIENT = 25
/** Rated maximum junction temperature, and roughly where thermal shutdown trips. */
const T_RATED = 125
const T_SHUTDOWN = 150
/** Most low-dropout CMOS regulators are only rated for about 6 V at the input. */
const MODERN_VIN_MAX = 6
const VIN_MAX = 15

const temp = (t: number) => `${Math.round(t)} °C`

const COPY = {
  zh: {
    overVoltage: (max: number, vin: string) => `大多数低压差的 CMOS LDO 输入耐压只有 ${max} V 左右，接 ${vin} 会直接击穿。输入电压高时要选耐压够的型号，或者先用 DC-DC 降一级。`,
    dropout: (vin: string, vinMin: string, vout: string) => `输入 ${vin} 低于「输出 + 压差」= ${vinMin}。调整管已经开到最大也不够，输出掉到 ${vout}，而且输入怎么变它就跟着怎么变，稳压失效。`,
    shutdown: (heat: string, tj: string, limit: number) => `发热 ${heat}，按热阻估算结温要到 ${tj}。真实芯片到 ${limit} °C 左右就会过热保护、切断输出，凉下来再接通，电路表现为反复重启。降低输入电压，或者换成 DC-DC。`,
    hot: (tj: string, rated: number) => `结温约 ${tj}，超过了 ${rated} °C 的允许工作上限，再热一点就会触发过热保护。换散热更好的封装、加大铜皮，或者减小压降。`,
    ok: (heat: string, tj: string, eff: string, lost: string) => `发热 ${heat}，结温约 ${tj}，可以长期工作。效率 ${eff}：输入的每 1 W 里有 ${lost} W 变成了热。`,
    title: "线性稳压器实验台",
    hint: "初始状态是 12 V 降到 3.3 V、负载 0.5 A。把输入电压往下拖，看发热和结温怎么变；再拖到比输出还低试试。",
    circuit: "输入电源经过一只自动调节的串联电阻（调整管）给负载供电",
    input: "输入",
    pass: "调整管",
    drop: (v: string) => `压降 ${v}`,
    heat: (p: string) => `发热 ${p}`,
    load: "负载",
    xLabel: "输入电压 (V)",
    yLabel: "输出电压 (V)",
    same: "输出 = 输入",
    out: "稳压器的输出",
    minIn: (v: string) => `最低输入 ${v}`,
    vin: "输入电压",
    i: "负载电流",
    vout: "输出电压",
    dropoutField: "稳压器的压差",
    ams1117: "AMS1117 约 1.1 V",
    modern: "新型 LDO 约 0.2 V",
    pkgField: "封装（热阻为典型量级）",
    pkg: "封装",
    heatLabel: "发热",
    rPass: (r: string) => `调整管等效 ${r}`,
    efficiency: "效率",
    tj: "结温估算",
  },
  en: {
    overVoltage: (max: number, vin: string) =>
      `Most low-dropout CMOS LDOs are only rated for about ${max} V at the input; ${vin} would break one down outright. With a high input voltage, choose a part rated for it, or step down with a DC-DC first.`,
    dropout: (vin: string, vinMin: string, vout: string) =>
      `The ${vin} input is below “output + dropout” = ${vinMin}. Even fully on, the pass transistor can't make up the difference: the output falls to ${vout} and follows every change in the input. It's no longer regulating.`,
    shutdown: (heat: string, tj: string, limit: number) =>
      `${heat} of heat, which by the thermal resistance puts the junction at ${tj}. A real chip hits its thermal protection at around ${limit} °C, cuts the output, and turns back on once it cools, so the circuit keeps restarting. Lower the input voltage or switch to a DC-DC.`,
    hot: (tj: string, rated: number) =>
      `The junction is at about ${tj}, past the ${rated} °C maximum operating temperature, and a little hotter would trip the thermal protection. Use a package that sheds heat better, add more copper, or reduce the voltage drop.`,
    ok: (heat: string, tj: string, eff: string, lost: string) => `${heat} of heat and a junction at about ${tj}: it can run like this indefinitely. Efficiency ${eff}: of every 1 W going in, ${lost} W turns into heat.`,
    title: "Linear regulator bench",
    hint: "It starts at 12 V down to 3.3 V with a 0.5 A load. Drag the input voltage down and watch the heat and junction temperature change; then try going below the output.",
    circuit: "The input supply feeds the load through a self-adjusting series resistor (the pass transistor)",
    input: "Input",
    pass: "Pass transistor",
    drop: (v: string) => `Drop ${v}`,
    heat: (p: string) => `Heat ${p}`,
    load: "Load",
    xLabel: "Input voltage (V)",
    yLabel: "Output voltage (V)",
    same: "Output = input",
    out: "Regulator output",
    minIn: (v: string) => `Minimum input ${v}`,
    vin: "Input voltage",
    i: "Load current",
    vout: "Output voltage",
    dropoutField: "Regulator dropout",
    ams1117: "AMS1117 ≈ 1.1 V",
    modern: "Modern LDO ≈ 0.2 V",
    pkgField: "Package (typical thermal resistance)",
    pkg: "Package",
    heatLabel: "Heat",
    rPass: (r: string) => `pass transistor acts as ${r}`,
    efficiency: "Efficiency",
    tj: "Estimated junction temperature",
  },
}

/** A linear regulator as a self-adjusting series resistor: output, heat, efficiency and junction temperature. */
export function LdoLab() {
  const t = useCopy(COPY)
  const [vin, setVin] = React.useState(12)
  const [target, setTarget] = React.useState<Target>("3.3")
  const [i, setI] = React.useState(0.5)
  const [regulator, setRegulator] = React.useState<Regulator>("ams1117")
  const [pkg, setPkg] = React.useState<Package>("sot223")

  const vset = Number(target)
  const dropout = DROPOUT[regulator]
  const vinMin = vset + dropout
  const regulating = vin >= vinMin
  // below "output + dropout" the pass element is fully on and the output just follows the input down
  const vout = regulating ? vset : Math.max(0, vin - dropout)
  const vdrop = vin - vout
  const heat = vdrop * i
  const efficiency = vout / vin
  const theta = THETA_JA[pkg]
  const tj = AMBIENT + heat * theta
  const rPass = vdrop / i

  let tone: "good" | "warn" | "bad" = "good"
  let note: string
  if (regulator === "modern" && vin > MODERN_VIN_MAX) {
    tone = "bad"
    note = t.overVoltage(MODERN_VIN_MAX, formatSI(vin, "V"))
  } else if (!regulating) {
    tone = "warn"
    note = t.dropout(formatSI(vin, "V"), formatSI(vinMin, "V"), formatSI(vout, "V"))
  } else if (tj > T_SHUTDOWN) {
    tone = "bad"
    note = t.shutdown(formatSI(heat, "W"), temp(tj), T_SHUTDOWN)
  } else if (tj > T_RATED) {
    tone = "warn"
    note = t.hot(temp(tj), T_RATED)
  } else {
    note = t.ok(formatSI(heat, "W"), temp(tj), percent(efficiency), fixed(1 - efficiency, 2))
  }

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setVin(12)
        setTarget("3.3")
        setI(0.5)
        setRegulator("ams1117")
        setPkg("sot223")
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          {/*
           * Layout (280 × 190). Top rail y = 50, bottom rail y = 170.
           * Source (40, 110) vertical: + (40, 80), − (40, 140).
           * Pass element (150, 50) horizontal: (120, 50), (180, 50).
           * Load (250, 110) vertical: (250, 80), (250, 140).
           */}
          <Schematic width={280} height={190} label={t.circuit}>
            <Wire points={[[40, 80], [40, 50], [120, 50]]} current={i} scale={1} />
            <Wire points={[[180, 50], [250, 50], [250, 80]]} current={i} scale={1} />
            <Wire points={[[250, 140], [250, 170], [40, 170], [40, 140]]} current={i} scale={1} />
            <Source kind="dc" x={40} y={110} rot={90} label={t.input} value={formatSI(vin, "V")} />
            <Resistor variable x={150} y={50} color={tj > T_RATED ? trace.power : undefined} />
            <Label x={150} y={24}>{t.pass}</Label>
            <Label x={150} y={80} muted>
              {t.drop(formatSI(vdrop, "V"))}
            </Label>
            <Label x={150} y={96} color={trace.power}>
              {t.heat(formatSI(heat, "W"))}
            </Label>
            <Label x={215} y={38} color={trace.voltage}>
              {formatSI(vout, "V")}
            </Label>
            <Resistor x={250} y={110} rot={90} label={t.load} value={formatSI(i, "A")} labelSide="left" />
          </Schematic>
          <Plot
            height={220}
            x={{ min: 0, max: VIN_MAX, label: t.xLabel }}
            y={{ min: 0, max: 6.5, label: t.yLabel }}
            series={[
              // stops short of the top band, where the "最低输入" label sits
              { points: [[0, 0], [5.5, 5.5]], label: t.same, color: trace.ref, dashed: true, width: 1.5 },
              { points: [[0, 0], [dropout, 0], [vinMin, vset], [VIN_MAX, vset]], label: t.out, color: trace.voltage },
            ]}
            lines={[{ x: vinMin, label: t.minIn(formatSI(vinMin, "V")) }]}
            markers={[{ x: vin, y: vout, label: formatSI(vout, "V"), color: trace.voltage }]}
          />
        </div>
      </LabStage>
      <LabControls>
        <SliderField label={t.vin} value={vin} onChange={setVin} min={2} max={VIN_MAX} step={0.1} unit="V" color={trace.voltage} />
        <SliderField label={t.i} value={i} onChange={setI} min={0.01} max={1} step={0.01} unit="A" color={trace.current} />
        <ControlField label={t.vout}>
          <Segmented
            aria-label={t.vout}
            value={target}
            onValueChange={setTarget}
            options={[
              { value: "3.3", label: "3.3 V" },
              { value: "5", label: "5 V" },
            ]}
          />
        </ControlField>
        <ControlField label={t.dropoutField}>
          <Segmented
            aria-label={t.dropoutField}
            value={regulator}
            onValueChange={setRegulator}
            options={[
              { value: "ams1117", label: t.ams1117 },
              { value: "modern", label: t.modern },
            ]}
          />
        </ControlField>
        <ControlField label={t.pkgField}>
          <Segmented
            aria-label={t.pkg}
            value={pkg}
            onValueChange={setPkg}
            options={[
              { value: "sot23", label: "SOT-23" },
              { value: "sot223", label: "SOT-223" },
              { value: "to220", label: "TO-220" },
            ]}
          />
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={t.vout} value={formatSI(vout, "V")} color={trace.voltage} />
        <Readout label={<>{t.heatLabel} <Tex>{String.raw`(V_{\mathrm{in}} - V_{\mathrm{out}}) \times I`}</Tex></>} value={formatSI(heat, "W")} color={trace.power} sub={t.rPass(formatSI(rPass, "Ω"))} />
        <Readout label={<>{t.efficiency} <Tex>{String.raw`\approx V_{\mathrm{out}} / V_{\mathrm{in}}`}</Tex></>} value={percent(efficiency, 1)} />
        <Readout label={t.tj} value={temp(tj)} sub={<Tex>{`${AMBIENT}\\,{}^{\\circ}\\mathrm{C} + ${tex.si(heat, "W")} \\times ${theta}\\,{}^{\\circ}\\mathrm{C/W}`}</Tex>} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
