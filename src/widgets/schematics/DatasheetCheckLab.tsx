import * as React from "react"
import { CircleCheck, CircleX, TriangleAlert } from "lucide-react"
import { useCopy } from "@/i18n/react"
import { cn } from "@/lib/utils"
import { ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Readout, Segmented, SliderField, Tex, fixed, formatSI, trace } from "@/lab"

/*
 * A made-up LDO for teaching, "OW1117-3.3". Its numbers are modelled on the
 * AMS1117 class of parts, but it is not a real product.
 */
const SPEC = {
  absVinMax: 15,
  absTjMax: 150,
  recVinMin: 4.75,
  recVinMax: 12,
  recIoutMax: 0.8,
  recTjMax: 125,
  vout: 3.3,
  /** Dropout at 100 mA and 800 mA: typical / maximum. Linear in between, flat outside. */
  dropout: { lowI: 0.1, highI: 0.8, typ: [1.0, 1.1], max: [1.15, 1.3] },
  iqTyp: 0.005,
  iqMax: 0.01,
  ilimMin: 0.9,
  ilimTyp: 1.2,
  thetaJA: 90,
}

type Basis = "max" | "typ"
type Status = "pass" | "warn" | "fail"

function dropoutAt(i: number, basis: Basis) {
  const { lowI, highI, typ, max } = SPEC.dropout
  const [a, b] = basis === "max" ? max : typ
  const t = Math.min(1, Math.max(0, (i - lowI) / (highI - lowI)))
  return a + (b - a) * t
}

function evaluate(vin: number, iout: number, ta: number, basis: Basis) {
  const vdo = dropoutAt(iout, basis)
  const iq = basis === "max" ? SPEC.iqMax : SPEC.iqTyp
  const headroom = vin - SPEC.vout - vdo
  const vout = Math.max(0, Math.min(SPEC.vout, vin - vdo))
  const p = Math.max(0, vin - vout) * iout + vin * iq
  const tj = ta + p * SPEC.thetaJA
  return { vdo, iq, headroom, vout, p, tj }
}

const COPY = {
  zh: {
    absTitle: "输入电压 ≤ 极限参数 15 V",
    absFail: (vin: string) => `输入 ${vin} V 超过极限 15 V，芯片可能当场损坏。`,
    absPass: (vin: string, left: string) => `输入 ${vin} V，离极限还有 ${left} V。`,
    recTitle: "输入电压在推荐范围 4.75–12 V 内",
    recHigh: "超出推荐范围：芯片不一定坏，但手册不保证它的各项指标。",
    recLow: "低于推荐下限：手册不保证输出能稳在 3.3 V。",
    recOk: "在推荐范围内，电气特性表里的数字都算数。",
    dropTitle: (max: boolean) => `压差够不够（按${max ? "最大值" : "典型值"}）`,
    dropOk: (over: string, max: boolean, vdo: string, headroom: string) => `输入比 3.3 V 高 ${over} V，${max ? "最坏" : "典型"}压差 ${vdo} V，还剩 ${headroom} V 余量。`,
    dropFail: (need: string, out: string) => `需要至少 ${need} V 输入，输出只能跟到约 ${out} V。`,
    currentTitle: "输出电流 ≤ 推荐的 800 mA",
    currentLimit: (i: string) => `${i} 到了限流的最小值 0.9 A：有的芯片会开始限流，输出电压往下掉。按典型值 1.2 A 设计是在赌运气。`,
    currentHigh: (i: string) => `${i} 超出推荐范围，但还没到限流的最小值 0.9 A。`,
    currentOk: (i: string) => `${i}，在推荐范围内。`,
    tjTitle: "结温 ≤ 推荐的 125 °C",
    tj: (formula: React.ReactNode, verdict: string) => (
      <>
        {formula}。
        {verdict}
      </>
    ),
    tjFail: "超过极限参数里的 150 °C：会触发过热保护，甚至损坏。",
    tjWarn: "超出推荐范围，寿命缩短，离极限很近。",
    tjOk: (margin: string) => `余量 ${margin} °C。`,
    hidden: "按典型值算，压差和结温看着都够。但典型值不保证：切回「最大值」，同样的条件就不够了。设计要按最坏情况。",
    fails: (fails: number, warns: number) => `${fails} 项不通过${warns ? `，${warns} 项要注意` : ""}。这个设计不能用：降低输入电压、减小电流，或者换一颗更合适的稳压器。`,
    warns: (warns: number) => `没有硬伤，但 ${warns} 项超出了推荐范围。手册只在推荐范围内保证性能，量产前要留出余量。`,
    passMax: (margin: string | null) => `按最坏情况算，全部通过${margin ? `，不过结温只剩 ${margin} °C 余量，夏天机箱里会更热` : ""}。`,
    passTyp: "按典型值算全部通过。最好再切到「最大值」核对一遍。",
    title: "对着数据手册查设计",
    hint: "拖动设计条件，下面五项检查会实时更新。再把「按哪个值设计」切到典型值，比较一下。",
    part: "OW1117-3.3 低压差线性稳压器",
    madeUp: "教学用的虚构器件，参数仿照 AMS1117 这一类芯片",
    abs: {
      title: "极限参数（超过可能损坏）",
      head: ["参数", "最小", "最大"],
      rows: [
        ["输入电压 VIN", "", "15 V"],
        ["结温 TJ", "", "150 °C"],
        ["存储温度", "−65 °C", "150 °C"],
      ],
    },
    rec: {
      title: "推荐工作条件",
      head: ["参数", "最小", "最大"],
      rows: [
        ["输入电压 VIN", "4.75 V", "12 V"],
        ["输出电流 IOUT", "0", "800 mA"],
        ["结温 TJ", "−40 °C", "125 °C"],
      ],
    },
    elec: {
      title: "电气特性（TJ = 25 °C）",
      head: ["参数（条件）", "最小", "典型", "最大"],
      rows: [
        ["输出电压（10 mA）", "3.267 V", "3.300 V", "3.333 V"],
        ["压差（100 mA）", "", "1.00 V", "1.15 V"],
        ["压差（800 mA）", "", "1.10 V", "1.30 V"],
        ["静态电流", "", "5 mA", "10 mA"],
        ["限流", "0.9 A", "1.2 A", ""],
      ],
    },
    thermal: { title: "热特性", head: ["参数（条件）", "典型"], rows: [["热阻 θJA（SOT-223，标准测试板）", "90 °C/W"]] },
    vin: "输入电压 VIN",
    iout: "负载电流 IOUT",
    ta: "环境温度 TA",
    basis: "按哪个值设计",
    max: "最大值（最坏情况）",
    typ: "典型值",
    heat: "稳压器发热 P",
    tjReadout: "结温 TJ",
    headroom: "压差余量",
    dropoutUsed: (v: string) => `压差按 ${v} V 算`,
    status: { pass: "通过", warn: "注意", fail: "不通过" } satisfies Record<Status, string>,
  },
  en: {
    absTitle: "Input voltage ≤ 15 V absolute maximum",
    absFail: (vin: string) => `The ${vin} V input exceeds the 15 V absolute maximum. The chip may be destroyed on the spot.`,
    absPass: (vin: string, left: string) => `${vin} V input, ${left} V below the absolute maximum.`,
    recTitle: "Input voltage within the recommended 4.75–12 V",
    recHigh: "Above the recommended range: the chip won't necessarily fail, but the datasheet no longer guarantees any of its specs.",
    recLow: "Below the recommended minimum: the datasheet doesn't guarantee the output will hold at 3.3 V.",
    recOk: "Within the recommended range, so the numbers in the electrical characteristics table apply.",
    dropTitle: (max: boolean) => `Enough headroom for the dropout (${max ? "maximum" : "typical"} value)`,
    dropOk: (over: string, max: boolean, vdo: string, headroom: string) =>
      `The input is ${over} V above 3.3 V. With a ${max ? "worst-case" : "typical"} dropout of ${vdo} V, that leaves ${headroom} V of margin.`,
    dropFail: (need: string, out: string) => `It needs at least ${need} V in; the output can only follow to about ${out} V.`,
    currentTitle: "Output current ≤ the recommended 800 mA",
    currentLimit: (i: string) => `${i} has reached the 0.9 A minimum current limit: some chips will start limiting and the output voltage drops. Designing to the 1.2 A typical is a gamble.`,
    currentHigh: (i: string) => `${i} is above the recommended range, but still below the 0.9 A minimum current limit.`,
    currentOk: (i: string) => `${i}, within the recommended range.`,
    tjTitle: "Junction temperature ≤ the recommended 125 °C",
    tj: (formula: React.ReactNode, verdict: string) => (
      <>
        {formula}. {verdict}
      </>
    ),
    tjFail: "Above the 150 °C absolute maximum: thermal shutdown kicks in, and the chip may be damaged.",
    tjWarn: "Above the recommended range: a shorter life, and close to the limit.",
    tjOk: (margin: string) => `${margin} °C of margin.`,
    hidden: "On typical values, the dropout and the junction temperature both look fine. But typical values aren't guaranteed: switch back to “Maximum” and the same conditions fall short. Design for the worst case.",
    fails: (fails: number, warns: number) =>
      `${fails} ${fails === 1 ? "check fails" : "checks fail"}${warns ? ` and ${warns} ${warns === 1 ? "needs" : "need"} attention` : ""}. This design won't work: lower the input voltage, reduce the current, or pick a better-suited regulator.`,
    warns: (warns: number) =>
      `Nothing fatal, but ${warns} ${warns === 1 ? "check is" : "checks are"} outside the recommended range. The datasheet guarantees performance only within that range, so leave margin before production.`,
    passMax: (margin: string | null) => `Everything passes on worst-case values${margin ? `, but the junction has only ${margin} °C of margin left, and it gets hotter inside an enclosure in summer` : ""}.`,
    passTyp: "Everything passes on typical values. Switch to “Maximum” and check again to be sure.",
    title: "Check a design against the datasheet",
    hint: "Drag the design conditions and the five checks below update as you go. Then switch “Design to” to typical values and compare.",
    part: "OW1117-3.3 low-dropout linear regulator",
    madeUp: "A made-up part for teaching, with numbers modeled on the AMS1117 class of chips",
    abs: {
      title: "Absolute maximum ratings (beyond these it may be damaged)",
      head: ["Parameter", "Min", "Max"],
      rows: [
        ["Input voltage VIN", "", "15 V"],
        ["Junction temperature TJ", "", "150 °C"],
        ["Storage temperature", "−65 °C", "150 °C"],
      ],
    },
    rec: {
      title: "Recommended operating conditions",
      head: ["Parameter", "Min", "Max"],
      rows: [
        ["Input voltage VIN", "4.75 V", "12 V"],
        ["Output current IOUT", "0", "800 mA"],
        ["Junction temperature TJ", "−40 °C", "125 °C"],
      ],
    },
    elec: {
      title: "Electrical characteristics (TJ = 25 °C)",
      head: ["Parameter (condition)", "Min", "Typ", "Max"],
      rows: [
        ["Output voltage (10 mA)", "3.267 V", "3.300 V", "3.333 V"],
        ["Dropout (100 mA)", "", "1.00 V", "1.15 V"],
        ["Dropout (800 mA)", "", "1.10 V", "1.30 V"],
        ["Quiescent current", "", "5 mA", "10 mA"],
        ["Current limit", "0.9 A", "1.2 A", ""],
      ],
    },
    thermal: { title: "Thermal characteristics", head: ["Parameter (condition)", "Typ"], rows: [["Thermal resistance θJA (SOT-223, standard test board)", "90 °C/W"]] },
    vin: "Input voltage VIN",
    iout: "Load current IOUT",
    ta: "Ambient temperature TA",
    basis: "Design to",
    max: "Maximum (worst case)",
    typ: "Typical",
    heat: "Regulator dissipation P",
    tjReadout: "Junction temperature TJ",
    headroom: "Dropout headroom",
    dropoutUsed: (v: string) => `Using a ${v} V dropout`,
    status: { pass: "Pass", warn: "Caution", fail: "Fail" },
  },
}

const ROW = "border-t first:border-t-0"

/** Three design conditions against a teaching datasheet: absolute maximum, recommended range, dropout, current and junction temperature. */
export function DatasheetCheckLab() {
  const t = useCopy(COPY)
  const [vin, setVin] = React.useState(5)
  const [iout, setIout] = React.useState(0.5)
  const [ta, setTa] = React.useState(40)
  const [basis, setBasis] = React.useState<Basis>("max")

  const r = evaluate(vin, iout, ta, basis)
  const worst = evaluate(vin, iout, ta, "max")

  const checks: { title: string; status: Status; detail: React.ReactNode }[] = [
    {
      title: t.absTitle,
      status: vin > SPEC.absVinMax ? "fail" : "pass",
      detail: vin > SPEC.absVinMax ? t.absFail(fixed(vin, 1)) : t.absPass(fixed(vin, 1), fixed(SPEC.absVinMax - vin, 1)),
    },
    {
      title: t.recTitle,
      status: vin < SPEC.recVinMin || vin > SPEC.recVinMax ? "warn" : "pass",
      detail: vin > SPEC.recVinMax ? t.recHigh : vin < SPEC.recVinMin ? t.recLow : t.recOk,
    },
    {
      title: t.dropTitle(basis === "max"),
      status: r.headroom >= 0 ? "pass" : "fail",
      detail: r.headroom >= 0 ? t.dropOk(fixed(vin - SPEC.vout, 2), basis === "max", fixed(r.vdo, 2), fixed(r.headroom, 2)) : t.dropFail(fixed(SPEC.vout + r.vdo, 2), fixed(r.vout, 2)),
    },
    {
      title: t.currentTitle,
      status: iout >= SPEC.ilimMin ? "fail" : iout > SPEC.recIoutMax ? "warn" : "pass",
      detail: iout >= SPEC.ilimMin ? t.currentLimit(formatSI(iout, "A")) : iout > SPEC.recIoutMax ? t.currentHigh(formatSI(iout, "A")) : t.currentOk(formatSI(iout, "A")),
    },
    {
      title: t.tjTitle,
      status: r.tj > SPEC.absTjMax ? "fail" : r.tj > SPEC.recTjMax ? "warn" : "pass",
      detail: t.tj(
        <Tex>{String.raw`T_J = ${fixed(ta, 0)}\,{}^{\circ}\mathrm{C} + ${fixed(r.p, 2)}\,\mathrm{W} \times 90\,{}^{\circ}\mathrm{C/W} \approx ${fixed(r.tj, 0)}\,{}^{\circ}\mathrm{C}`}</Tex>,
        r.tj > SPEC.absTjMax ? t.tjFail : r.tj > SPEC.recTjMax ? t.tjWarn : t.tjOk(fixed(SPEC.recTjMax - r.tj, 0)),
      ),
    },
  ]

  const fails = checks.filter((c) => c.status === "fail").length
  const warns = checks.filter((c) => c.status === "warn").length
  const hidden = basis === "typ" && (worst.headroom < 0 || worst.tj > SPEC.recTjMax) && r.headroom >= 0 && r.tj <= SPEC.recTjMax
  const tone = fails ? "bad" : warns || hidden ? "warn" : "good"
  const note = hidden
    ? t.hidden
    : fails
      ? t.fails(fails, warns)
      : warns
        ? t.warns(warns)
        : basis === "max"
          ? t.passMax(r.tj > SPEC.recTjMax - 10 ? fixed(SPEC.recTjMax - r.tj, 0) : null)
          : t.passTyp

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setVin(5)
        setIout(0.5)
        setTa(40)
        setBasis("max")
      }}
    >
      <LabStage>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-body font-semibold">{t.part}</p>
          <p className="text-caption text-muted-foreground">{t.madeUp}</p>
        </div>
        <div className="grid gap-4 text-small @xl:grid-cols-2">
          <SpecTable {...t.abs} cols="minmax(0,1fr) auto auto" />
          <SpecTable {...t.rec} cols="minmax(0,1fr) auto auto" />
          <SpecTable {...t.elec} cols="minmax(0,1fr) auto auto auto" />
          <SpecTable {...t.thermal} cols="minmax(0,1fr) auto" />
        </div>
      </LabStage>
      <LabControls>
        <SliderField label={t.vin} value={vin} onChange={setVin} min={3} max={18} step={0.1} unit="V" color={trace.voltage} />
        <SliderField label={t.iout} value={iout} onChange={setIout} min={0} max={1.2} step={0.01} unit="A" color={trace.current} />
        <SliderField label={t.ta} value={ta} onChange={setTa} min={-40} max={85} step={1} format={(v) => `${fixed(v, 0)} °C`} />
        <ControlField label={t.basis}>
          <Segmented<Basis>
            aria-label={t.basis}
            size="sm"
            value={basis}
            onValueChange={setBasis}
            options={[
              { value: "max", label: t.max },
              { value: "typ", label: t.typ },
            ]}
          />
        </ControlField>
      </LabControls>
      <ul aria-live="polite" className="px-4 py-1">
        {checks.map((c) => (
          <li key={c.title} className={cn("flex gap-2.5 py-2", ROW)}>
            <StatusIcon status={c.status} />
            <div className="min-w-0 text-small">
              <p className="font-medium">
                {c.title}
                <span className={cn("ml-2 text-caption font-medium", STATUS[c.status])}>{t.status[c.status]}</span>
              </p>
              <p className="text-muted-foreground">{c.detail}</p>
            </div>
          </li>
        ))}
      </ul>
      <LabReadouts>
        <Readout label={t.heat} value={formatSI(r.p, "W")} color={trace.power} sub={<Tex>{String.raw`(V_{\mathrm{IN}} - V_{\mathrm{OUT}}) \times I_{\mathrm{OUT}} + V_{\mathrm{IN}} \times I_Q`}</Tex>} />
        <Readout label={t.tjReadout} value={`${fixed(r.tj, 0)} °C`} color={trace.power} />
        <Readout label={t.headroom} value={`${fixed(r.headroom, 2)} V`} sub={t.dropoutUsed(fixed(r.vdo, 2))} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}

/** Text colour of each status. */
const STATUS: Record<Status, string> = {
  pass: "text-success",
  warn: "text-warning",
  fail: "text-destructive",
}

function StatusIcon({ status }: { status: Status }) {
  const cls = cn("mt-0.5 size-4 shrink-0", STATUS[status])
  if (status === "pass") return <CircleCheck aria-hidden className={cls} />
  if (status === "warn") return <TriangleAlert aria-hidden className={cls} />
  return <CircleX aria-hidden className={cls} />
}

/** One block of the datasheet: a title and a small table whose first column wraps. */
function SpecTable({ title, head, rows, cols }: { title: string; head: string[]; rows: string[][]; cols: string }) {
  return (
    <section className="min-w-0">
      <p className="mb-1 text-caption font-medium text-muted-foreground">{title}</p>
      <div className="grid gap-x-3 rounded-md border bg-background px-2.5 py-1" style={{ gridTemplateColumns: cols }}>
        {head.map((h, i) => (
          <span key={`h${i}`} className={cn("py-1 text-caption text-faint-foreground", i > 0 && "text-right")}>
            {h}
          </span>
        ))}
        {rows.flatMap((row, ri) =>
          row.map((cell, ci) => (
            <span key={`${ri}-${ci}`} className={cn("tabular border-t py-1", ci > 0 && "text-right whitespace-nowrap")}>
              {cell}
            </span>
          )),
        )}
      </div>
    </section>
  )
}
