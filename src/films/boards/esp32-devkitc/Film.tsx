import { trace } from "@/lab/colors"
import { Bjt, Crystal, Diode } from "@/lab/schematic"
import { FilmPlayer } from "../../FilmPlayer"
import { Draw, Scene, Svg, Sym, T, clamp01, enter, span, type FilmDef, type StageProps } from "../../kit"
import { AMP, Cross, FG, GOOD, Hl, MUTED, POWER, SECOND, VOLT, riseAt } from "../../schematics/shared"
import timing from "./timing.json"
import audio from "./audio.mp3"

/*
 * 拆一块 ESP32-DevKitC, ~84 s. Scenes, each keyed to its line:
 *   title over a top view of the board, the module lit → the same board, its blocks named one by one
 *   → inside the module: chip, crystal, flash, antenna past the board edge → download mode: IO0 must be low
 *   when EN rises → Q1 / Q2 cross-coupled: EN first, then IO0; both low does nothing → EN's RC rise, and a
 *   capacitor too small → the strapping pins, IO12 pulled high → USB 5 V → D3 → AMS1117 → 3.3 V
 *   → the board again, every block lit: "block by block, guess first".
 */

const THIRD = trace.third

type Block = "usb" | "auto" | "btn" | "pwr" | "module"

/*
 * A top view of the DevKitC, about 0.96 units per mm: board 20…72 × 16.6…43.4, Micro USB sticking out on the
 * left, EN and BOOT beside it, CP2102N, AMS1117, the two transistors and the red LED; the module 53.5…78 with
 * its antenna band (72…78) past the board edge at x 72.
 */
function Board({ o, lit = {} }: { o: number; lit?: Partial<Record<Block, number>> }) {
  if (o <= 0.01) return null
  const pins = Array.from({ length: 19 }, (_, i) => 25 + i * 2.44)
  return (
    <g opacity={o}>
      <rect x={20} y={16.6} width={52} height={26.8} rx={1.6} stroke={MUTED} fill="var(--background)" />
      {pins.map((x) => (
        <g key={x}>
          <circle cx={x} cy={18.2} r={0.28} fill={MUTED} stroke="none" />
          <circle cx={x} cy={41.8} r={0.28} fill={MUTED} stroke="none" />
        </g>
      ))}
      {/* Micro USB, EN and BOOT buttons */}
      <rect x={17.5} y={27.2} width={5.5} height={5.6} rx={0.6} stroke={FG} fill="var(--background)" />
      <rect x={25} y={19.5} width={3} height={3} rx={0.3} stroke={FG} />
      <circle cx={26.5} cy={21} r={0.9} stroke={FG} />
      <rect x={25} y={37.5} width={3} height={3} rx={0.3} stroke={FG} />
      <circle cx={26.5} cy={39} r={0.9} stroke={FG} />
      {/* CP2102N, AMS1117, Q1 / Q2, the red power LED */}
      <rect x={31.5} y={27.5} width={5} height={5} rx={0.3} stroke={FG} />
      <rect x={40} y={19.5} width={4.5} height={3} rx={0.3} stroke={FG} />
      <rect x={33} y={36.6} width={1.6} height={1.2} rx={0.2} stroke={FG} />
      <rect x={33} y={38.8} width={1.6} height={1.2} rx={0.2} stroke={FG} />
      <rect x={42} y={37.5} width={1.8} height={1.1} rx={0.2} stroke={POWER} fill={POWER} fillOpacity={0.6} />
      {/* the module: shield over the board, antenna band past its edge */}
      <rect x={53.5} y={21.4} width={24.5} height={17.2} rx={0.6} stroke={FG} fill="var(--background)" />
      <rect x={54.5} y={22.4} width={16.5} height={15.2} rx={0.4} stroke={MUTED} fill="var(--muted)" />
      <path d="M73 24V36.5H74.5V24H76V36.5H77" stroke={FG} strokeWidth={0.26} />
      <Hl x={17} y={26.6} w={20.2} h={6.8} o={lit.usb ?? 0} color={AMP} />
      <Hl x={32.4} y={36} w={2.8} h={4.6} o={lit.auto ?? 0} color={SECOND} />
      <Hl x={24.4} y={18.9} w={4.2} h={4.2} o={lit.btn ?? 0} color={THIRD} />
      <Hl x={24.4} y={36.9} w={4.2} h={4.2} o={lit.btn ?? 0} color={THIRD} />
      <Hl x={39.4} y={18.9} w={5.7} h={4.2} o={lit.pwr ?? 0} color={VOLT} />
      <Hl x={41.4} y={36.9} w={3} h={2.3} o={lit.pwr ?? 0} color={VOLT} />
      <Hl x={53} y={20.8} w={25.6} h={18.4} o={lit.module ?? 0} color={GOOD} />
    </g>
  )
}

function BlockNames({ at }: { at: (block: Block) => number }) {
  return (
    <>
      <T x={15.5} y={30} size={2.6} anchor="end" color={AMP} o={at("usb")}>
        USB 转串口
      </T>
      <T x={33.8} y={47.5} size={2.6} color={SECOND} o={at("auto")}>
        自动下载
      </T>
      <T x={26.5} y={12} size={2.6} color={THIRD} o={at("btn")}>
        EN / BOOT 按键
      </T>
      <T x={42.25} y={12} size={2.6} color={VOLT} o={at("pwr")}>
        电源
      </T>
      <T x={65.75} y={47.5} size={2.6} color={GOOD} o={at("module")}>
        模组
      </T>
    </>
  )
}

function Stage({ t, b, still }: StageProps) {
  const rise = (at: number, d = 1.6) => riseAt(t, at, still, d)
  const title = span(t, 0.25, b.blocks - 0.45)
  const board = span(t, b.board - 0.2, b.inside - 0.45)
  const named = span(t, b.blocks - 0.2, b.inside - 0.45)
  const inside = span(t, b.inside - 0.25, b.rule - 0.45)
  const rule = span(t, b.rule - 0.25, b.auto - 0.45)
  const auto = span(t, b.auto - 0.25, b.rc - 0.45)
  const rc = span(t, b.rc - 0.25, b.strap - 0.45)
  const strap = span(t, b.strap - 0.25, b.power - 0.45)
  const power = span(t, b.power - 0.25, b.outro - 0.45)
  const outro = enter(t, b.outro - 0.1, 0.5)
  const beat: Record<Block, number> = { usb: b.bUsb, auto: b.bAuto, btn: b.bBtn, pwr: b.bPwr, module: b.module }

  return (
    <>
      <Scene o={title}>
        <T x={50} y={7.5} size={5.2} weight={600} o={enter(t, 0.3, 0.6)} dy={rise(0.3)}>
          拆一块 ESP32-DevKitC
        </T>
      </Scene>

      <Scene o={board}>
        <Svg>
          <Board o={1} lit={{ module: enter(t, b.module), usb: enter(t, b.bUsb) * named, auto: enter(t, b.bAuto) * named, btn: enter(t, b.bBtn) * named, pwr: enter(t, b.bPwr) * named }} />
        </Svg>
        <T x={65.75} y={47.5} size={2.6} color={GOOD} o={enter(t, b.module)} dy={rise(b.module, 1)}>
          模组：ESP32 在里面
        </T>
      </Scene>
      <Scene o={named}>
        <BlockNames at={(k) => (k === "module" ? 0 : enter(t, beat[k]))} />
      </Scene>

      <Scene o={inside}>
        <Inside t={t} b={b} still={still} />
      </Scene>

      <Scene o={rule}>
        <Rule t={t} b={b} still={still} />
      </Scene>

      <Scene o={auto}>
        <Auto t={t} b={b} still={still} />
      </Scene>

      <Scene o={rc}>
        <Rc t={t} b={b} still={still} />
      </Scene>

      <Scene o={strap}>
        <Strap t={t} b={b} still={still} />
      </Scene>

      <Scene o={power}>
        <Power t={t} b={b} still={still} />
      </Scene>

      <Scene o={outro}>
        <Svg>
          <Board o={1} lit={{ usb: 1, auto: 1, btn: 1, pwr: 1, module: 1 }} />
        </Svg>
        <BlockNames at={() => 1} />
        <T x={89} y={24} size={2.8} weight={600} o={enter(t, b.each)} dy={rise(b.each, 1)}>
          一块一块拆
        </T>
        <T x={89} y={31} size={2.4} color={MUTED} o={enter(t, b.guess)}>
          先猜一猜
        </T>
        <T x={89} y={36.5} size={2.4} color={MUTED} o={enter(t, b.step)}>
          再按「下一步」
        </T>
      </Scene>
    </>
  )
}

/** The module opened up: chip, crystal and flash under the shield, the antenna band past the board edge. */
function Inside({ t, b }: StageProps) {
  const chip = enter(t, b.chip)
  const xtal = enter(t, b.xtal)
  const flash = enter(t, b.flash)
  const ant = enter(t, b.ant)
  const edge = enter(t, b.edge)
  const copper = enter(t, b.copper)
  return (
    <>
      <T x={50} y={6.5} size={3} weight={600}>
        模组里面
      </T>
      <Svg>
        <g opacity={enter(t, b.inside, 0.6)}>
          <rect x={22} y={13} width={56} height={34} rx={1} stroke={FG} />
          <rect x={24} y={15} width={40} height={30} rx={0.8} stroke={MUTED} strokeDasharray="1 0.8" />
        </g>
        <g opacity={chip}>
          <rect x={30} y={23} width={12} height={12} rx={0.6} stroke={FG} fill="var(--background)" />
        </g>
        <g opacity={xtal}>
          <path d="M32.4 35V41M39.6 35V41" />
          <Sym x={36} y={41} scale={0.12}>
            <Crystal x={0} y={0} />
          </Sym>
        </g>
        <g opacity={flash}>
          <Draw d="M42 29H49" p={enter(t, b.flash, 0.5)} stroke={AMP} />
          <rect x={49} y={25} width={10} height={8} rx={0.5} stroke={FG} fill="var(--background)" />
        </g>
        {/* feed from the chip to the antenna, then the meander */}
        <Draw d="M42 26H45.5V18H67" p={enter(t, b.ant, 0.6)} stroke={VOLT} />
        <Draw d="M67 18V44H70V18H73V44H76V18" p={enter(t, b.ant + 0.3, 0.9)} stroke={VOLT} />
        <path d="M66 9.5V50" stroke={MUTED} strokeDasharray="1.2 0.9" opacity={edge} />
        <path d="M66 10.5H78M66 9.3V11.7M78 9.3V11.7" stroke={GOOD} strokeWidth={0.26} opacity={edge} />
        <rect x={66.3} y={13.3} width={11.4} height={33.4} rx={0.6} stroke="none" fill={GOOD} opacity={0.08 * copper} />
      </Svg>
      <T x={36} y={29} size={2.4} weight={600} o={chip}>
        ESP32
      </T>
      <T x={36} y={20.5} size={2.2} color={MUTED} o={chip}>
        芯片
      </T>
      <T x={43} y={41} size={2.2} anchor="start" color={MUTED} o={xtal}>
        晶振 40 MHz
      </T>
      <T x={54} y={29} size={2.4} weight={600} o={flash}>
        flash
      </T>
      <T x={54} y={36.5} size={2.2} color={MUTED} o={flash}>
        4 MB
      </T>
      <T x={72} y={50} size={2.4} color={VOLT} o={ant}>
        天线
      </T>
      <T x={64.5} y={52} size={2.2} anchor="end" color={MUTED} o={edge}>
        板边
      </T>
      <T x={72} y={8} size={2.2} color={GOOD} o={edge}>
        约 6 mm
      </T>
      <T x={44} y={52} size={2.4} color={GOOD} o={copper}>
        天线下面不能有铜
      </T>
    </>
  )
}

/** The rule: when EN rises, the chip reads IO0; low means download mode. */
function Rule({ t, b }: StageProps) {
  // EN draws up to its rising edge (40% of the path) by the time "离开复位" is said, then on to the end
  const pEn = t < b.leave ? 0.405 * clamp01((t - b.rule - 0.2) / (b.leave - b.rule - 0.2)) : 0.405 + 0.595 * clamp01((t - b.leave) / 0.8)
  const leave = enter(t, b.leave)
  const io = enter(t, b.io, 0.8)
  const low = enter(t, b.low)
  return (
    <>
      <T x={50} y={6.5} size={3} weight={600}>
        下载模式：看 IO0
      </T>
      <Svg>
        <Draw d="M20 25H50V15H84" p={pEn} stroke={VOLT} strokeWidth={0.45} />
        <Draw d="M20 32H40V42H84" p={io} stroke={trace.fourth} strokeWidth={0.45} />
        <path d="M50 11V46" stroke={MUTED} strokeDasharray="0.8 0.8" opacity={leave} />
        {low > 0.01 && <circle cx={50} cy={42} r={1} fill={GOOD} stroke="none" opacity={low} />}
      </Svg>
      <T x={18} y={20} size={2.4} anchor="end" color={VOLT} o={enter(t, b.rule + 0.2)}>
        EN
      </T>
      <T x={18} y={37} size={2.4} anchor="end" color={trace.fourth} o={io}>
        IO0
      </T>
      <T x={51.5} y={48.5} size={2.2} anchor="start" color={MUTED} o={leave}>
        离开复位的那一刻
      </T>
      <T x={67} y={37} size={2.4} color={GOOD} o={low}>
        读到低 → 下载模式
      </T>
    </>
  )
}

/** Q1 and Q2 cross-coupled: EN pulled low first, then IO0; both lines low does nothing. */
function Auto({ t, b }: StageProps) {
  const lines = enter(t, b.dtr, 0.6)
  const q = enter(t, b.q)
  const en = enter(t, b.en)
  const io = enter(t, b.io2)
  const steps = 1 - enter(t, b.together - 0.3)
  const together = enter(t, b.together)
  const none = enter(t, b.none)
  const safe = enter(t, b.safe)
  return (
    <>
      <T x={50} y={6.5} size={3} weight={600}>
        自动下载：两只三极管
      </T>
      <Svg>
        <Draw d="M21 18H45.2" p={lines} stroke={SECOND} />
        <Draw d="M21 38H45.2" p={enter(t, b.dtr + 0.2, 0.6)} stroke={THIRD} />
        <g opacity={q}>
          <Sym x={50} y={18} scale={0.16}>
            <Bjt x={0} y={0} />
          </Sym>
          <Sym x={50} y={38} scale={0.16}>
            <Bjt x={0} y={0} flip />
          </Sym>
          <circle cx={26} cy={18} r={0.55} fill={FG} stroke="none" />
          <circle cx={30} cy={38} r={0.55} fill={FG} stroke="none" />
        </g>
        {/* the cross: Q1's emitter to RTS, Q2's emitter to DTR, hopping where they cross */}
        <Draw d="M52.24 22.8V25H30V38" p={enter(t, b.q + 0.2, 0.7)} stroke={THIRD} />
        <Draw d="M52.24 33.2V31H30.8A0.8 0.8 0 0 0 29.2 31H26V18" p={enter(t, b.q + 0.4, 0.7)} stroke={SECOND} />
        <Draw d="M52.24 13.2V10H76" p={q} stroke={en > 0.5 ? VOLT : FG} />
        <Draw d="M52.24 42.8V46H76" p={q} stroke={io > 0.5 ? trace.fourth : FG} />
        <Cross x={50.5} y={18} r={2.6} p={none} />
        <Cross x={50.5} y={38} r={2.6} p={none} />
      </Svg>
      <T x={20} y={18} size={2.4} anchor="end" color={SECOND} o={lines}>
        DTR
      </T>
      <T x={20} y={38} size={2.4} anchor="end" color={THIRD} o={lines}>
        RTS
      </T>
      <T x={20} y={22} size={2} anchor="end" color={MUTED} o={together}>
        0 V
      </T>
      <T x={20} y={42} size={2} anchor="end" color={MUTED} o={together}>
        0 V
      </T>
      <T x={56} y={18} size={2.2} anchor="start" o={q}>
        Q1
      </T>
      <T x={56} y={38} size={2.2} anchor="start" o={q}>
        Q2
      </T>
      <T x={77.5} y={10} size={2.4} anchor="start" color={VOLT} o={q}>
        EN
      </T>
      <T x={77.5} y={46} size={2.4} anchor="start" color={trace.fourth} o={q}>
        IO0
      </T>
      <T x={77.5} y={14.5} size={2.2} anchor="start" color={VOLT} o={en * steps}>
        ① 先拉低
      </T>
      <T x={77.5} y={50.5} size={2.2} anchor="start" color={trace.fourth} o={io * steps}>
        ② 再拉低
      </T>
      <T x={44} y={52} size={2.4} color={MUTED} o={safe}>
        两根一起低：都不导通，不会误复位
      </T>
    </>
  )
}

const rcPath = (tau: number) => {
  // EN on the plot: 0 V at y 35, 3.3 V at y 13; released at x 22; one unit is 0.2 ms
  const pts: string[] = ["M20 35H22"]
  for (let x = 22.5; x <= 86; x += 0.5) pts.push(`L${x} ${(35 - 22 * (1 - Math.exp(-(x - 22) / tau))).toFixed(2)}`)
  return pts.join("")
}
const SLOW = rcPath(10)
const FAST = rcPath(2)
const CROSS_SLOW = 22 + 10 * Math.log(4)
const CROSS_FAST = 22 + 2 * Math.log(4)

/** EN climbing along R11 × C; the 75% line; IO0 already low when it gets there. Then a capacitor too small. */
function Rc({ t, b }: StageProps) {
  const curve = enter(t, b.rcPart, 2.2)
  const ms = enter(t, b.ms)
  const room = enter(t, b.room)
  const small = enter(t, b.small)
  return (
    <>
      <T x={50} y={6.5} size={3} weight={600}>
        EN 慢慢升起来
      </T>
      <Svg>
        <g opacity={enter(t, b.rc, 0.5)}>
          <path d="M20 35H86M20 45H86" stroke="var(--border)" />
          <path d="M20 18.5H86" stroke={MUTED} strokeDasharray="0.8 0.8" />
        </g>
        <Draw d={SLOW} p={curve} stroke={VOLT} strokeWidth={0.45} />
        <path d={`M${CROSS_SLOW} 12V47`} stroke={GOOD} strokeDasharray="0.8 0.8" opacity={ms} />
        <Draw d="M20 40H30V45H86" p={room} stroke={trace.fourth} strokeWidth={0.45} />
        {room > 0.01 && <circle cx={CROSS_SLOW} cy={45} r={0.9} fill={GOOD} stroke="none" opacity={room * (1 - small)} />}
        <Draw d={FAST} p={enter(t, b.small, 0.6)} stroke={POWER} strokeWidth={0.4} />
        <path d={`M${CROSS_FAST} 12V47`} stroke={POWER} strokeDasharray="0.8 0.8" opacity={small} />
      </Svg>
      <T x={18} y={24} size={2.4} anchor="end" color={VOLT} o={enter(t, b.rc)}>
        EN
      </T>
      <T x={18} y={42.5} size={2.4} anchor="end" color={trace.fourth} o={room}>
        IO0
      </T>
      <T x={87.5} y={18.5} size={2} anchor="start" color={MUTED} o={enter(t, b.rc, 0.5)}>
        75%
      </T>
      <T x={66} y={27} size={2.2} color={MUTED} o={enter(t, b.rcPart + 0.6)}>
        10 kΩ × 0.2 μF
      </T>
      <T x={CROSS_SLOW} y={10.3} size={2.2} color={GOOD} o={ms}>
        约 2.8 ms
      </T>
      <T x={37.5} y={49.5} size={2.2} anchor="start" color={GOOD} o={room * (1 - small)}>
        IO0 已经是低
      </T>
      <T x={50} y={52} size={2.4} color={POWER} o={enter(t, b.small + 0.4)}>
        电容太小：EN 抢在 IO0 前面，连不上
      </T>
    </>
  )
}

/** The pins the chip reads as it leaves reset; IO12 pulled high leaves the flash at 1.8 V. */
function Strap({ t, b }: StageProps) {
  const more = enter(t, b.more)
  const io12 = enter(t, b.io12)
  const volt = enter(t, b.volt)
  const dead = enter(t, b.dead)
  const rows: [string, number, number][] = [
    ["IO0", 18, enter(t, b.strap + 0.2)],
    ["IO2", 26, more],
    ["IO12", 34, more],
    ["IO15", 42, enter(t, b.more + 0.2)],
  ]
  return (
    <>
      <T x={50} y={6.5} size={3} weight={600}>
        开机那一刻被读的脚
      </T>
      <Svg>
        <rect x={22} y={13} width={14} height={34} rx={0.8} stroke={FG} opacity={enter(t, b.strap, 0.5)} />
        {rows.map(([name, y, o]) => (
          <path key={name} d={`M36 ${y}H44`} stroke={name === "IO12" && io12 > 0.5 ? VOLT : FG} opacity={o} />
        ))}
      </Svg>
      <T x={29} y={30} size={2.4} o={enter(t, b.strap, 0.5)}>
        模组
      </T>
      {rows.map(([name, y, o]) => (
        <T key={name} x={45.5} y={y} size={2.4} anchor="start" color={name === "IO12" && io12 > 0.5 ? VOLT : undefined} o={o}>
          {name}
        </T>
      ))}
      <T x={56} y={34} size={2.4} anchor="start" color={VOLT} o={io12}>
        被拉高
      </T>
      <T x={65} y={34} size={2.4} anchor="start" o={volt}>
        → flash 只有 1.8 V
      </T>
      <T x={50} y={52} size={2.4} color={POWER} o={dead}>
        板子起不来，也下载不进程序
      </T>
    </>
  )
}

/** USB 5 V → D3 (Schottky) → AMS1117 → 3.3 V. */
function Power({ t, b }: StageProps) {
  const base = 0.3 * enter(t, b.power + 0.3, 0.6)
  const v5 = Math.max(base, enter(t, b.v5))
  const d3 = Math.max(base, enter(t, b.schottky))
  const ldo = Math.max(base, enter(t, b.ldo))
  const v33 = Math.max(base, enter(t, b.v33))
  return (
    <>
      <T x={50} y={6.5} size={3} weight={600}>
        电源：5 V 变 3.3 V
      </T>
      <Svg>
        <g opacity={v5}>
          <rect x={12} y={25} width={8} height={6} rx={0.6} stroke={FG} />
          <path d="M20 28H31.9" stroke={VOLT} />
        </g>
        <g opacity={d3}>
          <Sym x={37} y={28} scale={0.17}>
            <Diode x={0} y={0} variant="schottky" />
          </Sym>
          <path d="M42.1 28H52" stroke={VOLT} />
        </g>
        <g opacity={ldo}>
          <rect x={52} y={23} width={14} height={10} rx={0.6} stroke={FG} fill="var(--background)" />
        </g>
        <g opacity={v33}>
          <path d="M66 28H79" stroke={VOLT} strokeWidth={0.45} />
        </g>
      </Svg>
      <T x={16} y={28} size={2.2} o={v5}>
        USB
      </T>
      <T x={26} y={24.5} size={2.4} color={VOLT} o={v5}>
        5 V
      </T>
      <T x={37} y={22.5} size={2.2} o={d3}>
        D3
      </T>
      <T x={37} y={34.5} size={2.2} color={MUTED} o={d3}>
        肖特基
      </T>
      <T x={37} y={38.5} size={2} color={MUTED} o={enter(t, b.schottky + 0.8)}>
        压降小，挡住倒灌
      </T>
      <T x={59} y={28} size={2} weight={600} o={ldo}>
        AMS1117
      </T>
      <T x={59} y={36.5} size={2.2} color={MUTED} o={enter(t, b.ldo + 0.5)}>
        线性稳压
      </T>
      <T x={81} y={28} size={3} anchor="start" weight={600} color={VOLT} o={v33}>
        3.3 V
      </T>
    </>
  )
}

export const film: FilmDef = {
  title: "拆一块 ESP32-DevKitC",
  audio,
  timing,
  poster: 6.5,
  Stage,
}

export default function Esp32DevKitCFilm() {
  return <FilmPlayer film={film} />
}
