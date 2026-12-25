import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Button, Coil, Contact, ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Readout, Schematic, Segmented, trace } from "@/lab"

/*
 * Five control parts, each as it looks from the front and as it is drawn, moving together. The drawings are the
 * usual shapes, not one make. Terminal numbers follow the common rule (EN 50005): the last digit 1–2 is normally
 * closed, 3–4 normally open; a contactor's main contacts are 1/L1–2/T1, 3/L2–4/T2, 5/L3–6/T3, a coil A1–A2.
 */
type Part = "QS" | "SB" | "SQ" | "KA" | "KM"
const PARTS: Part[] = ["QS", "SB", "SQ", "KA", "KM"]

/** Every contact a part has: its terminals, whether it is closed at rest, and what kind of blade the symbol gets. */
const CONTACTS: Record<Part, { a: string; b: string; nc?: boolean; by?: "button" | "limit" | "knife" | "main" }[]> = {
  QS: [
    { a: "L", b: "L′", by: "knife" },
    { a: "N", b: "N′", by: "knife" },
  ],
  SB: [
    { a: "11", b: "12", nc: true, by: "button" },
    { a: "23", b: "24", by: "button" },
  ],
  SQ: [
    { a: "11", b: "12", nc: true, by: "limit" },
    { a: "23", b: "24", by: "limit" },
  ],
  KA: [
    { a: "11", b: "12", nc: true },
    { a: "23", b: "24" },
    { a: "33", b: "34" },
  ],
  KM: [
    { a: "1/L1", b: "2/T1", by: "main" },
    { a: "3/L2", b: "4/T2", by: "main" },
    { a: "5/L3", b: "6/T3", by: "main" },
    { a: "13", b: "14" },
  ],
}
/** Moved by a coil rather than by hand or by a machine. */
const COILED = (p: Part) => p === "KA" || p === "KM"

const COPY = {
  zh: {
    title: "认实物，认符号",
    hint: "先挑一个元件，再让它动作：看实物上哪里在动，右边符号上的触点怎么跟着变。",
    picture: (name: string) => `${name}的外形示意图`,
    symbol: (name: string) => `${name}在图纸上的符号，标着接线端子号`,
    part: "元件",
    names: { QS: "刀开关", SB: "按钮", SQ: "行程开关", KA: "中间继电器", KM: "交流接触器" } as Record<Part, string>,
    act: { QS: ["合闸", "拉闸"], SB: ["按下", "松开"], SQ: ["压下滚轮", "松开滚轮"], KA: ["线圈通电", "线圈断电"], KM: ["线圈通电", "线圈断电"] } as Record<Part, [string, string]>,
    state: "动作",
    code: "图纸代号",
    closed: "接通的触点",
    none: "都断开",
    real: "实物",
    drawn: "符号",
    rest: {
      QS: "拉开时刀片离开了静触点，看得见断口，这正是它的用处：检修的人抬头就能确认断电了。它不灭弧，要先停掉负载再拉。",
      SB: "没人按时，11–12 接通，23–24 断开。一只按钮常带这样一常闭一常开两对，接哪一对由你选：停止接常闭，启动接常开。",
      SQ: "滚轮没被压着。里面和按钮一模一样，也是一常闭一常开，只是按它的不是手，是机器上的挡块。",
      KA: "线圈没电，弹簧把衔铁顶着。触点又小又多，只用来传信号，不直接带电机。",
      KM: "线圈没电，三对主触点都断开。上面一排 1、3、5 进电，下面一排 2、4、6 接电机；旁边小一号的 13–14 是辅助触点。",
    } as Record<Part, string>,
    done: {
      QS: "合上了，两把刀同时插进静触点，火线和零线一起通。",
      SB: "按着的时候两对触点一起换：11–12 先断，23–24 再通。手一松，弹簧把它推回去。",
      SQ: "挡块压下滚轮，触点换过来。用常闭那一对去断开电路，机器就停在这里。",
      KA: "线圈一通电，衔铁带着几对触点一起换。一个信号进来，变成好几路出去，这就是「中间」的意思。",
      KM: "线圈吸合，三对主触点和辅助触点同时闭合。主触点接通电机的三相，13–14 拿去做自保持。",
    } as Record<Part, string>,
  },
  en: {
    title: "The part and its symbol",
    hint: "Pick a part, then make it move: see what moves on the real thing and how the contacts in its symbol follow.",
    picture: (name: string) => `What a ${name.toLowerCase()} looks like, in outline`,
    symbol: (name: string) => `The symbol of a ${name.toLowerCase()}, with its terminal numbers`,
    part: "Part",
    names: { QS: "Knife switch", SB: "Pushbutton", SQ: "Limit switch", KA: "Control relay", KM: "Contactor" } as Record<Part, string>,
    act: { QS: ["Close it", "Open it"], SB: ["Press", "Release"], SQ: ["Push the roller", "Let go"], KA: ["Power the coil", "Cut the coil"], KM: ["Power the coil", "Cut the coil"] } as Record<Part, [string, string]>,
    state: "Action",
    code: "Letters",
    closed: "Closed contacts",
    none: "None",
    real: "The part",
    drawn: "The symbol",
    rest: {
      QS: "Open, the blades stand clear of the fixed contacts and you can see the gap. That is the point of it: whoever repairs the machine can look up and see that the power is off. It can't quench an arc, so stop the load first.",
      SB: "With nobody pressing, 11–12 is closed and 23–24 is open. One button often carries a pair like this, and you choose: Stop uses the normally closed one, Start the normally open one.",
      SQ: "Nothing is on the roller. Inside it is just like the button, one normally closed and one normally open contact, only a stop on the machine pushes it instead of a finger.",
      KA: "The coil is off and a spring holds the armature away. The contacts are small and many. They pass signals on and don't drive motors.",
      KM: "The coil is off and all three main contacts are open. Power comes in on 1, 3 and 5 along the top; the motor goes on 2, 4 and 6 below. The smaller 13–14 at the side is the auxiliary contact.",
    },
    done: {
      QS: "Closed: both blades slide into their fixed contacts together, so live and neutral connect at the same time.",
      SB: "While you hold it both contacts change over: 11–12 opens first, then 23–24 closes. Let go and a spring pushes it back.",
      SQ: "The stop has pushed the roller and the contacts change over. Break the circuit with the normally closed one, and the machine stops here.",
      KA: "With the coil on, the armature carries all the contacts across together. One signal comes in and several go out, which is what “interposing” means.",
      KM: "The coil pulls in, and the three main contacts and the auxiliary close together. The main contacts feed the motor's three phases, and 13–14 goes to the seal-in branch.",
    },
  },
}

const GREY = "var(--muted-foreground)"
const PAPER = "var(--background)"

/** The part from the front, in a 200 × 210 frame. `on`: pressed, closed, or pulled in. */
function Picture({ part, on }: { part: Part; on: boolean }) {
  const screw = (x: number, y: number, name?: string, below?: boolean) => (
    <g key={`${x} ${y}`}>
      <circle cx={x} cy={y} r={6} fill={PAPER} />
      <path d={`M${x - 3.5} ${y - 3.5}l7 7`} />
      {name && (
        <Label x={x} y={below ? y + 20 : y - 11} size={12} muted>
          {name}
        </Label>
      )}
    </g>
  )
  switch (part) {
    case "QS":
      // a two-pole knife switch: fixed contacts above, hinges below, the blades joined by the handle
      return (
        <>
          <rect x={46} y={24} width={108} height={166} rx={6} fill={PAPER} />
          {[76, 124].map((x) => (
            <g key={x}>
              <path d={`M${x - 7} 72V54H${x + 7}V72`} strokeWidth={2.5} />
              {screw(x, 42)}
              <circle cx={x} cy={136} r={4.5} fill={GREY} />
              {screw(x, 172)}
              {/* seen from the front, an open blade leans out towards you: drawn shorter, and clear of the jaw */}
              <path d={`M${x} 136V${on ? 60 : 98}`} stroke={trace.voltage} strokeWidth={7} strokeLinecap="butt" />
            </g>
          ))}
          <rect x={70} y={on ? 84 : 104} width={60} height={11} rx={4} fill="var(--foreground)" />
          <rect x={92} y={on ? 90 : 110} width={16} height={on ? 26 : 36} rx={5} fill="var(--foreground)" />
        </>
      )
    case "SB":
      // side view: cap, panel, contact block; the cap travels 10
      return (
        <>
          <rect x={64} y={on ? 42 : 30} width={72} height={26} rx={7} fill={trace.good} fillOpacity={0.8} />
          <path d={`M84 ${on ? 68 : 56}V84M116 ${on ? 68 : 56}V84`} />
          <rect x={30} y={74} width={140} height={10} fill={GREY} fillOpacity={0.35} />
          <rect x={58} y={84} width={84} height={24} rx={3} fill={PAPER} />
          <rect x={46} y={108} width={108} height={70} rx={5} fill={PAPER} />
          {screw(66, 130, undefined)}
          {screw(134, 130, undefined)}
          {screw(66, 160)}
          {screw(134, 160)}
          <Label x={77} y={134} size={12} anchor="start" muted>
            11
          </Label>
          <Label x={123} y={134} size={12} anchor="end" muted>
            12
          </Label>
          <Label x={77} y={164} size={12} anchor="start" muted>
            23
          </Label>
          <Label x={123} y={164} size={12} anchor="end" muted>
            24
          </Label>
        </>
      )
    case "SQ":
      // a roller-lever limit switch; a stop on the machine slides in from the right and turns the lever
      return (
        <>
          <rect x={58} y={86} width={64} height={96} rx={7} fill={PAPER} />
          <rect x={70} y={70} width={40} height={16} rx={3} fill={PAPER} />
          <g transform={`rotate(${on ? -34 : 0} 90 78)`}>
            <path d="M90 78V34" strokeWidth={6} />
            <circle cx={90} cy={30} r={11} fill={PAPER} strokeWidth={3} />
            <circle cx={90} cy={30} r={2.5} fill="currentColor" stroke="none" />
          </g>
          <circle cx={90} cy={78} r={5} fill={GREY} />
          <path d={`M${on ? 76 : 132} 34L${on ? 92 : 148} 20H${on ? 176 : 190}V46H${on ? 92 : 148}Z`} fill={trace.voltage} fillOpacity={0.35} />
          {screw(76, 112)}
          {screw(104, 112)}
          {screw(76, 150)}
          {screw(104, 150)}
          <Label x={76} y={134} size={12} muted>
            11
          </Label>
          <Label x={104} y={134} size={12} muted>
            12
          </Label>
          <Label x={76} y={173} size={12} muted>
            23
          </Label>
          <Label x={104} y={173} size={12} muted>
            24
          </Label>
        </>
      )
    case "KA":
      // a plug-in relay in its clear case: coil on the left, armature and contact springs on the right
      return (
        <>
          <rect x={48} y={26} width={104} height={122} rx={5} fill={PAPER} />
          <rect x={60} y={74} width={34} height={56} rx={3} fill={on ? trace.current : GREY} fillOpacity={on ? 0.55 : 0.2} />
          {[84, 92, 100, 108, 116].map((y) => (
            <path key={y} d={`M60 ${y}h34`} strokeWidth={1} />
          ))}
          <path d={`M58 ${on ? 70 : 60}L112 ${on ? 66 : 64}`} strokeWidth={5} />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${118 + i * 11} 0)`}>
              <path d={`M0 130V92L${on ? 5 : -1} 62`} stroke={trace.voltage} strokeWidth={2.5} />
            </g>
          ))}
          <rect x={40} y={148} width={120} height={36} rx={4} fill={PAPER} />
          {[56, 78, 100, 122, 144].map((x) => screw(x, 166))}
          <circle cx={136} cy={42} r={5} fill={on ? trace.good : PAPER} />
        </>
      )
    default:
      // a three-pole contactor: line terminals on top, load terminals below, coil terminals and the auxiliary at the side
      return (
        <>
          <rect x={14} y={24} width={172} height={160} rx={6} fill={PAPER} />
          <path d="M14 74H186M14 132H186" />
          {[38, 78, 118].map((x, i) => (
            <g key={x}>
              {screw(x, 60, ["1/L1", "3/L2", "5/L3"][i])}
              {screw(x, 146, ["2/T1", "4/T2", "6/T3"][i], true)}
            </g>
          ))}
          {screw(158, 60, "13")}
          {screw(158, 146, "14", true)}
          <rect x={64} y={86} width={62} height={34} rx={4} fill={on ? trace.current : GREY} fillOpacity={on ? 0.45 : 0.18} />
          <rect x={82} y={on ? 97 : 92} width={26} height={12} rx={2} fill="var(--foreground)" />
          <Label x={26} y={98} size={12} anchor="start" muted>
            A1
          </Label>
          <Label x={26} y={116} size={12} anchor="start" muted>
            A2
          </Label>
        </>
      )
  }
}

/** One part, twice: what it looks like and how it is drawn, moved by the same button. */
export function ControlPartsLab() {
  const t = useCopy(COPY)
  const [part, setPart] = React.useState<Part>("KM")
  const [on, setOn] = React.useState(false)
  const contacts = CONTACTS[part]
  const coiled = COILED(part)
  const live = contacts.filter((c) => (c.nc ? !on : on))
  const rows = contacts.length + (coiled ? 1 : 0)
  // the symbol column is centred: rows 42 apart (buttons and handles stand 25 above their line)
  const gap = part === "KM" ? 38 : 46
  const top = 108 - ((rows - 1) * gap) / 2 + 6

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setPart("KM")
        setOn(false)
      }}
    >
      <LabStage>
        <div className="flex flex-wrap items-start justify-center gap-x-10 gap-y-3">
          <div>
            <p className="mb-1 text-center text-caption text-muted-foreground">{t.real}</p>
            <Schematic width={200} height={210} minScale={1} label={t.picture(t.names[part])}>
              <Picture part={part} on={on} />
            </Schematic>
          </div>
          <div>
            <p className="mb-1 text-center text-caption text-muted-foreground">{t.drawn}</p>
            <Schematic width={220} height={210} minScale={1} label={t.symbol(t.names[part])}>
              {coiled && (
                <g style={on ? { color: trace.current, strokeWidth: 2.5 } : undefined}>
                  <Coil x={110} y={top} />
                  <Label x={74} y={top + 4.5} anchor="end" size={12} muted>
                    A1
                  </Label>
                  <Label x={146} y={top + 4.5} anchor="start" size={12} muted>
                    A2
                  </Label>
                </g>
              )}
              {contacts.map((c, i) => {
                const y = top + (i + (coiled ? 1 : 0)) * gap
                const closed = c.nc ? !on : on
                return (
                  <g key={c.a}>
                    <g style={closed ? { color: trace.voltage } : undefined}>
                      <Contact x={110} y={y} type={c.nc ? "nc" : "no"} by={c.by} actuated={on} />
                    </g>
                    <Label x={74} y={y + 4.5} anchor="end" size={12} muted>
                      {c.a}
                    </Label>
                    <Label x={146} y={y + 4.5} anchor="start" size={12} muted>
                      {c.b}
                    </Label>
                  </g>
                )
              })}
            </Schematic>
          </div>
        </div>
      </LabStage>
      <LabControls columns={1}>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <ControlField label={t.part}>
            <Segmented
              aria-label={t.part}
              value={part}
              onValueChange={(p) => {
                setPart(p)
                setOn(false)
              }}
              options={PARTS.map((value) => ({ value, label: value }))}
            />
          </ControlField>
          <Button variant={on ? "primary" : "secondary"} onClick={() => setOn((v) => !v)}>
            {t.act[part][on ? 1 : 0]}
          </Button>
        </div>
      </LabControls>
      <LabReadouts>
        <Readout label={t.part} value={t.names[part]} />
        <Readout label={t.code} value={part} />
        <Readout label={t.closed} value={live.length ? live.map((c) => `${c.a}–${c.b}`).join("  ") : t.none} color={live.length ? trace.voltage : undefined} />
      </LabReadouts>
      <LabNote tone={on ? "good" : "neutral"}>{(on ? t.done : t.rest)[part]}</LabNote>
    </Lab>
  )
}
