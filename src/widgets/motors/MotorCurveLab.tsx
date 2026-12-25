import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Battery, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Plot, Readout, Resistor, Schematic, SliderField, Source, Tex, Wire, fixed, formatSI, percent, tex, trace } from "@/lab"
import { KT, NO_LOAD_A, NO_LOAD_RPM, R, STALL_A, rpm, steady } from "./dc"

const INITIAL = { v: 12, load: 10 }
/** The slider's end, a little past the 12 V stall torque so the motor can be stopped. */
const LOAD_MAX = 70

const COPY = {
  zh: {
    title: "直流电机的工作点",
    hint: "先把负载拖到 0，再慢慢加重。看电流和转速往哪边走，反电动势又剩多少。",
    circuit: "电机的等效电路：电源、绕组电阻，以及一个方向顶着电源的反电动势",
    supply: "电源",
    winding: "绕组电阻",
    emf: "反电动势",
    inside: "电机内部",
    aria: "转速、电流和效率随负载转矩变化的曲线，纵轴是百分比",
    x: "负载转矩 (mN·m)",
    y: "百分比 (%)",
    speed: "转速（占 12 V 空载）",
    current: "电流（占 12 V 堵转）",
    efficiency: "效率",
    v: "电机电压",
    load: "负载转矩",
    rSpeed: "转速",
    rCurrent: "电流",
    heat: "绕组发热",
    rpm: (n: string) => `${n} r/min`,
    free: (e: string, i: string) => `没带负载：转得最快，反电动势 ${e}，几乎把电源顶平，只剩 ${i} 的电流去克服摩擦。`,
    light: (e: string, i: string) => `电源减去 ${e} 的反电动势，剩下的才落在绕组电阻上，所以电流只有 ${i}。这一带效率最高，电机该在这里长期工作。`,
    heavy: (e: string, heat: string) => `转速掉下来，反电动势只剩 ${e}，电流跟着涨，绕组发热 ${heat}。短时间冲一下可以，长期这样会过热。`,
    stalled: (i: string, heat: string) => `转不动了：反电动势是 0，只剩绕组电阻挡着，电流 ${i}，${heat} 全部变成热。几秒就会烫坏。`,
  },
  en: {
    title: "A DC motor's operating point",
    hint: "Drag the load to 0, then make it heavier bit by bit. Which way do the current and speed go, and how much back-EMF is left?",
    circuit: "The motor's equivalent circuit: the supply, the winding resistance, and a back-EMF that pushes against the supply",
    supply: "Supply",
    winding: "Winding R",
    emf: "Back-EMF",
    inside: "Inside the motor",
    aria: "Speed, current and efficiency against load torque, in percent",
    x: "Load torque (mN·m)",
    y: "Percent (%)",
    speed: "Speed (of 12 V no-load)",
    current: "Current (of 12 V stall)",
    efficiency: "Efficiency",
    v: "Motor voltage",
    load: "Load torque",
    rSpeed: "Speed",
    rCurrent: "Current",
    heat: "Heat in the winding",
    rpm: (n: string) => `${n} r/min`,
    free: (e: string, i: string) => `No load: it spins fastest, and a back-EMF of ${e} nearly cancels the supply. Only ${i} is left to overcome friction.`,
    light: (e: string, i: string) => `Take the ${e} of back-EMF from the supply and only the rest falls on the winding, so the current is just ${i}. Efficiency peaks around here; this is where a motor should spend its life.`,
    heavy: (e: string, heat: string) => `The speed has dropped, only ${e} of back-EMF is left, the current has climbed, and the winding makes ${heat} of heat. Fine for a moment, too hot for long.`,
    stalled: (i: string, heat: string) => `It can't turn. The back-EMF is 0, only the winding resistance limits the current to ${i}, and all ${heat} becomes heat. Seconds of this ruin it.`,
  },
}

/** Load torque against speed, current and efficiency, with the equivalent circuit that explains them. */
export function MotorCurveLab() {
  const t = useCopy(COPY)
  const [v, setV] = React.useState(INITIAL.v)
  const [load, setLoad] = React.useState(INITIAL.load)
  const now = steady(v, load / 1000)
  const speedPct = (w: number) => (100 * rpm(w)) / NO_LOAD_RPM
  const heavy = now.i > 1.7

  // the heaviest load this voltage can still turn; the curves stop there
  const limit = KT * (v / R - NO_LOAD_A) * 1000
  const curve = (pick: (p: ReturnType<typeof steady>) => number) => (x: number) => {
    const p = steady(v, x / 1000)
    return p.stalled ? NaN : pick(p)
  }

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setV(INITIAL.v)
        setLoad(INITIAL.load)
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          {/*
            Loop: battery (62, 100) vertical, + on top; winding resistance (150, 50) horizontal, 120…180;
            back-EMF source (210, 100) vertical, + on top, so it opposes the supply. Return along y = 150.
            The dashed box (112…276, 22…172) is the motor.
          */}
          <Schematic width={290} height={186} label={t.circuit}>
            <rect x={106} y={24} width={174} height={148} rx={8} stroke="var(--border-strong, var(--border))" strokeDasharray="4 4" strokeWidth={1.25} />
            <Label x={193} y={16} muted>
              {t.inside}
            </Label>
            <Wire points={[[62, 70], [62, 60], [120, 60]]} current={now.i} scale={STALL_A} />
            <Wire points={[[180, 60], [210, 60], [210, 70]]} current={now.i} scale={STALL_A} />
            <Wire points={[[210, 130], [210, 158], [62, 158], [62, 130]]} current={now.i} scale={STALL_A} />
            <Battery x={62} y={100} rot={90} />
            <Label x={46} y={97} anchor="end" muted>
              {t.supply}
            </Label>
            <Label x={46} y={113} anchor="end" color={trace.voltage}>
              {`${fixed(v, 1)} V`}
            </Label>
            <Resistor x={150} y={60} label={t.winding} value={formatSI(R, "Ω")} color={now.stalled ? trace.power : undefined} labelSide="bottom" />
            <Source kind="dc" x={210} y={100} rot={90} dim={now.stalled} />
            <Label x={194} y={122} anchor="end" muted>
              {t.emf}
            </Label>
            <Label x={194} y={138} anchor="end" color={trace.voltage}>
              {`${fixed(now.e, 1)} V`}
            </Label>
          </Schematic>
          <Plot
            height={240}
            ariaLabel={t.aria}
            x={{ min: 0, max: LOAD_MAX, label: t.x }}
            y={{ min: 0, max: 105, label: t.y, ticks: [0, 20, 40, 60, 80, 100] }}
            series={[
              { fn: curve((p) => speedPct(p.w)), label: t.speed, color: trace.second },
              { fn: curve((p) => (100 * p.i) / STALL_A), label: t.current, color: trace.current },
              { fn: curve((p) => 100 * p.efficiency), label: t.efficiency, color: trace.good, dashed: true },
            ]}
            markers={
              now.stalled
                ? [{ x: limit, y: (100 * now.i) / STALL_A, color: trace.current }]
                : [
                    { x: load, y: speedPct(now.w), color: trace.second },
                    { x: load, y: (100 * now.i) / STALL_A, color: trace.current },
                    { x: load, y: 100 * now.efficiency, color: trace.good },
                  ]
            }
            lines={[{ x: load }]}
          />
        </div>
      </LabStage>
      <LabControls>
        <SliderField label={t.v} value={v} onChange={setV} min={4} max={12} step={0.5} format={(x) => `${fixed(x, 1)} V`} color={trace.voltage} />
        <SliderField label={t.load} value={load} onChange={setLoad} min={0} max={LOAD_MAX} step={0.5} format={(x) => `${fixed(x, 1)} mN·m`} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.rSpeed} value={t.rpm(String(Math.round(rpm(now.w))))} color={trace.second} />
        <Readout label={t.rCurrent} value={formatSI(now.i, "A")} sub={<Tex>{"(V - E)/R"}</Tex>} color={trace.current} />
        <Readout label={t.heat} value={formatSI(now.heat, "W")} sub={<Tex>{"I^2 R"}</Tex>} color={trace.power} />
        <Readout label={t.efficiency} value={percent(now.efficiency, 0)} color={trace.good} />
      </LabReadouts>
      <LabNote tone={now.stalled ? "bad" : heavy ? "warn" : load < 0.25 ? "neutral" : "good"}>
        <span className="mb-1 block">
          <Tex>{`I = \\frac{${tex.si(v, "V")} - ${tex.si(now.e, "V")}}{${tex.si(R, "Ω")}} = ${tex.si(now.i, "A")}`}</Tex>
        </span>
        {now.stalled
          ? t.stalled(formatSI(now.i, "A"), formatSI(now.heat, "W"))
          : load < 0.25
            ? t.free(formatSI(now.e, "V"), formatSI(now.i, "A"))
            : heavy
              ? t.heavy(formatSI(now.e, "V"), formatSI(now.heat, "W"))
              : t.light(formatSI(now.e, "V"), formatSI(now.i, "A"))}
      </LabNote>
    </Lab>
  )
}
