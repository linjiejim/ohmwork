import * as React from "react"
import { Link } from "react-router"
import { cn } from "@/lib/utils"
import { useCopy, useLocale, useLocalePath } from "@/i18n/react"
import {
  Battery, Capacitor, Chip, Diode, Ground, Junction, Lab, LabNote, LabReadouts, LabStage, Label, Led, Meter, Mosfet, Rail, Readout, Resistor, Schematic, Wire,
  fixed, formatSI, trace as color, useRevealLit,
} from "@/lab"
import { CELL, HOLDS, PROPOSED, PUMP, V33, blueLed, divider, lasts, pullUpMax, pumpAt, pumpStart, rail, redLed, riseTime, sag, trace } from "./review"

const LESSONS = [
  "/learn/power/linear-regulators",
  "/learn/design/design-flow",
  "/learn/basics/voltage-divider",
  "/learn/motors/dc-motor",
  "/learn/semiconductors/mosfet",
  "/learn/components/inductors",
  "/learn/semiconductors/leds-zeners",
  "/learn/mcu/i2c",
  "/learn/schematics/common-blocks",
  "/learn/design/pcb-basics",
]

const A = (v: number, digits = 3) => formatSI(v, "A", digits)
const naive = lasts({ ...PROPOSED, reg: "modern" }).days
const real = lasts(PROPOSED).days

interface Claim {
  text: string
  check: string
}

const COPY = {
  zh: {
    title: "逐条核对：自动浇花器",
    hint: "一份 AI 给的方案：一节 18650 供电，ESP32 每 10 分钟测一次土壤湿度，干了就开水泵。每条先判断站不站得住，再看算出来的结果。",
    circuit: "方案的原理图，数字对应下面的十条：锂电池经 AMS1117 给 ESP32 供电，经升压芯片给水泵供电，MOSFET 开关水泵",
    names: { reg: "AMS1117", boost: "升压 5 V", pump: "水泵", sensor: "湿度传感器", bat: "18650" },
    holds: "站得住",
    fails: "站不住",
    item: (n: number) => `第 ${n} 条`,
    right: "判断对了。",
    wrong: "再想想。",
    isHeld: "这条站得住。",
    isNot: "这条站不住。",
    lesson: "对应的课",
    judged: "已判断",
    correct: "判断对了",
    count: (n: number) => `${n} 条`,
    standing: "方案里站得住的",
    later: "全部判断完再看",
    start: "每一条都像是对的：型号真实，数字具体。选一条，图上会标出它说的是哪一处。",
    done: (n: number) => `十条里站得住的只有 ${n} 条。错的那些没有一个是瞎编的，都是漏了一个前提：压差、静态电流、起动电流、阈值的上限、LED 的压降、上升时间、线宽。`,
    claims: [
      {
        text: "锂电池经 AMS1117-3.3 稳压到 3.3 V，给 ESP32 供电。",
        check: `AMS1117 的输入要比输出高约 1.1 V，也就是至少 ${fixed(V33 + 1.1, 1)} V。电池充满才 4.2 V，这时只有 ${fixed(rail(CELL.full, "ams1117"), 1)} V；用到一半（3.7 V）只剩 ${fixed(rail(CELL.mid, "ams1117"), 1)} V，ESP32 一发 Wi-Fi 就重启。换压差 0.2 V 左右的 LDO。`,
      },
      {
        text: "ESP32 每 10 分钟醒来 3 秒（平均 120 mA），其余时间深度睡眠 10 μA，每天浇水 1 分钟，2600 mAh 能用四个月。",
        check: `醒着和浇水那两部分算得没错，单看它们是 ${Math.round(naive)} 天。漏的是稳压器自己：AMS1117 的静态电流约 5 mA，睡觉时也在流，一天就是 120 mAh。实际只有 ${Math.round(real)} 天。`,
      },
      {
        text: "两只 100 kΩ 电阻分压测电池电压，满电时给 ADC 2.1 V，分压点并一只 100 nF 电容。",
        check: `4.2 × 100 / 200 = ${fixed(divider.out, 1)} V，在 ESP32 的 ADC 量程（到 2.45 V）以内。一直流着的电流只有 ${A(divider.amps, 2)}，一天约 0.5 mAh。电阻大，采样时由那只电容供电，也想到了。`,
      },
      {
        text: "5 V 水泵工作电流 0.25 A，升压芯片选输出 0.5 A 的，留了一倍余量。",
        check: `水泵线圈 ${PUMP.ohms} Ω，起动那一下没有反电动势，电流是 5 ÷ 4 = ${fixed(pumpStart, 2)} A。0.5 A 的升压芯片会过流保护，水泵抖一下就停，然后再试、再停。要按 1.25 A 选，或者用 PWM 缓起动。`,
      },
      {
        text: "用 IRFZ44N 做低边开关，ESP32 引脚 3.3 V 直接驱动栅极，它能过几十安，驱动水泵绰绰有余。",
        check: `几十安是栅极 10 V 时的事。手册给的阈值是 2–4 V，而且那只是刚开始导通（250 μA）。3.3 V 驱动时，碰上阈值 2 V 的能流过 ${A(pumpAt(2))}，碰上 4 V 的是 ${A(pumpAt(4))}。换手册里写了 2.5 V 或 4.5 V 导通电阻的逻辑电平管，比如 AO3400。`,
      },
      {
        text: "水泵两端反向并联一只 1N5819，阴极接 5 V。",
        check: "水泵的线圈是电感，关断时要给电流一条路。阴极朝正极，平时不导通，关断时续流，方向对。1N5819 能过 1 A，水泵才 0.25 A，也够。",
      },
      {
        text: "状态灯用蓝色 LED 串 330 Ω 接在 3.3 V 引脚上，电流约 10 mA，白天也看得清。",
        check: `蓝光 LED 自己就要 2.7–3 V，3.3 V 里只剩零点几伏给电阻，电流只有 ${A(blueLed, 2)}，很暗，而且每只差别很大。10 mA 是把压降忘了算出来的：3.3 ÷ 330。换成红色是 ${A(redLed, 2)}，够亮。`,
      },
      {
        text: "湿度传感器走 I²C，400 kHz；为了省电，两只上拉电阻都用 100 kΩ。",
        check: `线和引脚的电容按 100 pF 算，上升时间 0.8473 × 100 kΩ × 100 pF ≈ ${formatSI(riseTime(100e3), "s", 2)}，400 kHz 的上限是 300 ns，慢了 ${Math.round(riseTime(100e3) / 300e-9)} 倍，读出来全是错的。电阻要小于 ${formatSI(pullUpMax, "Ω", 2)}，用 2.2 kΩ；几秒才读一次，上拉根本费不了多少电。`,
      },
      {
        text: "ESP32 的 3.3 V 引脚旁放 10 μF 和 100 nF 各一只，紧贴引脚。",
        check: `发 Wi-Fi 时电流会突然跳到 240 mA。稳压器反应过来之前按 1 μs 算，10 μF 只掉 ${formatSI(sag(10e-6), "V", 2)}；光靠 100 nF 会掉 ${formatSI(sag(100e-9), "V", 2)}。大小搭配，位置也对。`,
      },
      {
        text: "PCB 用 1 oz 铜，全板走线统一 0.2 mm，水泵那条也一样，整齐好布。",
        check: `信号线 0.2 mm 没问题。水泵那条要扛 ${fixed(pumpStart, 2)} A，按温升 10 °C 要 ${fixed(trace.need, 1)} mm；画成 0.2 mm，水泵卡住时温升约 ${Math.round(trace.rise)} °C。电源线单独算，画宽或者直接铺铜。`,
      },
    ] as Claim[],
  },
  en: {
    title: "Claim by claim: a plant waterer",
    hint: "A design from an AI: one 18650 cell, an ESP32 that checks the soil every 10 minutes and runs a pump when it's dry. Judge each claim first, then see what the sums say.",
    circuit: "The proposed schematic, numbered like the ten claims below: a lithium cell feeds an ESP32 through an AMS1117 and a pump through a boost converter, with a MOSFET switching the pump",
    names: { reg: "AMS1117", boost: "Boost 5 V", pump: "Pump", sensor: "Soil sensor", bat: "18650" },
    holds: "Holds up",
    fails: "Doesn't",
    item: (n: number) => `Claim ${n}`,
    right: "Right.",
    wrong: "Think again.",
    isHeld: "This one holds up.",
    isNot: "This one doesn't.",
    lesson: "The lesson",
    judged: "Judged",
    correct: "Judged right",
    count: (n: number) => String(n),
    standing: "Claims that hold up",
    later: "Judge them all first",
    start: "Every one sounds right: real part numbers, exact figures. Pick one and the drawing marks the part it's about.",
    done: (n: number) => `Only ${n} of the ten hold up. None of the others is made up; each leaves out one condition: dropout, quiescent current, starting current, the top of the threshold range, the LED's own voltage, rise time, trace width.`,
    claims: [
      {
        text: "The lithium cell feeds the ESP32 through an AMS1117-3.3, regulated to 3.3 V.",
        check: `An AMS1117 needs its input about 1.1 V above its output, so at least ${fixed(V33 + 1.1, 1)} V. A full cell gives 4.2 V and leaves ${fixed(rail(CELL.full, "ams1117"), 1)} V; at the halfway point (3.7 V) only ${fixed(rail(CELL.mid, "ams1117"), 1)} V is left, and the ESP32 restarts as soon as it uses Wi-Fi. Use an LDO with a dropout around 0.2 V.`,
      },
      {
        text: "The ESP32 wakes for 3 seconds every 10 minutes (120 mA on average), spends the rest in deep sleep at 10 μA, and waters for 1 minute a day. 2600 mAh lasts four months.",
        check: `The waking and watering parts are right; on their own they give ${Math.round(naive)} days. What's missing is the regulator itself: an AMS1117 takes about 5 mA of quiescent current, asleep or not, which is 120 mAh a day. It really lasts ${Math.round(real)} days.`,
      },
      {
        text: "Two 100 kΩ resistors divide the battery voltage, giving the ADC 2.1 V when full, with 100 nF across the lower one.",
        check: `4.2 × 100 / 200 = ${fixed(divider.out, 1)} V, within the ESP32's ADC range (up to 2.45 V). The divider draws only ${A(divider.amps, 2)} all the time, about 0.5 mAh a day. The resistors are large, but the capacitor feeds the ADC while it samples, so that's covered too.`,
      },
      {
        text: "The 5 V pump runs at 0.25 A, so a boost converter rated 0.5 A leaves double the margin.",
        check: `The pump's winding is ${PUMP.ohms} Ω. At the instant it starts there is no back-EMF, so it draws 5 ÷ 4 = ${fixed(pumpStart, 2)} A. A 0.5 A boost converter trips its protection; the pump twitches, stops, tries again and stops again. Size it for 1.25 A, or ramp up with PWM.`,
      },
      {
        text: "An IRFZ44N switches the pump on the low side, its gate driven straight from a 3.3 V ESP32 pin. It handles tens of amperes, far more than the pump needs.",
        check: `Tens of amperes is with 10 V on the gate. The datasheet puts the threshold at 2–4 V, and that is only where it begins to conduct (250 μA). At 3.3 V, one with a 2 V threshold passes ${A(pumpAt(2))} and one at 4 V passes ${A(pumpAt(4))}. Use a logic-level part whose datasheet gives an on-resistance at 2.5 V or 4.5 V, such as the AO3400.`,
      },
      {
        text: "A 1N5819 sits across the pump in reverse, its cathode to 5 V.",
        check: "The pump's winding is an inductor, and its current needs a path at switch-off. With the cathode to the positive side the diode normally blocks and then takes over: the right way round. It carries 1 A and the pump draws 0.25 A, so it's big enough.",
      },
      {
        text: "The status light is a blue LED with 330 Ω on a 3.3 V pin: about 10 mA, easy to see in daylight.",
        check: `A blue LED takes 2.7–3 V for itself, leaving only a few tenths of a volt for the resistor. The current is just ${A(blueLed, 2)}: dim, and different from one LED to the next. The 10 mA comes from forgetting that voltage: 3.3 ÷ 330. A red one gives ${A(redLed, 2)}, bright enough.`,
      },
      {
        text: "The soil sensor uses I²C at 400 kHz. To save power, both pull-ups are 100 kΩ.",
        check: `With 100 pF of wiring and pins, the rise time is 0.8473 × 100 kΩ × 100 pF ≈ ${formatSI(riseTime(100e3), "s", 2)}. The limit at 400 kHz is 300 ns, so it's ${Math.round(riseTime(100e3) / 300e-9)} times too slow and every reading is wrong. The resistor must be below ${formatSI(pullUpMax, "Ω", 2)}; use 2.2 kΩ. The bus is active so rarely that the pull-ups cost next to nothing.`,
      },
      {
        text: "The ESP32's 3.3 V pin gets 10 μF and 100 nF, placed right beside it.",
        check: `When Wi-Fi transmits, the current jumps to 240 mA. If the regulator needs 1 μs to respond, 10 μF sags by only ${formatSI(sag(10e-6), "V", 2)}; 100 nF alone would sag by ${formatSI(sag(100e-9), "V", 2)}. A large one and a small one, in the right place.`,
      },
      {
        text: "The PCB uses 1 oz copper with 0.2 mm traces throughout, the pump's included. Neat and easy to route.",
        check: `0.2 mm is fine for signals. The pump's trace has to carry ${fixed(pumpStart, 2)} A, which takes ${fixed(trace.need, 1)} mm for a 10 °C rise; at 0.2 mm it warms by about ${Math.round(trace.rise)} °C when the pump jams. Work out power traces separately and make them wide, or pour copper.`,
      },
    ] as Claim[],
  },
}

/** The proposal's schematic. `at` is the claim being looked at: its parts are drawn in the second colour. */
function Proposal({ at, names, label }: { at: number | null; names: (typeof COPY)["zh"]["names"]; label: string }) {
  const lit = useRevealLit<SVGGElement>(at)
  const g = (i: number, children: React.ReactNode) => (
    <g data-lit={at === i || undefined} style={at === i ? { color: color.second, strokeWidth: 2.4 } : undefined} stroke="currentColor">
      {children}
    </g>
  )
  const badge = (i: number, x: number, y: number) => (
    <g key={i} data-lit={at === i || undefined}>
      <circle cx={x} cy={y} r={9.5} fill={at === i ? color.second : "var(--background)"} stroke={at === i ? color.second : "var(--muted-foreground)"} strokeWidth={1.25} />
      <Label x={x} y={y + 4.5} size={12} weight={600} color={at === i ? "var(--background)" : undefined}>
        {i + 1}
      </Label>
    </g>
  )
  return (
    /*
     * Battery (34, 180) vertical. BAT rail y = 34 to the boost converter (400, 34); the regulator (124, 74) hangs off it.
     * 3.3 V runs y = 74 to the ESP32 (262, 170), 100 × 116. Divider x = 96: 100 kΩ (96, 156), (96, 236), node y = 196 → ADC.
     * Pump (478, 92) vertical, diode (516, 92); MOSFET (464, 170) drain (478, 140) source (478, 200). LED branch x = 390.
     * I²C out of the bottom to the sensor (262, 316), pull-ups at y = 262.
     */
    <Schematic width={548} height={352} label={label} minScale={0.95}>
      <g ref={lit}>
        <Wire points={[[34, 150], [34, 34], [352, 34]]} />
        <Wire points={[[34, 74], [76, 74]]} />
        <Junction x={34} y={74} />
        <Wire points={[[34, 116], [96, 116], [96, 126]]} />
        <Junction x={34} y={116} />
        {g(1, <Battery x={34} y={180} rot={90} />)}
        <Label x={46} y={150} anchor="start" muted>
          {names.bat}
        </Label>
        <Ground x={34} y={210} />
        {g(0, <Chip x={124} y={74} w={68} h={32} left={["IN"]} right={["OUT"]} label="" color={at === 0 ? color.second : undefined} />)}
        <Label x={124} y={108} size={12}>
          {names.reg}
        </Label>
        <Wire points={[[172, 74], [262, 74], [262, 98]]} />
        <Label x={256} y={66} color={color.voltage}>
          3.3 V
        </Label>
        {g(8, <Capacitor x={192} y={104} rot={90} />)}
        <Junction x={192} y={74} />
        <Ground x={192} y={134} />
        <Chip x={262} y={170} w={100} h={116} top={["3V3"]} left={["", "ADC"]} right={["IO4", "IO5"]} bottom={["SDA", "SCL"]} pitch={48} label="ESP32" />
        {g(
          2,
          <>
            <Resistor x={96} y={156} rot={90} />
            <Wire points={[[96, 186], [96, 206]]} />
            <Resistor x={96} y={236} rot={90} />
            <Wire points={[[96, 194], [198, 194]]} />
            <Capacitor x={132} y={224} rot={90} />
            <Junction x={96} y={194} />
            <Junction x={132} y={194} />
          </>,
        )}
        <Label x={112} y={160} anchor="start" muted>
          100 kΩ
        </Label>
        <Label x={82} y={246} anchor="end" muted>
          100 kΩ
        </Label>
        <Ground x={96} y={266} />
        <Ground x={132} y={254} />
        {g(3, <Chip x={400} y={34} w={68} h={32} left={["IN"]} right={["OUT"]} label="" color={at === 3 ? color.second : undefined} />)}
        <Label x={400} y={68} size={12}>
          {names.boost}
        </Label>
        {g(9, <Wire points={[[448, 34], [478, 34], [478, 62]]} />)}
        <Meter x={478} y={92} rot={90} letter="M" />
        <Label x={458} y={97} anchor="end">
          {names.pump}
        </Label>
        {g(9, <Wire points={[[478, 122], [478, 140]]} />)}
        {g(
          5,
          <>
            <Wire points={[[478, 48], [516, 48], [516, 62]]} />
            <Diode variant="schottky" x={516} y={92} rot={270} />
            <Wire points={[[516, 122], [516, 130], [478, 130]]} />
          </>,
        )}
        <Junction x={478} y={48} />
        <Junction x={478} y={130} />
        {g(
          4,
          <>
            <Mosfet x={464} y={170} />
            <Wire points={[[326, 146], [410, 146], [410, 170], [434, 170]]} />
          </>,
        )}
        <Ground x={478} y={200} />
        <Label x={496} y={188} anchor="start" size={12}>
          IRFZ44N
        </Label>
        {g(
          6,
          <>
            <Wire points={[[326, 194], [390, 194], [390, 206]]} />
            <Resistor x={390} y={236} rot={90} />
            <Led x={390} y={296} rot={90} color="blue" brightness={0.1} />
          </>,
        )}
        <Label x={408} y={240} anchor="start" muted>
          330 Ω
        </Label>
        <Ground x={390} y={326} />
        {g(
          7,
          <>
            <Wire points={[[238, 242], [238, 300]]} />
            <Wire points={[[286, 242], [286, 300]]} />
            <Wire points={[[214, 262], [238, 262]]} />
            <Wire points={[[286, 262], [292, 262]]} />
            <Resistor x={184} y={262} />
            <Resistor x={322} y={262} />
          </>,
        )}
        <Rail x={154} y={262} />
        <Rail x={352} y={262} />
        <Junction x={238} y={262} />
        <Junction x={286} y={262} />
        <Label x={184} y={284} muted>
          100 kΩ
        </Label>
        <Label x={326} y={284} muted>
          100 kΩ
        </Label>
        <Chip x={262} y={316} w={104} h={32} label={names.sensor} />
        {[
          [124, 46],
          [12, 180],
          [72, 196],
          [350, 54],
          [446, 146],
          [534, 92],
          [366, 298],
          [262, 262],
          [168, 104],
          [496, 34],
        ].map(([x, y], i) => badge(i, x, y))}
      </g>
    </Schematic>
  )
}

/** Judge ten claims about a circuit, one by one, and see each checked with the course's own sums. */
export function ReviewLab() {
  const t = useCopy(COPY)
  const locale = useLocale()
  const path = useLocalePath()
  const [verdicts, setVerdicts] = React.useState<(boolean | null)[]>(() => HOLDS.map(() => null))
  const [at, setAt] = React.useState<number | null>(null)
  const judged = verdicts.filter((v) => v != null).length
  const right = verdicts.filter((v, i) => v === HOLDS[i]).length
  const standing = HOLDS.filter(Boolean).length
  const done = judged === HOLDS.length

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setVerdicts(HOLDS.map(() => null))
        setAt(null)
      }}
    >
      <LabStage>
        <Proposal at={at} names={t.names} label={t.circuit} />
      </LabStage>
      <ol className="divide-y">
        {t.claims.map((c, i) => {
          const v = verdicts[i]
          const ok = v === HOLDS[i]
          return (
            <li key={i} className={cn("px-4 py-3 text-small", at === i && "bg-sunken")}>
              <div className="flex gap-2">
                <span className="tabular w-5 shrink-0 text-muted-foreground">{i + 1}.</span>
                <span className="min-w-0 flex-1">{c.text}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2 pl-7" role="group" aria-label={t.item(i + 1)}>
                {[true, false].map((holds) => (
                  <button
                    key={String(holds)}
                    type="button"
                    aria-pressed={v === holds}
                    onClick={() => {
                      setAt(i)
                      setVerdicts((p) => p.map((x, k) => (k === i ? holds : x)))
                    }}
                    className={cn(
                      "min-h-8 rounded-md border px-3 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      v === holds ? (ok ? "border-success bg-success-subtle" : "border-destructive bg-destructive-subtle") : "hover:bg-accent",
                    )}
                  >
                    {holds ? t.holds : t.fails}
                  </button>
                ))}
              </div>
              {v != null && (
                <p className="mt-2 pl-7 text-muted-foreground" aria-live="polite">
                  <span className={cn("font-medium", ok ? "text-success" : "text-destructive")}>{ok ? t.right : t.wrong}</span>
                  {locale === "en" && " "}
                  {ok && (
                    <>
                      <span className="text-foreground">{HOLDS[i] ? t.isHeld : t.isNot}</span>
                      {locale === "en" && " "}
                      {c.check}{" "}
                    </>
                  )}
                  <Link to={path(LESSONS[i])} className="whitespace-nowrap text-foreground underline underline-offset-2">
                    {t.lesson}
                  </Link>
                </p>
              )}
            </li>
          )
        })}
      </ol>
      <LabReadouts>
        <Readout label={t.judged} value={`${judged} / ${HOLDS.length}`} />
        <Readout label={t.correct} value={t.count(right)} color={color.good} />
        <Readout label={t.standing} value={done ? `${standing} / ${HOLDS.length}` : t.later} />
      </LabReadouts>
      <LabNote tone={done ? (right === HOLDS.length ? "good" : "warn") : "neutral"}>{done ? t.done(standing) : t.start}</LabNote>
    </Lab>
  )
}
