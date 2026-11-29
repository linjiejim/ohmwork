import * as React from "react"
import { useCopy } from "@/i18n/react"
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
  SwitchField,
  Timing,
  formatSI,
  trace,
  useFrame,
  type Level,
  type TimingSpan,
} from "@/lab"
import { bin, hex, parseHex } from "./shared"

const DEFAULT_ADDR = 0x48
const DEFAULT_DATA = 0x5a
/** Animation speed of the cursor, slots per second (one bit is three slots). */
const SPEED = 10

const COPY = {
  zh: {
    start: "起始",
    stop: "停止",
    idle: "总线空闲：SCL 和 SDA 都被上拉电阻拉在高电平。",
    startNote: "起始条件：SCL 还是高电平，SDA 先被拉低。所有从机开始听地址。",
    stopNote: "停止条件：SCL 先回到高电平，SDA 再升高。总线空出来了。",
    ack: "应答位：从机把 SDA 拉低，表示「收到」。",
    lastByte: "主机不拉低 SDA（NACK）：这是它要读的最后一个字节。",
    nobody: "应答位：没人拉低 SDA，它停在高电平（NACK）。",
    rw: (level: number) => `读写位 = ${level}：主机要${level ? "读" : "写"}。`,
    addrBit: (name: string, level: number) => `地址位 ${name} = ${level}，高位先发。`,
    dataBit: (name: string, level: number, bySlave: boolean) => `数据位 ${name} = ${level}，由${bySlave ? "从机" : "主机"}送出。`,
    offline: (addr: string) => `地址 ${addr} 上没有从机：第 9 个时钟时没人拉低 SDA，上拉电阻让它留在高电平，这就是 NACK。主机发现后直接发停止条件，数据没有发出去。`,
    read: (data: string) => `读：地址后面的读写位是 1。从机应答后接管 SDA，送出 ${data}（带底色的位都由从机驱动）。主机收完最后一个字节回 NACK，意思是「不用再发了」。`,
    write: (addr: string, data: string) => `写：主机发出地址 ${addr} 和读写位 0，从机拉低 SDA 应答；主机再发数据 ${data}，从机再应答一次，最后是停止条件。`,
    badAddr: (fallback: string) => `地址不是 00–7F 的十六进制数，按 ${fallback} 处理。`,
    badData: (fallback: string) => `数据不是 00–FF 的十六进制数，按 ${fallback} 处理。`,
    reserved: (addr: string, note: string) => `${addr} 落在保留地址里（0x00–0x07 和 0x78–0x7F），普通器件不会用它。${note}`,
    title: "一次 I²C 传输",
    hint: "改地址、读写方向和数据，看两根线上的波形。再把从机拿掉试试。",
    aria: (addr: string, read: boolean) => `I²C 时序图：向地址 ${addr} ${read ? "读" : "写"}一个字节`,
    caption: "带底色的位由从机驱动 SDA。SDA 只在 SCL 为低时变化；只有起始和停止例外。",
    addr: "从机地址（7 位，十六进制）",
    addrAria: "从机地址，十六进制",
    send: "发送一帧",
    data: "数据字节（十六进制）",
    dataAria: "数据字节，十六进制",
    dir: "方向",
    masterWrites: "主机写",
    masterReads: "主机读",
    online: "从机在线",
    onlineHint: "关掉：这个地址上没有器件",
    addr7: "7 位地址",
    binary: (bits: string) => `二进制 ${bits}`,
    firstByte: "线上的第一个字节",
    firstByteSub: "地址左移一位，末位是读写位",
    dataLabel: "数据",
    notSent: "没发出",
    toMaster: "从机 → 主机",
    toSlave: "主机 → 从机",
    unanswered: "地址没人应答",
    pulses: "SCL 脉冲",
    count: (n: number) => `${n} 个`,
    duration: (time: string) => `100 kHz 时约 ${time}`,
  },
  en: {
    start: "Start",
    stop: "Stop",
    idle: "The bus is idle: the pull-up resistors hold both SCL and SDA high.",
    startNote: "Start condition: SCL is still high when SDA is pulled low. Every target starts listening for its address.",
    stopNote: "Stop condition: SCL goes high first, then SDA rises. The bus is free again.",
    ack: "Acknowledge bit: the target pulls SDA low to say “got it”.",
    lastByte: "The controller leaves SDA high (NACK): this is the last byte it wants to read.",
    nobody: "Acknowledge bit: nobody pulls SDA low, so it stays high (NACK).",
    rw: (level: number) => `Read/write bit = ${level}: the controller wants to ${level ? "read" : "write"}.`,
    addrBit: (name: string, level: number) => `Address bit ${name} = ${level}, MSB first.`,
    dataBit: (name: string, level: number, bySlave: boolean) => `Data bit ${name} = ${level}, sent by the ${bySlave ? "target" : "controller"}.`,
    offline: (addr: string) => `There's no target at address ${addr}: at the 9th clock nobody pulls SDA low, and the pull-up keeps it high. That's a NACK. The controller sees it and sends the stop condition right away; the data never goes out.`,
    read: (data: string) => `Read: the read/write bit after the address is 1. Once the target acknowledges, it takes over SDA and sends ${data} (the tinted bits are all driven by the target). After the last byte, the controller answers NACK, meaning “that's enough”.`,
    write: (addr: string, data: string) => `Write: the controller sends address ${addr} and read/write bit 0, and the target acknowledges by pulling SDA low. The controller then sends the data ${data}, the target acknowledges again, and a stop condition ends it.`,
    badAddr: (fallback: string) => `The address isn't a hex number from 00 to 7F, so ${fallback} is used. `,
    badData: (fallback: string) => `The data isn't a hex number from 00 to FF, so ${fallback} is used. `,
    reserved: (addr: string, note: string) => `${addr} is a reserved address (0x00–0x07 and 0x78–0x7F) that ordinary devices don't use. ${note}`,
    title: "One I²C transfer",
    hint: "Change the address, the direction and the data, and watch the waveforms on the two lines. Then try taking the target off the bus.",
    aria: (addr: string, read: boolean) => `I²C timing diagram: ${read ? "reading" : "writing"} one byte ${read ? "from" : "to"} address ${addr}`,
    caption: "In the tinted bits the target drives SDA. SDA changes only while SCL is low; start and stop are the only exceptions.",
    addr: "Target address (7-bit, hex)",
    addrAria: "Target address, hex",
    send: "Send a frame",
    data: "Data byte (hex)",
    dataAria: "Data byte, hex",
    dir: "Direction",
    masterWrites: "Controller writes",
    masterReads: "Controller reads",
    online: "Target on the bus",
    onlineHint: "Off: no device at this address",
    addr7: "7-bit address",
    binary: (bits: string) => `Binary ${bits}`,
    firstByte: "First byte on the bus",
    firstByteSub: "Address shifted left one bit, R/W bit last",
    dataLabel: "Data",
    notSent: "Not sent",
    toMaster: "Target → controller",
    toSlave: "Controller → target",
    unanswered: "No one answered the address",
    pulses: "SCL pulses",
    count: (n: number) => String(n),
    duration: (time: string) => `About ${time} at 100 kHz`,
  },
}

interface Bit {
  name: string
  level: 0 | 1
  /** The slave drives SDA during this bit. */
  bySlave?: boolean
}

/**
 * Build the two waveforms of one single-byte transfer.
 * Every bit takes three slots with SCL low · high · low, so SDA (which only
 * changes at a bit boundary) always changes in the middle of an SCL-low
 * stretch and is steady while SCL is high. Start and stop are the two places
 * where SDA moves while SCL is high.
 */
function buildFrame(addr: number, read: boolean, data: number, online: boolean, words: { start: string; stop: string }) {
  const bits: Bit[] = []
  for (let k = 6; k >= 0; k--) bits.push({ name: `A${k}`, level: ((addr >> k) & 1) as 0 | 1 })
  bits.push({ name: read ? "R" : "W", level: read ? 1 : 0 })
  // 9th clock: the addressed slave pulls SDA low. Nobody there: the pull-up keeps it high.
  bits.push(online ? { name: "ACK", level: 0, bySlave: true } : { name: "NACK", level: 1 })
  if (online) {
    for (let k = 7; k >= 0; k--) bits.push({ name: `D${k}`, level: ((data >> k) & 1) as 0 | 1, bySlave: read })
    // write: the slave acknowledges. read: the master answers NACK after the last byte it wants.
    bits.push(read ? { name: "NACK", level: 1 } : { name: "ACK", level: 0, bySlave: true })
  }

  // idle, idle, START (SDA falls while SCL is high), then SCL goes low
  const scl: Level[] = [1, 1, 1, 0]
  const sda: Level[] = [1, 1, 0, 0]
  const spans: TimingSpan[] = [{ from: 2, to: 4, label: words.start }]
  for (const b of bits) {
    const from = scl.length
    scl.push(0, 1, 0)
    sda.push(b.level, b.level, b.level)
    spans.push({ from, to: from + 3, label: b.name, highlight: b.bySlave })
  }
  // SDA is brought low while SCL is low, SCL rises, then STOP: SDA rises while SCL is high
  const from = scl.length
  scl.push(0, 1, 1, 1, 1)
  sda.push(0, 0, 1, 1, 1)
  spans.push({ from, to: from + 3, label: words.stop })
  return { bits, scl, sda, spans }
}

/**
 * One I²C transfer drawn bit by bit: start, 7-bit address, R/W, ACK, a data
 * byte, ACK, stop. Take the slave off the bus and the address goes
 * unanswered (NACK), so the master stops right there.
 */
export function I2cFrameLab() {
  const t = useCopy(COPY)
  const [addrText, setAddrText] = React.useState("48")
  const [dataText, setDataText] = React.useState("5A")
  const [dir, setDir] = React.useState<"w" | "r">("w")
  const [online, setOnline] = React.useState(true)
  const [pos, setPos] = React.useState<number | null>(null)

  const addrParsed = parseHex(addrText, 0x7f)
  const dataParsed = parseHex(dataText, 0xff)
  const addr = addrParsed ?? DEFAULT_ADDR
  const data = dataParsed ?? DEFAULT_DATA
  const read = dir === "r"
  const { bits, scl, sda, spans } = React.useMemo(() => buildFrame(addr, read, data, online, t), [addr, read, data, online, t])
  const n = scl.length
  const firstByte = (addr << 1) | (read ? 1 : 0)
  const reserved = addr < 0x08 || addr > 0x77

  useFrame(
    (dt) =>
      setPos((p) => {
        if (p == null) return null
        const next = p + dt * SPEED
        return next >= n ? null : next
      }),
    pos != null,
  )

  let tone: "neutral" | "good" | "warn" | "bad" = "neutral"
  let note: string
  if (pos != null) {
    // spans[0] is the start condition, spans[1 … bits.length] the bits, the last one the stop condition
    const idx = spans.findIndex((s) => pos >= s.from && pos < s.to)
    const bit = idx >= 1 && idx <= bits.length ? bits[idx - 1] : undefined
    if (idx < 0) note = t.idle
    else if (idx === 0) note = t.startNote
    else if (!bit) note = t.stopNote
    else if (bit.name === "ACK") note = t.ack
    else if (bit.name === "NACK") note = online ? t.lastByte : t.nobody
    else if (bit.name === "R" || bit.name === "W") note = t.rw(bit.level)
    else if (bit.name.startsWith("A")) note = t.addrBit(bit.name, bit.level)
    else note = t.dataBit(bit.name, bit.level, !!bit.bySlave)
  } else if (!online) {
    tone = "bad"
    note = t.offline(hex(addr))
  } else if (read) {
    note = t.read(hex(data))
  } else {
    note = t.write(hex(addr), hex(data))
  }
  if (pos == null) {
    const fixes = [addrParsed == null && t.badAddr(hex(DEFAULT_ADDR)), dataParsed == null && t.badData(hex(DEFAULT_DATA))].filter(Boolean)
    if (fixes.length) note = `${fixes.join("")}${note}`
    else if (reserved && online) {
      tone = "warn"
      note = t.reserved(hex(addr), note)
    }
  }

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setAddrText("48")
        setDataText("5A")
        setDir("w")
        setOnline(true)
        setPos(null)
      }}
    >
      <LabStage>
        <Timing
          signals={[
            { label: "SCL", values: scl },
            { label: "SDA", values: sda, color: trace.second },
          ]}
          spans={spans}
          cursor={pos ?? undefined}
          minSlot={9}
          ariaLabel={t.aria(hex(addr), read)}
        />
        <p className="mt-2 text-caption text-muted-foreground">{t.caption}</p>
      </LabStage>
      <LabControls>
        <ControlField label={t.addr}>
          <span className="tabular text-small text-muted-foreground">0x</span>
          <Input aria-label={t.addrAria} className="w-16" value={addrText} maxLength={4} onChange={(e) => setAddrText(e.target.value)} />
          <Button onClick={() => setPos(0)}>{t.send}</Button>
        </ControlField>
        <ControlField label={t.data}>
          <span className="tabular text-small text-muted-foreground">0x</span>
          <Input aria-label={t.dataAria} className="w-16" value={dataText} maxLength={4} onChange={(e) => setDataText(e.target.value)} />
        </ControlField>
        <ControlField label={t.dir}>
          <Segmented
            aria-label={t.dir}
            value={dir}
            onValueChange={setDir}
            options={[
              { value: "w", label: t.masterWrites },
              { value: "r", label: t.masterReads },
            ]}
          />
        </ControlField>
        <SwitchField label={t.online} checked={online} onChange={setOnline} hint={t.onlineHint} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.addr7} value={hex(addr)} sub={t.binary(bin(addr, 7))} />
        <Readout label={t.firstByte} value={hex(firstByte)} sub={t.firstByteSub} />
        <Readout label={t.dataLabel} value={online ? hex(data) : t.notSent} sub={online ? (read ? t.toMaster : t.toSlave) : t.unanswered} color={trace.second} />
        <Readout label={t.pulses} value={t.count(bits.length)} sub={t.duration(formatSI(bits.length / 100e3, "s"))} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
