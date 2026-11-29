import { Capacitor, Crystal, Diode, Ground, Resistor, Switch } from "@/lab/schematic"
import { FilmPlayer } from "../../FilmPlayer"
import { Draw, Scene, Svg, Sym, T, enter, span, type FilmDef, type StageProps } from "../../kit"
import { AMP, FG, GOOD, Hl, MUTED, SECOND, VOLT, riseAt } from "../../schematics/shared"
import timing from "./timing.json"
import audio from "./audio.mp3"

/*
 * 拆一块 Raspberry Pi Pico, ~80 s. Scenes, each keyed to its line:
 *   title over a top view of the board → the same board, its three differences from the Uno named one by one
 *   → USB through D1 to VSYS, on through U2 to 3V3; then VSYS anywhere from 1.8 to 5.5 V, buck above 3.3 V and
 *     boost below, a Li-ion cell running down from 4.2 to 3.0 V while 3V3 stays flat
 *   → VSYS divided by three into ADC3 → the bootrom looking at the flash's chip select; BOOTSEL pulls it low
 *     and the PC sees a drive; a blank flash gets there by itself after 0.5 s
 *   → the 12 MHz crystal, which the USB boot needs → the board again, every block lit: "block by block".
 */

type Part = "pwr" | "flash" | "core" | "boot" | "clock" | "usb"

/** A top view of the board, 52 × 22 units, the micro-USB overhanging its left end. */
function Board({ o, lit = {} }: { o: number; lit?: Partial<Record<Part | "led", number>> }) {
  if (o <= 0.01) return null
  return (
    <g opacity={o}>
      <rect x={24} y={19} width={52} height={22} rx={1.2} stroke={MUTED} fill="var(--background)" />
      {/* castellated edge pins, 20 a side */}
      {Array.from({ length: 20 }, (_, i) => (
        <g key={i}>
          <circle cx={26.6 + i * 2.46} cy={19.9} r={0.5} stroke={MUTED} />
          <circle cx={26.6 + i * 2.46} cy={40.1} r={0.5} stroke={MUTED} />
        </g>
      ))}
      {/* micro-USB, BOOTSEL, LED, L1 + U2, flash, crystal, RP2040, SWD pads */}
      <rect x={22} y={26.8} width={7} height={6.4} rx={0.4} stroke={FG} />
      <rect x={31} y={21.8} width={4} height={4} rx={0.3} stroke={FG} />
      <circle cx={33} cy={23.8} r={1.2} stroke={FG} />
      <rect x={36.6} y={22.4} width={1.6} height={1} rx={0.2} stroke={GOOD} fill={GOOD} fillOpacity={(lit.led ?? 0) * 0.8} />
      <rect x={31} y={34.4} width={3.4} height={3.4} rx={0.3} stroke={FG} />
      <rect x={35.2} y={35.1} width={2} height={2} rx={0.2} stroke={FG} />
      <rect x={39.5} y={27.5} width={3.5} height={3} rx={0.2} stroke={FG} />
      <rect x={40} y={33} width={2.5} height={2} rx={0.3} stroke={FG} />
      <rect x={46} y={26} width={8} height={8} rx={0.3} stroke={FG} />
      <circle cx={47.2} cy={27.2} r={0.35} fill={MUTED} stroke="none" />
      {[27.5, 30, 32.5].map((y) => (
        <circle key={y} cx={73.8} cy={y} r={0.5} stroke={MUTED} />
      ))}
      <Hl x={30.2} y={33.6} w={7.8} h={5} o={lit.pwr ?? 0} color={VOLT} />
      <Hl x={38.7} y={26.7} w={5.1} h={4.6} o={lit.flash ?? 0} color={SECOND} />
      <Hl x={45.2} y={25.2} w={9.6} h={9.6} o={lit.core ?? 0} color={GOOD} />
      <Hl x={30.2} y={21} w={5.6} h={5.6} o={lit.boot ?? 0} color={SECOND} />
      <Hl x={39.2} y={32.2} w={4.1} h={3.6} o={lit.clock ?? 0} color={AMP} />
      <Hl x={21.2} y={26} w={8.6} h={8} o={lit.usb ?? 0} color={AMP} />
    </g>
  )
}

/** The three ways the Pico differs from the Uno, set around the board. */
function Differences({ t, b, all }: { t: number; b: Record<string, number>; all?: number }) {
  const at = (beat: number) => (all != null ? all : enter(t, beat))
  return (
    <>
      <T x={54} y={15} size={2.6} color={GOOD} o={at(b.v33)}>
        3.3 V 的芯片
      </T>
      <T x={34} y={15} size={2.6} color={SECOND} o={at(b.flash)}>
        外置闪存
      </T>
      <T x={34} y={46} size={2.6} color={VOLT} o={at(b.bb)}>
        升降压电源
      </T>
    </>
  )
}

function Stage({ t, b, still }: StageProps) {
  const rise = (at: number, d = 1.6) => riseAt(t, at, still, d)
  const title = span(t, 0.25, b.diff - 0.45)
  const board = span(t, b.board - 0.2, b.power - 0.45)
  const diff = span(t, b.diff - 0.2, b.power - 0.45)
  const power = span(t, b.power - 0.25, b.sense - 0.45)
  const sense = span(t, b.sense - 0.25, b.boot - 0.45)
  const boot = span(t, b.boot - 0.25, b.clock - 0.45)
  const clock = span(t, b.clock - 0.25, b.outro - 0.45)
  const outro = enter(t, b.outro - 0.1, 0.5)

  return (
    <>
      <Scene o={title}>
        <T x={50} y={7.5} size={5.2} weight={600} o={enter(t, 0.3, 0.6)} dy={rise(0.3)}>
          拆一块 Raspberry Pi Pico
        </T>
      </Scene>
      <Scene o={span(t, b.open - 0.1, b.power - 0.45)}>
        <T x={88} y={30} size={2.4} color={MUTED} o={enter(t, b.open)} dy={rise(b.open, 1)}>
          原理图公开
        </T>
      </Scene>

      <Scene o={board}>
        <Svg>
          <Board o={1} lit={{ core: enter(t, b.v33) * diff, flash: enter(t, b.flash) * diff, pwr: enter(t, b.bb) * diff }} />
        </Svg>
      </Scene>
      <Scene o={diff}>
        <Differences t={t} b={b} />
      </Scene>

      <Scene o={power}>
        <Power t={t} b={b} still={still} />
      </Scene>

      <Scene o={sense}>
        <Sense t={t} b={b} still={still} />
      </Scene>

      <Scene o={boot}>
        <Boot t={t} b={b} still={still} />
      </Scene>

      <Scene o={clock}>
        <Clock t={t} b={b} still={still} />
      </Scene>

      <Scene o={outro}>
        <Svg>
          <Board o={1} lit={{ pwr: 1, flash: 1, core: 1, boot: 1, clock: 1, usb: 1, led: 1 }} />
        </Svg>
        <Differences t={t} b={b} all={1} />
        <T x={88} y={24} size={2.8} weight={600} o={enter(t, b.each)} dy={rise(b.each, 1)}>
          一块一块拆
        </T>
        <T x={88} y={31} size={2.4} color={MUTED} o={enter(t, b.guess)}>
          先猜一猜
        </T>
        <T x={88} y={36.5} size={2.4} color={MUTED} o={enter(t, b.step)}>
          再按「下一步」
        </T>
      </Scene>
    </>
  )
}

// ── power: the chain, then what U2 does with whatever VSYS is ───────────────────────────────────────

/** Volts → stage y on the plot under the chain: 1.5 V at y 52, 5.5 V at y 27. */
const vy = (v: number) => 52 - (v - 1.5) * 6.25
/** A Li-ion cell from full to nearly empty, as fractions of the run: a quick sag, a long plateau, a knee. */
const CELL: [number, number][] = [
  [0, 4.2],
  [0.05, 4.05],
  [0.15, 3.95],
  [0.5, 3.75],
  [0.8, 3.6],
  [0.9, 3.45],
  [0.95, 3.3],
  [1, 3.0],
]
const CELL_X0 = 38
const CELL_W = 46
const cellPath = CELL.map(([s, v], i) => `${i ? "L" : "M"}${CELL_X0 + s * CELL_W} ${vy(v)}`).join("")
/** Where the cell crosses 3.3 V and U2 changes from buck to boost. */
const CROSS_X = CELL_X0 + 0.95 * CELL_W

function Power({ t, b }: StageProps) {
  // the whole chain is there faintly from the start of the line; each piece comes up as it is named
  const ghost = 0.3 * enter(t, b.power + 0.2)
  const usb = Math.max(ghost, enter(t, b.pUsb - 0.3))
  const d1 = Math.max(ghost, enter(t, b.pD1))
  const vsys = Math.max(ghost, enter(t, b.pVsys))
  const out = enter(t, b.pVsys + 0.5)
  const plot = enter(t, b.range - 0.1)
  const steady = enter(t, b.steady)
  return (
    <>
      <T x={50} y={5.5} size={3} weight={600}>
        电源：一颗升降压芯片
      </T>
      <Svg>
        {/* the chain, y 15: USB → D1 → VSYS → U2 → 3V3 */}
        <path d="M14 15 H22.2 M29.8 15 H40 M54 15 H64" stroke={MUTED} opacity={ghost} />
        <Draw d="M14 15 H22.2" p={enter(t, b.pUsb - 0.2, 0.6)} stroke={VOLT} />
        <g opacity={d1}>
          <Sym x={26} y={15} scale={0.13}>
            <Diode x={0} y={0} variant="schottky" />
          </Sym>
        </g>
        <Draw d="M29.8 15 H40" p={enter(t, b.pD1 + 0.3, 0.8)} stroke={VOLT} />
        <g opacity={vsys}>
          <rect x={40} y={10.5} width={14} height={9} rx={0.6} stroke={FG} fill="var(--background)" />
        </g>
        <Draw d="M54 15 H64" p={out} stroke={GOOD} />

        {/* the plot: VSYS range, 3.3 V, the cell running down */}
        <g opacity={plot}>
          <path d="M18 26 V53" stroke={MUTED} strokeWidth={0.25} />
          <path d={`M18 ${vy(3.3)} H88`} stroke={MUTED} strokeWidth={0.2} strokeDasharray="0.8 0.8" />
        </g>
        <Draw d={`M21 ${vy(1.8)} V${vy(5.5)}`} p={enter(t, b.lo, b.hi - b.lo + 0.3)} stroke={VOLT} strokeWidth={0.9} />
        <Draw d={`M21 ${vy(3.3)} H88`} p={enter(t, b.keep - 0.2, 0.9)} stroke={GOOD} strokeWidth={0.4 + 0.25 * steady} />
        <Draw d={cellPath} p={enter(t, b.li, b.drain + 0.3 - b.li)} stroke={VOLT} strokeWidth={0.4} />
        {enter(t, b.drain) > 0.01 && <circle cx={CROSS_X} cy={vy(3.3)} r={0.7} fill={SECOND} stroke="none" opacity={enter(t, b.drain)} />}
      </Svg>
      <T x={13} y={15} size={2.4} anchor="end" color={VOLT} o={usb}>
        USB 5 V
      </T>
      <T x={26} y={19.5} size={2} color={MUTED} o={d1}>
        D1 肖特基
      </T>
      <T x={35} y={12.5} size={2.2} color={VOLT} o={enter(t, b.pVsys)}>
        VSYS
      </T>
      <T x={47} y={13.4} size={2} weight={600} o={vsys}>
        U2
      </T>
      <T x={47} y={16.8} size={2} color={MUTED} o={vsys}>
        升降压
      </T>
      <T x={65} y={15} size={2.6} anchor="start" weight={600} color={GOOD} o={out}>
        3V3
      </T>
      <T x={71} y={15} size={2} anchor="start" color={MUTED} o={out}>
        给 RP2040 和闪存
      </T>

      {/* plot labels */}
      <T x={17} y={vy(5.5)} size={2} anchor="end" color={MUTED} o={enter(t, b.hi)}>
        5.5 V
      </T>
      <T x={17} y={vy(3.3)} size={2} anchor="end" color={MUTED} o={plot}>
        3.3 V
      </T>
      <T x={17} y={vy(1.8)} size={2} anchor="end" color={MUTED} o={enter(t, b.lo)}>
        1.8 V
      </T>
      <T x={21} y={24.6} size={2} color={VOLT} o={enter(t, b.lo)}>
        VSYS
      </T>
      <T x={30} y={32.5} size={2.4} color={VOLT} o={enter(t, b.down)}>
        降压
      </T>
      <T x={30} y={47} size={2.4} color={SECOND} o={enter(t, b.up)}>
        升压
      </T>
      <T x={24} y={38.5} size={2.2} anchor="start" color={GOOD} weight={steady > 0.5 ? 600 : 400} o={enter(t, b.keep)}>
        3V3 输出
      </T>
      <T x={CELL_X0} y={32.6} size={2.2} anchor="start" color={VOLT} o={enter(t, b.li)}>
        一节锂电池 4.2 V
      </T>
      <T x={80} y={45.5} size={2.2} anchor="end" color={SECOND} o={enter(t, b.drain)}>
        到 3.3 V 以下，换成升压
      </T>
    </>
  )
}

// ── sense: VSYS ÷ 3 into ADC3 ──────────────────────────────────────────────────────────────────────

function Sense({ t, b }: StageProps) {
  const draw = enter(t, b.sense + 0.2, 0.8)
  const div = enter(t, b.divide)
  const adc = enter(t, b.adc)
  return (
    <>
      <T x={50} y={6.5} size={3} weight={600}>
        板子自己量电压
      </T>
      <Svg>
        <g opacity={draw}>
          <path d="M42 15 V17.6" />
          <Sym x={42} y={23} scale={0.18}>
            <Resistor x={0} y={0} rot={90} />
          </Sym>
          <Sym x={42} y={34} scale={0.18}>
            <Resistor x={0} y={0} rot={90} />
          </Sym>
          <Sym x={42} y={39.4} scale={0.18}>
            <Ground x={0} y={0} />
          </Sym>
          <circle cx={42} cy={28.5} r={0.5} fill={FG} stroke="none" />
        </g>
        <Draw d="M42 28.5 H62" p={enter(t, b.divide - 0.2, 0.7)} stroke={VOLT} />
      </Svg>
      <T x={42} y={12.5} size={2.4} color={VOLT} o={draw}>
        VSYS 4.2 V
      </T>
      <T x={39} y={23} size={2} anchor="end" color={MUTED} o={draw}>
        R5 200 kΩ
      </T>
      <T x={39} y={34} size={2} anchor="end" color={MUTED} o={draw}>
        R6 100 kΩ
      </T>
      <T x={52} y={25.8} size={2.2} color={VOLT} o={div}>
        三分之一
      </T>
      <T x={63.5} y={28.5} size={2.6} anchor="start" weight={600} o={div}>
        ADC3 读到 1.4 V
      </T>
      <T x={63.5} y={33} size={2.2} anchor="start" color={MUTED} o={adc}>
        × 3 = 4.2 V
      </T>
      <T x={50} y={50} size={2.4} color={MUTED} o={adc}>
        5.5 V 分完只剩 1.83 V，在 ADC 的 3.3 V 以内
      </T>
    </>
  )
}

// ── boot: the bootrom, the chip select, BOOTSEL, a blank flash ─────────────────────────────────────

function Boot({ t, b }: StageProps) {
  const rom = enter(t, b.rom)
  const cs = enter(t, b.cs)
  const pressed = t >= b.press + 0.4 && t < b.blank
  const press = enter(t, b.press) * (1 - enter(t, b.blank))
  const low = enter(t, b.low) * (1 - enter(t, b.blank))
  const empty = enter(t, b.empty)
  const drive = Math.max(enter(t, b.drive) * (1 - enter(t, b.blank)), enter(t, b.self))
  const timer = enter(t, b.half, 1.2)
  const csColor = cs > 0.5 || low > 0.5 ? SECOND : FG
  return (
    <>
      <T x={50} y={6.5} size={3} weight={600}>
        上电：bootrom 先看片选线
      </T>
      <Svg>
        {/* RP2040 and the flash */}
        <rect x={10} y={16} width={20} height={18} rx={0.8} stroke={FG} fill="var(--background)" />
        <rect x={70} y={16} width={16} height={12} rx={0.8} stroke={FG} fill="var(--background)" />
        <Hl x={12} y={26.4} w={16} h={5.2} o={rom} color={SECOND} />
        {/* SS, the chip select */}
        <path d="M30 21 H70" stroke={csColor} strokeWidth={0.32 + 0.2 * cs} />
        <circle cx={50} cy={21} r={0.5} fill={FG} stroke="none" />
        {/* R11 and BOOTSEL down to ground */}
        <path d="M50 21 V22.5" />
        <Sym x={50} y={25.5} scale={0.1}>
          <Resistor x={0} y={0} rot={90} />
        </Sym>
        <path d="M50 28.5 V30" />
        <Sym x={50} y={33} scale={0.1} color={press > 0.5 ? SECOND : undefined}>
          <Switch x={0} y={0} rot={90} closed={pressed} />
        </Sym>
        <Sym x={50} y={36} scale={0.1}>
          <Ground x={0} y={0} />
        </Sym>
        {/* timer for the blank flash: half a second, drawn as a ring */}
        <Draw d="M90 30.8 a3.2 3.2 0 1 1 -0.01 0" p={timer} stroke={SECOND} strokeWidth={0.4} />
        {/* USB boot → a drive on the PC */}
        <Draw d="M20 34 V45 H62" p={drive} stroke={AMP} />
      </Svg>
      <T x={20} y={20.5} size={2.6} weight={600}>
        RP2040
      </T>
      <T x={20} y={29} size={2.2} color={SECOND} o={rom}>
        bootrom
      </T>
      <T x={78} y={20.2} size={2.4} weight={600}>
        闪存
      </T>
      <T x={78} y={24.4} size={2} color={empty > 0.5 ? SECOND : MUTED}>
        {empty > 0.5 ? "空的" : "W25Q16"}
      </T>
      <T x={40} y={18.6} size={2} color={csColor} o={Math.max(0.6, cs)}>
        SS 片选
      </T>
      <T x={53} y={25.5} size={1.8} anchor="start" color={MUTED}>
        1 kΩ
      </T>
      <T x={53} y={33} size={2} anchor="start" color={press > 0.5 ? SECOND : MUTED} weight={press > 0.5 ? 600 : 400}>
        BOOTSEL
      </T>
      <T x={60} y={18.6} size={2} weight={600} color={SECOND} o={low}>
        被拉低
      </T>
      <T x={90} y={34} size={1.8} color={SECOND} o={timer}>
        0.5 s
      </T>
      <T x={24} y={42.5} size={2} anchor="start" color={AMP} o={drive}>
        USB 启动
      </T>
      <T x={63} y={45} size={2.6} anchor="start" weight={600} color={AMP} o={drive}>
        电脑上：一个 U 盘
      </T>
    </>
  )
}

// ── clock: 12 MHz, because the USB boot needs it ───────────────────────────────────────────────────

function Clock({ t, b, still }: StageProps) {
  const draw = enter(t, b.clock + 0.2, 0.8)
  const twelve = enter(t, b.twelve)
  const needs = enter(t, b.needs)
  return (
    <>
      <T x={50} y={6.5} size={3} weight={600}>
        时钟：12 MHz 晶振
      </T>
      <Svg>
        <g opacity={draw}>
          <Sym x={36} y={22} scale={0.18}>
            <Crystal x={0} y={0} />
          </Sym>
          <path d="M28 22 H30.6 M41.4 22 H44" />
          <Sym x={28} y={27.4} scale={0.18}>
            <Capacitor x={0} y={0} rot={90} />
          </Sym>
          <Sym x={44} y={27.4} scale={0.18}>
            <Capacitor x={0} y={0} rot={90} />
          </Sym>
          <Sym x={28} y={32.8} scale={0.18}>
            <Ground x={0} y={0} />
          </Sym>
          <Sym x={44} y={32.8} scale={0.18}>
            <Ground x={0} y={0} />
          </Sym>
        </g>
        <Draw d="M47 22 H63" p={needs} stroke={AMP} />
      </Svg>
      <T x={36} y={16} size={3} weight={600} color={twelve > 0.5 ? VOLT : FG} o={draw} scale={1 + 0.12 * twelve * (still ? 0 : 1)}>
        12 MHz
      </T>
      <T x={25} y={27.4} size={2} anchor="end" color={MUTED} o={draw}>
        15 pF
      </T>
      <T x={47} y={27.4} size={2} anchor="start" color={MUTED} o={draw}>
        15 pF
      </T>
      <T x={65} y={22} size={2.6} anchor="start" weight={600} color={AMP} o={needs}>
        USB 启动
      </T>
      <T x={65} y={26.5} size={2.2} anchor="start" color={MUTED} o={needs}>
        要求正好 12 MHz
      </T>
      <T x={50} y={46} size={2.4} color={MUTED} o={enter(t, b.needs + 0.4)}>
        换别的频率，按住 BOOTSEL 也变不成 U 盘
      </T>
    </>
  )
}

export const film: FilmDef = {
  title: "拆一块 Raspberry Pi Pico",
  audio,
  timing,
  poster: 4,
  Stage,
}

export default function RaspberryPiPicoFilm() {
  return <FilmPlayer film={film} />
}
