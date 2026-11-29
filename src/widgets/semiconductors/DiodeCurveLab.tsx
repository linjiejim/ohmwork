import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Battery, ControlField, Diode, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Plot, Readout, Resistor, Schematic, Segmented, SliderField, Tex, Wire, diodeCurrent, fixed, formatSI, sig, solveDiodeLoop, tex, trace } from "@/lab"

type Kind = "si" | "schottky"

/*
 * Shockley parameters. Silicon follows the 1N4148 SPICE model (Is 2.5 nA,
 * n 1.75 → n·Vt 45 mV): 0.58 V at 1 mA, 0.68 V at 10 mA, 0.79 V at 100 mA.
 * The Schottky is a generic small rectifier: 0.21 / 0.28 / 0.34 V at the same
 * currents, and 200 times the leakage.
 */
const DIODES: Record<Kind, { variant: "diode" | "schottky"; is: number; nVt: number }> = {
  si: { variant: "diode", is: 2.5e-9, nVt: 0.045 },
  schottky: { variant: "schottky", is: 5e-7, nVt: 0.028 },
}

const NAMES_ZH: Record<Kind, string> = { si: "硅二极管", schottky: "肖特基" }

const COPY = {
  zh: {
    /** The diode's name in a sentence. */
    names: NAMES_ZH,
    /** Its name beside the symbol and on the switch. */
    tags: NAMES_ZH,
    zero: "电源电压是 0，回路里没有电流。往右拖是正向，往左拖是反向。",
    siReverse: (v: string, leak: string) => `反向截止：${v} V 的电源电压全部压在二极管上，只漏过 ${leak}，蓝点不动。1N4148 这类硅管要到 100 V 左右才会击穿。`,
    schottkyReverse: (leak: string) => `反向截止，但漏电流有 ${leak}，是硅管的两百倍。压降低的代价是漏电大、耐压低（SS14 只有 40 V）。`,
    below: (vd: string, id: string) => `二极管两端只有 ${vd} V，还在门槛下面，电流只有 ${id}，基本不导通。`,
    on: (vd: string, vr: string, sum: React.ReactNode, hot: string | null) => (
      <>
        正向导通：二极管上掉 {vd} V，剩下的 {vr} V 落在电阻上。电流由电阻决定：
        {sum}。
        {hot && `注意电阻要耗 ${hot}，普通的 1/4 W 电阻会烧。`}
      </>
    ),
    title: "二极管伏安特性实验台",
    hint: "把电源电压从正拖到负，看圆点（工作点）在曲线上怎么走。再换成肖特基对比。",
    circuit: "电源经一只电阻接到二极管的回路",
    reversed: "电源（反接）",
    supply: "电源",
    plotAria: "二极管的伏安特性曲线、负载线和工作点",
    xLabel: "二极管两端电压 (V)",
    yLabel: "电流 (mA)",
    curve: (name: string) => `${name}的伏安特性`,
    loadLine: "负载线（电源和电阻）",
    point: (v: string, i: string) => `${v} V，${i}`,
    reverse: "反向",
    forward: "正向",
    axisNote: "横轴两边的刻度不同：反向一格 5 V，正向一格 0.5 V。",
    supplyVoltage: "电源电压",
    resistor: "串联电阻 R",
    kind: "二极管类型",
    vd: "二极管两端电压",
    current: "电流",
    vr: "电阻上的电压",
    state: "状态",
    off: "反向截止",
    conducting: "正向导通",
    notConducting: "未导通",
  },
  en: {
    names: { si: "silicon diode", schottky: "Schottky diode" },
    tags: { si: "Silicon", schottky: "Schottky" },
    zero: "The supply voltage is 0, so there's no current in the loop. Drag right for forward bias, left for reverse.",
    siReverse: (v: string, leak: string) => `Reverse-biased and off: the whole ${v} V of supply sits across the diode, only ${leak} leaks through, and the blue dots stand still. A silicon diode like the 1N4148 doesn't break down until around 100 V.`,
    schottkyReverse: (leak: string) => `Reverse-biased and off, but the leakage is ${leak}, two hundred times the silicon diode's. The price of a low drop is high leakage and a low voltage rating (the SS14 is rated for only 40 V).`,
    below: (vd: string, id: string) => `There's only ${vd} V across the diode, still below the threshold, so the current is only ${id}: it's essentially off.`,
    on: (vd: string, vr: string, sum: React.ReactNode, hot: string | null) => (
      <>
        Forward-biased and on: the diode drops {vd} V, and the remaining {vr} V lands on the resistor. The resistor sets the current:{" "}
        {sum}.
        {hot && ` Note that the resistor dissipates ${hot}, enough to burn out an ordinary 1/4 W resistor.`}
      </>
    ),
    title: "Diode I–V curve bench",
    hint: "Drag the supply voltage from positive to negative and watch the dot (the operating point) move along the curve. Then switch to a Schottky and compare.",
    circuit: "A loop of a supply, a resistor and a diode",
    reversed: "Reversed",
    supply: "Supply",
    plotAria: "The diode's I–V curve, the load line and the operating point",
    xLabel: "Voltage across the diode (V)",
    yLabel: "Current (mA)",
    curve: (name: string) => `I–V curve of the ${name}`,
    loadLine: "Load line (supply and resistor)",
    point: (v: string, i: string) => `${v} V, ${i}`,
    reverse: "Reverse",
    forward: "Forward",
    axisNote: "The two halves of the horizontal axis use different scales: 5 V per division in reverse, 0.5 V per division forward.",
    supplyVoltage: "Supply voltage",
    resistor: "Series resistor R",
    kind: "Diode type",
    vd: "Voltage across diode",
    current: "Current",
    vr: "Voltage across resistor",
    state: "State",
    off: "Reverse, off",
    conducting: "Forward, on",
    notConducting: "Not conducting",
  },
}

/*
 * The plot's x axis is stretched the way textbooks draw diode curves: the
 * reverse half spans 10 V, the forward half 1 V. Axis position u is −1…1.
 */
const fromAxis = (u: number) => (u < 0 ? u * 10 : u)
const toAxis = (v: number) => (v < 0 ? v / 10 : v)

/** A source (either polarity) behind a resistor feeds a diode: the I–V curve, the load line and where they meet. */
export function DiodeCurveLab() {
  const t = useCopy(COPY)
  const [vs, setVs] = React.useState(5)
  const [r, setR] = React.useState(330)
  const [kind, setKind] = React.useState<Kind>("si")
  const d = DIODES[kind]

  const { vd, id } = solveDiodeLoop(vs, r, d.is, d.nVt)
  const vr = vs - vd
  const pr = id * id * r
  const conducting = id > 2e-4
  const hotResistor = pr > 0.25

  let tone: "neutral" | "good" | "warn" = "neutral"
  let note: React.ReactNode
  if (vs === 0) {
    note = t.zero
  } else if (vs < 0) {
    note =
      kind === "si"
        ? t.siReverse(fixed(-vs, 1), formatSI(-id, "A"))
        : t.schottkyReverse(formatSI(-id, "A"))
  } else if (!conducting) {
    note = t.below(fixed(vd, 2), formatSI(id, "A"))
  } else {
    tone = "good"
    note = t.on(
      fixed(vd, 2),
      fixed(vr, 2),
      <Tex>{String.raw`\frac{${fixed(vs, 1)}\,\mathrm{V} - ${fixed(vd, 2)}\,\mathrm{V}}{${tex.si(r, "Ω")}} = ${tex.si(id, "A")}`}</Tex>,
      hotResistor ? formatSI(pr, "W") : null,
    )
    if (hotResistor) tone = "warn"
  }

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setVs(5)
        setR(330)
        setKind("si")
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          {/*
           * Battery (40,100) vertical: terminals (40,70) / (40,130); + on top when vs ≥ 0, flipped when negative.
           * Resistor (135,40): terminals (105,40) / (165,40).
           * Diode (230,100) vertical: anode (230,70), cathode (230,130).
           */}
          <Schematic width={280} height={190} label={t.circuit}>
            <Wire points={[[40, 70], [40, 40], [105, 40]]} current={id} scale={0.05} />
            <Wire points={[[165, 40], [230, 40], [230, 70]]} current={id} scale={0.05} />
            <Wire points={[[230, 130], [230, 160], [40, 160], [40, 130]]} current={id} scale={0.05} />
            <Battery x={40} y={100} rot={vs >= 0 ? 90 : 270} label={vs < 0 ? t.reversed : t.supply} value={`${fixed(Math.abs(vs), 1)} V`} />
            <Resistor x={135} y={40} label={`R = ${formatSI(r, "Ω")}`} />
            <Diode x={230} y={100} rot={90} variant={d.variant} label={t.tags[kind]} value={`${fixed(vd, 2)} V`} labelSide="left" />
            <Label x={135} y={180} color={trace.current}>
              I = {formatSI(id, "A")}
            </Label>
          </Schematic>
          <div className="min-w-0">
            <Plot
              height={230}
              samples={400}
              ariaLabel={t.plotAria}
              x={{ min: -1, max: 1, ticks: [-1, -0.5, 0, 0.5, 1], format: (u) => sig(fromAxis(u), 2), label: t.xLabel }}
              y={{ min: -20, max: 100, ticks: [-20, 0, 20, 40, 60, 80, 100], format: (v) => sig(v, 3), label: t.yLabel }}
              series={[
                {
                  // stop a little above the frame: the exponential reaches astronomical values at 1 V
                  fn: (u) => {
                    const ma = diodeCurrent(fromAxis(u), d.is, d.nVt) * 1000
                    return ma > 200 ? Number.NaN : ma
                  },
                  label: t.curve(t.names[kind]),
                  color: trace.current,
                },
                {
                  // drawn only on the side the source is on, where it meets the curve
                  fn: (u) => ((vs >= 0 ? u >= 0 : u <= 0) ? ((vs - fromAxis(u)) / r) * 1000 : Number.NaN),
                  label: t.loadLine,
                  color: trace.ref,
                  dashed: true,
                },
              ]}
              markers={[{ x: toAxis(vd), y: id * 1000, label: t.point(fixed(vd, vs < 0 ? 1 : 2), formatSI(id, "A")), color: trace.current }]}
              lines={[
                { x: -1, label: t.reverse },
                { x: 0, label: t.forward },
              ]}
            />
            <p className="mt-1 text-caption text-muted-foreground">{t.axisNote}</p>
          </div>
        </div>
      </LabStage>
      <LabControls columns={3}>
        <SliderField label={t.supplyVoltage} value={vs} onChange={setVs} min={-10} max={10} step={0.1} format={(v) => `${fixed(v, 1)} V`} color={trace.voltage} />
        <SliderField label={t.resistor} value={r} onChange={setR} min={100} max={10000} log snap="E12" unit="Ω" />
        <ControlField label={t.kind}>
          <Segmented
            aria-label={t.kind}
            value={kind}
            onValueChange={setKind}
            options={[
              { value: "si", label: t.tags.si },
              { value: "schottky", label: t.tags.schottky },
            ]}
          />
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={t.vd} value={`${fixed(vd, 2)} V`} color={trace.voltage} />
        <Readout label={t.current} value={formatSI(id, "A")} color={trace.current} />
        <Readout label={t.vr} value={`${fixed(vr, 2)} V`} />
        <Readout label={t.state} value={vs < 0 ? t.off : conducting ? t.conducting : t.notConducting} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
