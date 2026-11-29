import * as React from "react"
import { useCopy } from "@/i18n/react"
import { ControlField, Ground, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Lamp, Mosfet, Plot, Port, Rail, Readout, Schematic, Segmented, SliderField, Wire, clamp, fixed, formatSI, sig, trace } from "@/lab"

type Kind = "logic" | "standard"

/*
 * Simplified MOSFET: the textbook square-law channel (transconductance K,
 * threshold Vth) in series with a fixed resistance for the silicon and the
 * package. Fully on, Rds = rs + 1 / (K·(Vgs − Vth)):
 *   logic-level  33 mΩ at 3.3 V, 26 mΩ at 4.5 V, 19 mΩ at 10 V  (AO3400 / IRLZ44N territory)
 *   standard     off at 3 V,      37 mΩ at 4.5 V, 20 mΩ at 10 V  (IRFZ44N territory)
 * Close to real parts, but not any one part's datasheet.
 */
const FETS: Record<Kind, { vth: number; k: number; rs: number }> = {
  logic: { vth: 1.5, k: 30, rs: 0.015 },
  standard: { vth: 3, k: 30, rs: 0.015 },
}

const COPY = {
  zh: {
    names: { logic: "逻辑电平管", standard: "标准管" } as Record<Kind, string>,
    offNote: (vth: string) => `关断：Vgs 没超过阈值电压（${vth} V），沟道没有形成，D–S 之间不通，负载没有电流。`,
    halfNote: (id: string, iLoad: string, vds: string, p: string, burns: boolean, weakPin: boolean) =>
      `半开半关：管子只放得过 ${id}，负载本来要 ${iLoad}。12 V 里有 ${vds} V 压在管子上，发热 ${p}${burns ? "，贴片小管子几秒钟就烧毁" : ""}。${weakPin ? "单片机的 3.3 V 引脚带不动标准管，要换逻辑电平管。" : "栅极电压要再高一些。"}`,
    hotNote: (rds: string, id: string, p: string) => `导通了，但 Rds(on) 还有 ${rds}，${id} 流过去要发热 ${p}，得加散热片。栅极电压再高一些，或者换 Rds(on) 更小的管子。`,
    onNote: (rds: string, rl: string, vds: string, p: string) => `完全导通：Rds(on) 只有 ${rds}，比负载的 ${rl} 小得多。管子上只掉 ${vds}，发热 ${p}，栅极不需要持续的电流。`,
    title: "MOSFET 开关实验台",
    hint: "先把栅极电压停在 3.3 V，切换两种管子对比；再从 0 慢慢往上拖，看 D–S 之间的电阻怎么从无穷大掉到毫欧级。",
    circuit: "N 沟道 MOSFET 接在 12 V 负载和地之间做低边开关",
    load: "负载",
    gate: "栅极",
    plotAria: "漏极和源极之间的等效电阻随栅极电压变化的曲线",
    xLabel: "栅源电压 Vgs (V)",
    yLabel: "D–S 之间的电阻 (Ω)",
    series: (name: string, vth: string) => `${name}（Vth ${vth} V）`,
    compare: (name: string) => `${name}，对比`,
    off: "关断",
    loadLine: (rl: string) => `负载 ${rl}`,
    axisNote: "纵轴是对数刻度，每一格是 10 倍。曲线和负载那条线相交的地方，管子发热最厉害。",
    vgs: "栅极电压 Vgs",
    iLoad: "负载电流（全开时）",
    kind: "MOSFET 类型",
    state: "状态",
    half: "半开",
    on: "导通",
    rds: "D–S 之间的电阻",
    isRdsOn: "就是 Rds(on)",
    farAbove: "远大于 Rds(on)",
    id: "漏极电流 Id",
    power: "管子功耗",
  },
  en: {
    names: { logic: "Logic-level", standard: "Standard" },
    offNote: (vth: string) => `Off: Vgs isn't above the threshold voltage (${vth} V), so no channel forms, D–S doesn't conduct, and the load gets no current.`,
    halfNote: (id: string, iLoad: string, vds: string, p: string, burns: boolean, weakPin: boolean) =>
      `Half on: the MOSFET lets only ${id} through, while the load wants ${iLoad}. Of the 12 V, ${vds} V sits across the MOSFET, and it dissipates ${p}${burns ? ", enough to burn out a small SMD part within seconds" : ""}. ${weakPin ? "A microcontroller's 3.3 V pin can't drive a standard MOSFET; use a logic-level one." : "The gate voltage needs to be higher."}`,
    hotNote: (rds: string, id: string, p: string) => `It's on, but Rds(on) is still ${rds}, so ${id} through it dissipates ${p}, which needs a heatsink. Raise the gate voltage, or use a MOSFET with a lower Rds(on).`,
    onNote: (rds: string, rl: string, vds: string, p: string) => `Fully on: Rds(on) is only ${rds}, far below the load's ${rl}. The MOSFET drops only ${vds} and dissipates ${p}, and the gate needs no steady current.`,
    title: "MOSFET switch bench",
    hint: "First hold the gate voltage at 3.3 V and switch between the two MOSFETs to compare; then drag it slowly up from 0 and watch the D–S resistance fall from infinity to milliohms.",
    circuit: "An N-channel MOSFET as a low-side switch between a 12 V load and ground",
    load: "Load",
    gate: "Gate",
    plotAria: "Curve of the effective drain–source resistance against gate voltage",
    xLabel: "Gate-source voltage Vgs (V)",
    yLabel: "D–S resistance (Ω)",
    series: (name: string, vth: string) => `${name} (Vth ${vth} V)`,
    compare: (name: string) => `${name}, for comparison`,
    off: "Off",
    loadLine: (rl: string) => `Load ${rl}`,
    axisNote: "The vertical axis is logarithmic: each division is a factor of 10. Where the curve crosses the load line, the MOSFET heats up the most.",
    vgs: "Gate voltage Vgs",
    iLoad: "Load current (fully on)",
    kind: "MOSFET type",
    state: "State",
    half: "Half on",
    on: "On",
    rds: "D–S resistance",
    isRdsOn: "This is Rds(on)",
    farAbove: "Far above Rds(on)",
    id: "Drain current Id",
    power: "MOSFET power",
  },
}

const VDD = 12

type State = "off" | "half" | "on"

/** N-MOS low-side switch with a resistive load to VDD. "half" = the channel is pinched off and limits the current itself. */
function operate(vgs: number, fet: { vth: number; k: number; rs: number }, rl: number): { id: number; vds: number; state: State } {
  const vov = vgs - fet.vth
  if (vov <= 0) return { id: 0, vds: VDD, state: "off" }
  const rTot = rl + fet.rs
  const idSat = (fet.k / 2) * vov * vov
  // saturation: even carrying idSat, the channel still has more than Vov across it
  if (VDD - idSat * rTot >= vov) return { id: idSat, vds: VDD - idSat * rl, state: "half" }
  // triode: find the channel voltage where channel current equals what the load passes (monotonic, so bisect)
  let lo = 0
  let hi = Math.min(vov, VDD)
  for (let n = 0; n < 50; n++) {
    const mid = (lo + hi) / 2
    if (fet.k * (vov * mid - (mid * mid) / 2) < (VDD - mid) / rTot) lo = mid
    else hi = mid
  }
  const id = (VDD - (lo + hi) / 2) / rTot
  return { id, vds: VDD - id * rl, state: "on" }
}

/** A gate voltage, two kinds of N-MOSFET and a 12 V load: how "on" is the switch, and where does the heat go. */
export function MosfetSwitchLab() {
  const t = useCopy(COPY)
  const [vgs, setVgs] = React.useState(3.3)
  const [iLoad, setILoad] = React.useState(2)
  const [kind, setKind] = React.useState<Kind>("logic")
  const fet = FETS[kind]
  const otherKind: Kind = kind === "logic" ? "standard" : "logic"
  const other = FETS[otherKind]
  const rl = VDD / iLoad

  const { id, vds, state } = operate(vgs, fet, rl)
  const rds = id > 0 ? vds / id : Infinity
  const p = vds * id
  const brightness = (id / iLoad) ** 2
  /** Effective drain–source resistance, for the plot. Infinity while off. */
  const rdsAt = (v: number, f: typeof fet) => {
    const o = operate(v, f, rl)
    return o.id > 0 ? o.vds / o.id : Infinity
  }

  let tone: "neutral" | "good" | "warn" | "bad" = "neutral"
  let note: string
  if (state === "off") {
    note = t.offNote(fixed(fet.vth, 1))
  } else if (state === "half") {
    tone = p >= 1 ? "bad" : "warn"
    note = t.halfNote(formatSI(id, "A"), formatSI(iLoad, "A"), fixed(vds, 1), formatSI(p, "W"), p >= 1, kind === "standard" && vgs <= 3.5)
  } else if (p >= 1) {
    tone = "warn"
    note = t.hotNote(formatSI(rds, "Ω"), formatSI(id, "A"), formatSI(p, "W"))
  } else {
    tone = "good"
    note = t.onNote(formatSI(rds, "Ω"), formatSI(rl, "Ω"), formatSI(vds, "V"), formatSI(p, "W"))
  }

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setVgs(3.3)
        setILoad(2)
        setKind("logic")
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          {/*
           * Port (50,130) → gate (110,130). N-MOS (140,130): drain (154,100), source (154,160).
           * Lamp (154,70) vertical: terminals (154,40) / (154,100). Rail at (154,30), ground at (154,172).
           */}
          <Schematic width={260} height={196} label={t.circuit}>
            <Wire points={[[50, 130], [110, 130]]} />
            <Wire points={[[154, 30], [154, 40]]} current={id} scale={2} />
            <Wire points={[[154, 160], [154, 172]]} current={id} scale={2} />
            <Rail x={154} y={30} label="12 V" />
            <Lamp x={154} y={70} rot={90} brightness={brightness} label={t.load} />
            <Mosfet x={140} y={130} label="N-MOS" value={`Vds ${vds >= 1 ? `${fixed(vds, 1)} V` : formatSI(vds, "V")}`} color={p >= 1 ? trace.power : undefined} />
            <Ground x={154} y={172} />
            <Port x={50} y={130} label={`${fixed(vgs, 1)} V`} side="bottom" color={trace.voltage} />
            <Label x={50} y={117} muted>
              {t.gate}
            </Label>
          </Schematic>
          <div className="min-w-0">
            <Plot
              height={230}
              ariaLabel={t.plotAria}
              x={{ min: 0, max: 10, label: t.xLabel }}
              y={{ min: 0.01, max: 1000, log: true, format: (v) => (!Number.isFinite(v) ? "∞" : v >= 1000 ? `${sig(v / 1000, 3)}k` : sig(v, 3)), label: t.yLabel }}
              series={[
                { fn: (v) => rdsAt(v, fet), label: t.series(t.names[kind], fixed(fet.vth, 1)), color: trace.second },
                { fn: (v) => rdsAt(v, other), label: t.compare(t.names[otherKind]), color: trace.ref, dashed: true },
              ]}
              markers={[{ x: vgs, y: clamp(rds, 0.01, 1000), label: state === "off" ? t.off : formatSI(rds, "Ω"), color: trace.second }]}
              lines={[{ y: rl, label: t.loadLine(formatSI(rl, "Ω")) }]}
            />
            <p className="mt-1 text-caption text-muted-foreground">{t.axisNote}</p>
          </div>
        </div>
      </LabStage>
      <LabControls columns={3}>
        <SliderField label={t.vgs} value={vgs} onChange={setVgs} min={0} max={10} step={0.1} format={(v) => `${fixed(v, 1)} V`} color={trace.voltage} />
        <SliderField label={t.iLoad} value={iLoad} onChange={setILoad} min={0.5} max={5} step={0.1} format={(v) => `${fixed(v, 1)} A`} color={trace.current} />
        <ControlField label={t.kind}>
          <Segmented
            aria-label={t.kind}
            value={kind}
            onValueChange={setKind}
            options={[
              { value: "logic", label: t.names.logic },
              { value: "standard", label: t.names.standard },
            ]}
          />
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={t.state} value={state === "off" ? t.off : state === "half" ? t.half : t.on} />
        <Readout label={t.rds} value={formatSI(rds, "Ω")} color={trace.second} sub={state === "on" ? t.isRdsOn : state === "half" ? t.farAbove : undefined} />
        <Readout label={t.id} value={formatSI(id, "A")} color={trace.current} />
        <Readout label={t.power} value={formatSI(p, "W")} color={trace.power} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
