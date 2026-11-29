import * as React from "react"
import { Lab, LabControls, LabNote, LabReadouts, LabStage, Label, PlayButton, Plot, Readout, Schematic, SliderField, fixed, formatSI, percent, sig, trace, usePlayback, useTime } from "@/lab"
import { useCopy } from "@/i18n/react"
import { DURATION, V_FULL, formatHours, openCircuitVoltage } from "./battery-model"

/** The cell being charged: 2000 mAh. */
const CAPACITY = 2
/** Effective series resistance while charging (ohmic plus polarisation), in ohms. */
const R_CHARGE = 0.15
/** The charger stops when the current has fallen to this fraction of the set current. */
const TERMINATION = 0.1
const STEPS_PER_HOUR = 240
const HOURS = 5
const STEPS = HOURS * STEPS_PER_HOUR
/** Seconds the cursor takes to run along the curve, and how long it rests at the end. */
const SWEEP = 10
const HOLD = 2

interface Charge {
  /** [hours, volts] and [hours, amps], one sample every 15 s */
  voltage: [number, number][]
  current: [number, number][]
  soc: number[]
  /** Sample at which constant voltage takes over, and at which charging stops. */
  kCv: number
  kDone: number
}

/*
 * Constant current until the terminal voltage (open-circuit voltage + I × r)
 * reaches 4.2 V, then constant voltage: the current is whatever 4.2 V can
 * still push through r, and it decays as the cell fills. Stops at 1/10 of the
 * set current, after which the cell rests at its open-circuit voltage.
 */
function charge(iSet: number): Charge {
  const dt = 1 / STEPS_PER_HOUR
  const voltage: [number, number][] = []
  const current: [number, number][] = []
  const socs: number[] = []
  let soc = 0
  let kCv = -1
  let kDone = -1
  for (let k = 0; k <= STEPS; k++) {
    const ocv = openCircuitVoltage(soc)
    let i = 0
    let v = ocv
    if (kDone < 0) {
      i = iSet
      v = ocv + iSet * R_CHARGE
      if (v >= V_FULL) {
        v = V_FULL
        i = (V_FULL - ocv) / R_CHARGE
        if (kCv < 0) kCv = k
      }
      if (kCv >= 0 && i <= iSet * TERMINATION) {
        kDone = k
        i = 0
        v = ocv
      }
    }
    voltage.push([k * dt, v])
    current.push([k * dt, i])
    socs.push(soc)
    soc = Math.min(1, soc + (i * dt) / CAPACITY)
  }
  // both always happen inside the window for the slider's range; this only keeps the indices valid
  if (kCv < 0) kCv = STEPS
  if (kDone < 0) kDone = STEPS
  return { voltage, current, soc: socs, kCv, kDone }
}

const COPY = {
  zh: {
    duration: DURATION.zh,
    stage: { cc: "恒流充电", cv: "恒压充电", done: "已充满" },
    tooFast: (c: string, soc: string) => `${c}C 充电，超过了大多数锂电池允许的 1C。电量才到 ${soc}，电压就顶到了 4.2 V；电池发热大、老化快，低温下还可能析出金属锂，有安全风险。`,
    brisk: (c: string, soc: string) => `${c}C 充电：电量到 ${soc} 时电压就碰到 4.2 V，剩下的只能靠恒压阶段慢慢补。和 0.5C 相比电流大了，总时间却没有按比例缩短。`,
    gentle: (c: string, soc: string) => `${c}C 充电，比较温和：恒流阶段就能充到 ${soc}，电池发热小，对寿命友好。`,
    title: "锂电池的恒流恒压充电",
    hint: "一节 2000 mAh 的锂电池从放空充到满。调充电电流，看恒流和恒压两个阶段各占多久。",
    gauge: (soc: string, stage: string) => `电池电量 ${soc}，${stage}`,
    vLabel: "电池端电压 (V)",
    vSeries: "端电压",
    limit: "充电上限 4.2 V",
    time: "时间 (h)",
    iLabel: "充电电流 (A)",
    iSeries: "充电电流",
    toCv: "转入恒压",
    full: "充满，停止",
    iSet: "充电电流",
    iSetValue: (i: string, c: string) => `${i}（${c}C）`,
    cc: "恒流阶段",
    ccSub: (soc: string) => `充到 ${soc}`,
    cv: "恒压阶段",
    cvSub: (soc: string) => `再补 ${soc}`,
    total: "总充电时间",
    term: "截止电流",
    termSub: "设定电流的 1/10",
  },
  en: {
    duration: DURATION.en,
    stage: { cc: "CC charging", cv: "CV charging", done: "Full" },
    tooFast: (c: string, soc: string) =>
      `Charging at ${c}C is beyond the 1C most lithium cells allow. The voltage hits 4.2 V when the cell is only ${soc} full; the cell heats up a lot and ages fast, and in the cold, metallic lithium can even plate out, which is a safety risk.`,
    brisk: (c: string, soc: string) =>
      `Charging at ${c}C: the voltage reaches 4.2 V at ${soc} charge, and the rest has to be topped up slowly in the constant-voltage phase. The current is higher than at 0.5C, but the total time hasn't shrunk in proportion.`,
    gentle: (c: string, soc: string) => `Charging at ${c}C is fairly gentle: the constant-current phase alone gets the cell to ${soc}, with little heat, which is kind to its life.`,
    title: "CC/CV charging of a lithium cell",
    hint: "A 2000 mAh lithium cell charged from empty to full. Adjust the charging current and see how long each of the constant-current and constant-voltage phases takes.",
    gauge: (soc: string, stage: string) => `Battery charge ${soc}: ${stage}`,
    vLabel: "Terminal voltage (V)",
    vSeries: "Terminal voltage",
    limit: "Charge limit 4.2 V",
    time: "Time (h)",
    iLabel: "Charging current (A)",
    iSeries: "Charging current",
    toCv: "CV starts",
    full: "Full, stop",
    iSet: "Charging current",
    iSetValue: (i: string, c: string) => `${i} (${c}C)`,
    cc: "Constant-current phase",
    ccSub: (soc: string) => `charges to ${soc}`,
    cv: "Constant-voltage phase",
    cvSub: (soc: string) => `adds ${soc} more`,
    total: "Total charging time",
    term: "Termination current",
    termSub: "1/10 of the set current",
  },
}

/** CC/CV charging of a lithium-ion cell: voltage and current against time, with a cursor that replays one charge. */
export function ChargeLab() {
  const t = useCopy(COPY)
  const [iSet, setISet] = React.useState(1)
  const playback = usePlayback()
  const time = useTime(playback.playing)

  const sim = React.useMemo(() => charge(iSet), [iSet])
  const dt = 1 / STEPS_PER_HOUR
  const tCv = sim.kCv * dt
  const tDone = sim.kDone * dt
  const socCv = sim.soc[sim.kCv]
  const socEnd = sim.soc[sim.kDone]
  const cRate = iSet / CAPACITY

  // the cursor runs from empty to a little past "full", rests, and starts over
  const kEnd = Math.min(STEPS, sim.kDone + STEPS_PER_HOUR / 4)
  const k = Math.round(Math.min(1, (time % (SWEEP + HOLD)) / SWEEP) * kEnd)
  const tNow = k * dt
  const vNow = sim.voltage[k][1]
  const iNow = sim.current[k][1]
  const socNow = sim.soc[k]
  const stage = k < sim.kCv ? t.stage.cc : k < sim.kDone ? t.stage.cv : t.stage.done

  let tone: "neutral" | "good" | "warn" = "good"
  let note: string
  if (cRate > 1) {
    tone = "warn"
    note = t.tooFast(sig(cRate, 2), percent(socCv))
  } else if (cRate > 0.5) {
    tone = "neutral"
    note = t.brisk(sig(cRate, 2), percent(socCv))
  } else {
    note = t.gentle(sig(cRate, 2), percent(socCv))
  }

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      actions={<PlayButton playback={playback} />}
      onReset={() => setISet(1)}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @md:grid-cols-[auto_minmax(0,1fr)]">
          {/* Battery gauge (110 × 190): body 25–85 × 22–146, inner fill area 31–79 × 28–140, texts below. */}
          <Schematic width={110} height={190} label={t.gauge(percent(socNow), stage)}>
            <rect x={43} y={12} width={24} height={10} rx={2} />
            <rect x={25} y={22} width={60} height={124} rx={8} />
            <rect x={31} y={140 - 112 * socNow} width={48} height={112 * socNow} rx={3} fill={trace.good} stroke="none" />
            <Label x={55} y={166} weight={600}>
              {percent(socNow)}
            </Label>
            <Label x={55} y={184} muted>
              {stage}
            </Label>
          </Schematic>
          <div className="flex min-w-0 flex-col gap-2">
            <Plot
              height={160}
              x={{ min: 0, max: HOURS }}
              y={{ min: 2.8, max: 4.6, label: t.vLabel, format: (v) => fixed(v, 2) }}
              series={[
                { points: sim.voltage, label: t.vSeries, color: trace.voltage },
                { points: [[0, V_FULL], [HOURS, V_FULL]], label: t.limit, color: trace.ref, dashed: true, width: 1.5 },
              ]}
              lines={[{ x: tCv }, { x: tNow }]}
              markers={[{ x: tNow, y: vNow, label: `${fixed(vNow, 2)} V`, color: trace.voltage }]}
            />
            <Plot
              height={170}
              x={{ min: 0, max: HOURS, label: t.time }}
              y={{ min: 0, max: 4, label: t.iLabel }}
              series={[{ points: sim.current, label: t.iSeries, color: trace.current }]}
              lines={[{ x: tCv, label: t.toCv }, { x: tNow }]}
              markers={[
                { x: tDone, y: 0, label: t.full },
                { x: tNow, y: iNow, label: formatSI(iNow, "A"), color: trace.current },
              ]}
            />
          </div>
        </div>
      </LabStage>
      <LabControls columns={1}>
        <SliderField
          label={t.iSet}
          value={iSet}
          onChange={setISet}
          min={0.5}
          max={3}
          step={0.1}
          color={trace.current}
          format={(v) => t.iSetValue(formatSI(v, "A"), sig(v / CAPACITY, 2))}
        />
      </LabControls>
      <LabReadouts>
        <Readout label={t.cc} value={formatHours(tCv, t.duration)} sub={t.ccSub(percent(socCv))} />
        <Readout label={t.cv} value={formatHours(tDone - tCv, t.duration)} sub={t.cvSub(percent(socEnd - socCv))} />
        <Readout label={t.total} value={formatHours(tDone, t.duration)} />
        <Readout label={t.term} value={formatSI(iSet * TERMINATION, "A")} sub={t.termSub} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
