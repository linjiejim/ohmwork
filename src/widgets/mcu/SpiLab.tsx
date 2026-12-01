import * as React from "react"
import { useCopy } from "@/i18n/react"
import { catVar } from "jim-learn/kit/lib"
import { cn } from "@/lib/utils"
import {
  Button,
  ControlField,
  Input,
  Lab,
  LabControls,
  LabNote,
  LabReadouts,
  LabStage,
  Readout,
  Segmented,
  SliderField,
  Timing,
  trace,
  useFrame,
  type Level,
  type TimingSpan,
} from "@/lab"
import { hex, parseHex } from "./shared"

const DEFAULT_MASTER = 0xa5
const DEFAULT_SLAVE = 0x3c
/** Slots in the diagram: 0 idle · 1 CS low · 2–17 eight clock periods (two slots each) · 18 CS still low · 19 idle. */
const N = 20
/** Animation speed of the cursor, slots per second. */
const SPEED = 5
const MOSI_COLOR = trace.second
const MISO_COLOR = trace.third

const COPY = {
  zh: {
    start: (master: string, slave: string) => `片选拉低，传输开始，时钟还没动。主机准备发 ${master}，从机准备回 ${slave}，都是高位先发。`,
    middle: (k: number) => `过了 ${k} 个采样沿：主机的高 ${k} 位已经移进从机，从机的高 ${k} 位也移进了主机。两边同时在发、同时在收。`,
    done: (slave: string, master: string, mode: string, rising: boolean) => `8 个时钟之后，两个寄存器的内容正好对调：主机收到 ${slave}，从机收到 ${master}。模式 ${mode} 在${rising ? "上升" : "下降"}沿采样。`,
    badMaster: (fallback: string) => `主机字节不是 00–FF 的十六进制数，按 ${fallback} 处理。`,
    badSlave: (fallback: string) => `从机字节不是 00–FF 的十六进制数，按 ${fallback} 处理。`,
    title: "SPI：一个字节的交换",
    hint: "切换四种模式，看时钟的空闲电平和采样沿（竖虚线）怎么变。拖动时钟数，看两个移位寄存器一位位交换。",
    aria: (mode: string, master: string, slave: string) => `SPI 模式 ${mode} 的时序图：主机发 ${master}，从机回 ${slave}`,
    caption: "竖虚线是采样沿，两边都在这一刻读数据线。双线是「无所谓」，虚线是高阻。",
    masterReg: "主机的移位寄存器",
    masterFlow: "左端移出 → MOSI，MISO → 右端移入",
    slaveReg: "从机的移位寄存器",
    slaveFlow: "左端移出 → MISO，MOSI → 右端移入",
    spiMode: "SPI 模式",
    mode0: "模式 0",
    clocks: "已经过的时钟数",
    masterSends: "主机发送（十六进制）",
    masterAria: "主机发送的字节，十六进制",
    exchange: "交换一个字节",
    slaveSends: "从机回应（十六进制）",
    slaveAria: "从机回应的字节，十六进制",
    mode: "模式",
    modeValue: (mode: string) => `模式 ${mode}`,
    cpolCpha: (cpol: number, cpha: number) => `CPOL = ${cpol}，CPHA = ${cpha}`,
    idle: "时钟空闲时",
    high: "高电平",
    low: "低电平",
    edge: "采样沿",
    rising: "上升沿",
    falling: "下降沿",
    which: (second: boolean) => `每个周期的第${second ? "二" : "一"}个沿`,
    masterNow: "主机寄存器",
    slaveNow: "从机寄存器",
  },
  en: {
    start: (master: string, slave: string) => `Chip select goes low and the transfer begins; the clock hasn't moved yet. The controller is ready to send ${master} and the peripheral to answer ${slave}, both MSB first.`,
    middle: (k: number) => `${k} sampling ${k === 1 ? "edge has" : "edges have"} passed: the controller's top ${k} ${k === 1 ? "bit has" : "bits have"} moved into the peripheral, and the peripheral's top ${k} into the controller. Both sides send and receive at the same time.`,
    done: (slave: string, master: string, mode: string, rising: boolean) => `After 8 clocks the two registers have swapped their contents exactly: the controller has received ${slave} and the peripheral ${master}. Mode ${mode} samples on the ${rising ? "rising" : "falling"} edge.`,
    badMaster: (fallback: string) => `The controller's byte isn't a hex number from 00 to FF, so ${fallback} is used. `,
    badSlave: (fallback: string) => `The peripheral's byte isn't a hex number from 00 to FF, so ${fallback} is used. `,
    title: "SPI: exchanging one byte",
    hint: "Switch between the four modes and see how the clock's idle level and the sampling edges (dashed lines) change. Drag the clock count to watch the two shift registers swap bit by bit.",
    aria: (mode: string, master: string, slave: string) => `SPI mode ${mode} timing diagram: the controller sends ${master}, the peripheral answers ${slave}`,
    caption: "The dashed lines are the sampling edges: both sides read the data lines at that instant. A double line means “don't care”; a dashed trace means high-impedance.",
    masterReg: "Controller's shift register",
    masterFlow: "Out of the left end → MOSI; MISO → in at the right end",
    slaveReg: "Peripheral's shift register",
    slaveFlow: "Out of the left end → MISO; MOSI → in at the right end",
    spiMode: "SPI mode",
    mode0: "Mode 0",
    clocks: "Clocks so far",
    masterSends: "Controller sends (hex)",
    masterAria: "Byte the controller sends, hex",
    exchange: "Exchange a byte",
    slaveSends: "Peripheral answers (hex)",
    slaveAria: "Byte the peripheral answers with, hex",
    mode: "Mode",
    modeValue: (mode: string) => `Mode ${mode}`,
    cpolCpha: (cpol: number, cpha: number) => `CPOL = ${cpol}, CPHA = ${cpha}`,
    idle: "Clock when idle",
    high: "High",
    low: "Low",
    edge: "Sampling edge",
    rising: "Rising edge",
    falling: "Falling edge",
    which: (second: boolean) => `The ${second ? "second" : "first"} edge of each period`,
    masterNow: "Controller's register",
    slaveNow: "Peripheral's register",
  },
}

/**
 * The four lines of one byte exchange in SPI mode 0–3 (mode = CPOL·2 + CPHA).
 * Period k (k = 0 is the MSB) has its leading clock edge at slot 2 + 2k and
 * its trailing edge at 3 + 2k.
 *   CPHA 0: data changes on trailing edges, is sampled on leading edges
 *   CPHA 1: data changes on leading edges, is sampled on trailing edges
 */
function buildWaves(mode: number, master: number, slave: number) {
  const cpol = ((mode >> 1) & 1) as 0 | 1
  const cpha = (mode & 1) as 0 | 1
  const active = (1 - cpol) as 0 | 1
  const bitOf = (byte: number, k: number) => ((byte >> (7 - k)) & 1) as 0 | 1
  const cs: Level[] = []
  const sck: Level[] = []
  const mosi: Level[] = []
  const miso: Level[] = []
  for (let slot = 0; slot < N; slot++) {
    const selected = slot >= 1 && slot <= 18
    cs.push(selected ? 0 : 1)
    sck.push(slot >= 2 && slot <= 17 && slot % 2 === 0 ? active : cpol)
    // which bit sits on the data lines during this slot
    let k = cpha ? Math.floor((slot - 2) / 2) : Math.floor((slot - 1) / 2)
    if (cpha && slot === 18) k = 7 // no clock edge left to shift it away
    const live = selected && k >= 0 && k <= 7
    mosi.push(live ? bitOf(master, k) : "x")
    miso.push(!selected ? "z" : live ? bitOf(slave, k) : "x")
  }
  /** Slot positions of the eight sampling edges. */
  const edges = Array.from({ length: 8 }, (_, k) => (cpha ? 3 : 2) + 2 * k)
  /** Each data bit is valid for one slot either side of its sampling edge. */
  const spans: TimingSpan[] = edges.map((e, k) => ({ from: e - 1, to: e + 1, label: `b${7 - k}` }))
  return { cs, sck, mosi, miso, edges, spans, cpol, cpha }
}

/** Eight cells, MSB on the left. Bits that arrived from the other side are tinted and take that side's colour. */
function ShiftRegister({ title, value, arrived, ownColor, otherColor, caption }: { title: string; value: number; arrived: number; ownColor: string; otherColor: string; caption: string }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-caption">
        <span className="font-medium">{title}</span>
        <span className="tabular text-muted-foreground">{hex(value)}</span>
      </div>
      <div className="flex gap-1">
        {Array.from({ length: 8 }, (_, j) => {
          const foreign = j >= 8 - arrived
          return (
            <span key={j} className={cn("tabular grid h-7 min-w-0 flex-1 place-items-center rounded-sm border text-body font-medium", foreign && "bg-muted")} style={{ color: foreign ? otherColor : ownColor }}>
              {(value >> (7 - j)) & 1}
            </span>
          )
        })}
      </div>
      <p className="mt-1.5 text-caption text-muted-foreground">{caption}</p>
    </div>
  )
}

/**
 * One byte exchanged over SPI: CS, SCK, MOSI and MISO in any of the four
 * modes, the sampling edges marked, and the two shift registers that swap
 * their contents one bit per clock.
 */
export function SpiLab() {
  const t = useCopy(COPY)
  const [mode, setMode] = React.useState<"0" | "1" | "2" | "3">("0")
  const [masterText, setMasterText] = React.useState("A5")
  const [slaveText, setSlaveText] = React.useState("3C")
  /** Bits exchanged so far when the picture stands still. */
  const [step, setStep] = React.useState(3)
  /** Cursor position while the exchange is being played; null when still. */
  const [anim, setAnim] = React.useState<number | null>(null)

  const masterParsed = parseHex(masterText)
  const slaveParsed = parseHex(slaveText)
  const master = masterParsed ?? DEFAULT_MASTER
  const slave = slaveParsed ?? DEFAULT_SLAVE
  const { cs, sck, mosi, miso, edges, spans, cpol, cpha } = React.useMemo(() => buildWaves(Number(mode), master, slave), [mode, master, slave])

  useFrame(
    (dt) =>
      setAnim((p) => {
        if (p == null) return null
        const next = p + dt * SPEED
        return next >= N ? null : next
      }),
    anim != null,
  )

  // k bits have been exchanged once the cursor has passed k sampling edges
  const k = anim == null ? step : edges.filter((e) => e <= anim).length
  const cursor = anim != null ? anim : k === 0 ? 1.5 : k >= 8 ? undefined : edges[k - 1] + 0.5
  const masterNow = ((master << k) | (slave >> (8 - k))) & 0xff
  const slaveNow = ((slave << k) | (master >> (8 - k))) & 0xff
  const rising = cpol === cpha

  let tone: "neutral" | "good" = "neutral"
  let note: string
  if (k === 0) {
    note = t.start(hex(master), hex(slave))
  } else if (k < 8) {
    note = t.middle(k)
  } else {
    tone = "good"
    note = t.done(hex(slave), hex(master), mode, rising)
  }
  const fixes = [masterParsed == null && t.badMaster(hex(DEFAULT_MASTER)), slaveParsed == null && t.badSlave(hex(DEFAULT_SLAVE))].filter(Boolean)
  if (fixes.length) note = `${fixes.join("")}${note}`

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setMode("0")
        setMasterText("A5")
        setSlaveText("3C")
        setStep(3)
        setAnim(null)
      }}
    >
      <LabStage>
        <Timing
          signals={[
            { label: "CS", values: cs, color: catVar("gray") },
            { label: "SCK", values: sck },
            { label: "MOSI", values: mosi, color: MOSI_COLOR },
            { label: "MISO", values: miso, color: MISO_COLOR },
          ]}
          spans={spans}
          marks={edges.map((at) => ({ at, color: trace.good }))}
          cursor={cursor}
          ariaLabel={t.aria(mode, hex(master), hex(slave))}
        />
        <p className="mt-2 text-caption text-muted-foreground">{t.caption}</p>
        <div className="mt-4 grid gap-x-6 gap-y-4 @lg:grid-cols-2">
          <ShiftRegister title={t.masterReg} value={masterNow} arrived={k} ownColor={MOSI_COLOR} otherColor={MISO_COLOR} caption={t.masterFlow} />
          <ShiftRegister title={t.slaveReg} value={slaveNow} arrived={k} ownColor={MISO_COLOR} otherColor={MOSI_COLOR} caption={t.slaveFlow} />
        </div>
      </LabStage>
      <LabControls>
        <ControlField label={t.spiMode}>
          <Segmented
            aria-label={t.spiMode}
            value={mode}
            onValueChange={setMode}
            options={[
              { value: "0", label: t.mode0 },
              { value: "1", label: "1" },
              { value: "2", label: "2" },
              { value: "3", label: "3" },
            ]}
          />
        </ControlField>
        <SliderField
          label={t.clocks}
          value={k}
          onChange={(v) => {
            setAnim(null)
            setStep(Math.round(v))
          }}
          min={0}
          max={8}
          step={1}
          format={(v) => `${v} / 8`}
        />
        <ControlField label={t.masterSends}>
          <span className="tabular text-small text-muted-foreground">0x</span>
          <Input aria-label={t.masterAria} className="w-16" value={masterText} maxLength={4} onChange={(e) => setMasterText(e.target.value)} />
          <Button
            onClick={() => {
              setStep(8)
              setAnim(0)
            }}
          >
            {t.exchange}
          </Button>
        </ControlField>
        <ControlField label={t.slaveSends}>
          <span className="tabular text-small text-muted-foreground">0x</span>
          <Input aria-label={t.slaveAria} className="w-16" value={slaveText} maxLength={4} onChange={(e) => setSlaveText(e.target.value)} />
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={t.mode} value={t.modeValue(mode)} sub={t.cpolCpha(cpol, cpha)} />
        <Readout label={t.idle} value={cpol ? t.high : t.low} />
        <Readout label={t.edge} value={rising ? t.rising : t.falling} sub={t.which(cpha === 1)} color={trace.good} />
        <Readout label={t.masterNow} value={hex(masterNow)} color={MOSI_COLOR} />
        <Readout label={t.slaveNow} value={hex(slaveNow)} color={MISO_COLOR} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
