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
  SliderField,
  Timing,
  fixed,
  formatSI,
  sig,
  trace,
  useFrame,
  type Level,
  type TimingMark,
  type TimingSpan,
} from "@/lab"
import { bin, hex } from "./shared"

type Parity = "none" | "even" | "odd"

const COPY = {
  zh: {
    space: "空格",
    start: "起始",
    parityBit: "校验",
    stop: "停止",
    idle: "空闲",
    sending: (name: string, high: boolean, time: string) => `正在发送「${name}」：TX 线是${high ? "高" : "低"}电平，保持 ${time}。`,
    lineIdle: "线路空闲：TX 保持高电平。",
    slipped: (drift: string, from: string, rx: string, lucky: boolean, tx: string, framing: boolean) =>
      `偏差 ${drift}%：误差一位位累积，从「${from}」起，采样点滑进了相邻的位。接收端读到 ${rx}${lucky ? "（这个字符碰巧没读错，换一个就会错）" : `，而不是 ${tx}`}${framing ? "，停止位还读成了 0，报帧错误" : ""}。`,
    exact: "两边波特率完全一致：每个采样点（竖虚线）都落在一位的正中间。",
    drifting: (fast: boolean, drift: string, shift: string, tx: string) =>
      `接收端${fast ? "快" : "慢"} ${drift}%：采样点一位比一位${fast ? "提前" : "滞后"}，到停止位累计偏了 ${shift} 位，还在位内，读到的仍是 ${tx}。`,
    notAscii: (fallback: string, note: string) => `输入框里不是可打印的 ASCII 字符，按 ${fallback} 发送。${note}`,
    title: "一帧串口数据",
    hint: "上面一行是 TX 线上的波形，下面一行是接收端读到的每一位。拖动波特率偏差，看采样点（竖虚线）怎么跑偏。",
    read: "读到",
    aria: (char: string) => `串口帧时序图：字符 ${char}，TX 线和接收端读到的位`,
    caption: "竖虚线是接收端的采样时刻。带底色的位，采样点已经落到别的位上。",
    char: "要发送的字符",
    send: "发送一帧",
    baud: "波特率",
    parity: "校验位",
    none: "无",
    even: "偶校验",
    odd: "奇校验",
    drift: "接收端波特率偏差",
    sent: "发送",
    binary: (bits: string) => `二进制 ${bits}，低位先发`,
    bitTime: "每位时长",
    frame: (n: number, time: string) => `一帧 ${n} 位，${time}`,
    received: "接收端读到",
    framingError: "帧错误：停止位不是 1",
    match: "和发送的一致",
    wrong: "读错了",
    shift: "停止位处的偏移",
    bits: (n: string) => `${n} 位`,
    limit: "超过 0.5 位就采错",
  },
  en: {
    space: "space",
    start: "Start",
    parityBit: "Par.",
    stop: "Stop",
    idle: "Idle",
    sending: (name: string, high: boolean, time: string) => `Sending “${name}”: the TX line is ${high ? "high" : "low"} for ${time}.`,
    lineIdle: "The line is idle: TX stays high.",
    slipped: (drift: string, from: string, rx: string, lucky: boolean, tx: string, framing: boolean) =>
      `${drift}% off: the error builds up bit by bit, and from “${from}” on, the sampling points slip into the neighboring bits. The receiver reads ${rx}${lucky ? " (this character happens to survive; another one wouldn't)" : ` instead of ${tx}`}${framing ? ", and the stop bit is read as 0: a framing error" : ""}.`,
    exact: "Both sides use exactly the same baud rate: every sampling point (dashed line) lands right in the middle of its bit.",
    drifting: (fast: boolean, drift: string, shift: string, tx: string) =>
      `The receiver is ${drift}% ${fast ? "fast" : "slow"}: each sampling point lands a little ${fast ? "earlier" : "later"} than the one before. By the stop bit it's off by ${shift} of a bit, still inside the bit, so it still reads ${tx}.`,
    notAscii: (fallback: string, note: string) => `The box doesn't hold a printable ASCII character, so ${fallback} is sent. ${note}`,
    title: "One UART frame",
    hint: "The top row is the waveform on the TX line; the bottom row is each bit as the receiver reads it. Drag the baud-rate error and watch the sampling points (dashed lines) drift.",
    read: "Read",
    aria: (char: string) => `UART frame timing diagram: character ${char}, the TX line and the bits the receiver reads`,
    caption: "The dashed lines are the receiver's sampling instants. In a tinted bit, the sampling point has already landed on another bit.",
    char: "Character to send",
    send: "Send a frame",
    baud: "Baud rate",
    parity: "Parity bit",
    none: "None",
    even: "Even",
    odd: "Odd",
    drift: "Receiver's baud-rate error",
    sent: "Sent",
    binary: (bits: string) => `Binary ${bits}, LSB first`,
    bitTime: "Bit time",
    frame: (n: number, time: string) => `${n} bits per frame, ${time}`,
    received: "Receiver reads",
    framingError: "Framing error: the stop bit isn't 1",
    match: "Matches what was sent",
    wrong: "Misread",
    shift: "Offset at the stop bit",
    bits: (n: string) => `${n} bits`,
    limit: "Past 0.5 bit, it samples the wrong bit",
  },
}

/** Idle slots drawn before and after the frame. */
const IDLE = 2
/** Animation speed of the "send" cursor, bits per second. */
const SPEED = 3
const DEFAULT_CHAR = "A"

/** "A" → 'A', a space is named so it can be seen. */
function charName(code: number, space: string): string {
  return code === 0x20 ? space : `'${String.fromCharCode(code)}'`
}

/**
 * One UART frame on the wire: idle high, start bit, eight data bits (LSB
 * first), optional parity, stop bit. The receiver runs its own clock from the
 * start edge; a baud-rate mismatch moves its sample points a little more with
 * every bit, until late bits are read from the neighbouring slot.
 */
export function UartFrameLab() {
  const t = useCopy(COPY)
  const [text, setText] = React.useState(DEFAULT_CHAR)
  const [baud, setBaud] = React.useState<"9600" | "115200">("9600")
  const [parity, setParity] = React.useState<Parity>("none")
  const [drift, setDrift] = React.useState(2)
  /** Cursor position in slots while a frame is being "sent"; null shows the whole frame. */
  const [pos, setPos] = React.useState<number | null>(null)

  // only printable ASCII goes on the wire; anything else falls back to "A"
  const typed = text.length === 1 ? text.charCodeAt(0) : -1
  const valid = typed >= 0x20 && typed <= 0x7e
  const byte = valid ? typed : DEFAULT_CHAR.charCodeAt(0)

  // the frame, one entry per bit, in the order it leaves the pin
  const data = Array.from({ length: 8 }, (_, k) => ((byte >> k) & 1) as 0 | 1)
  const ones = data.reduce<number>((a, b) => a + b, 0)
  const frame: { name: string; level: 0 | 1 }[] = [
    { name: t.start, level: 0 },
    ...data.map((level, k) => ({ name: `D${k}`, level })),
    ...(parity === "none" ? [] : [{ name: t.parityBit, level: ((parity === "even" ? ones : ones + 1) % 2) as 0 | 1 }]),
    { name: t.stop, level: 1 },
  ]
  const n = IDLE + frame.length + IDLE

  // receiver: sample k sits (k + 0.5) of ITS bit times after the start edge
  const rate = 1 + drift / 100
  const samples = frame.map((_, k) => {
    const at = (k + 0.5) / rate // in transmitter bit times
    const slot = Math.floor(at)
    const level: 0 | 1 = slot < frame.length ? frame[slot].level : 1 // past the stop bit the line idles high
    return { at, level, ok: slot === k }
  })
  const rxByte = samples.slice(1, 9).reduce((acc, s, k) => acc | (s.level << k), 0)
  const framingError = samples[samples.length - 1].level === 0
  const firstBad = samples.findIndex((s) => !s.ok)
  const lastShift = Math.abs(samples[samples.length - 1].at - (frame.length - 0.5))

  const tx: Level[] = [1, 1, ...frame.map((b) => b.level), 1, 1]
  const rx: Level[] = [1, 1, ...samples.map((s) => s.level), 1, 1]
  const spans: TimingSpan[] = [
    { from: 0, to: IDLE, label: t.idle },
    ...frame.map((b, k) => ({ from: IDLE + k, to: IDLE + k + 1, label: b.name, highlight: !samples[k].ok })),
    { from: n - IDLE, to: n, label: t.idle },
  ]
  const marks: TimingMark[] = samples.map((s) => ({ at: Math.min(n, IDLE + s.at), color: s.ok ? trace.good : trace.power }))

  useFrame(
    (dt) =>
      setPos((p) => {
        if (p == null) return null
        const next = p + dt * SPEED
        return next >= n ? null : next
      }),
    pos != null,
  )

  const bitTime = 1 / Number(baud)
  const sending = pos == null ? null : frame[Math.floor(pos) - IDLE]

  let tone: "neutral" | "good" | "bad" = "neutral"
  let note: string
  if (pos != null) {
    note = sending ? t.sending(sending.name, sending.level === 1, formatSI(bitTime, "s")) : t.lineIdle
  } else if (firstBad >= 0) {
    tone = "bad"
    note = t.slipped(sig(Math.abs(drift)), frame[firstBad].name, hex(rxByte), rxByte === byte, hex(byte), framingError)
  } else if (drift === 0) {
    tone = "good"
    note = t.exact
  } else {
    tone = "good"
    note = t.drifting(drift > 0, sig(Math.abs(drift)), fixed(lastShift, 2), hex(byte))
  }
  if (!valid && pos == null) note = t.notAscii(DEFAULT_CHAR, note)

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setText(DEFAULT_CHAR)
        setBaud("9600")
        setParity("none")
        setDrift(2)
        setPos(null)
      }}
    >
      <LabStage>
        <Timing
          signals={[
            { label: "TX", values: tx },
            { label: t.read, values: rx, color: trace.second },
          ]}
          spans={spans}
          marks={marks}
          cursor={pos ?? undefined}
          minSlot={28}
          ariaLabel={t.aria(charName(byte, t.space))}
        />
        <p className="mt-2 text-caption text-muted-foreground">{t.caption}</p>
      </LabStage>
      <LabControls>
        <ControlField label={t.char}>
          <Input aria-label={t.char} className="w-16 text-center" value={text} onChange={(e) => setText(e.target.value.slice(-1))} />
          <Button onClick={() => setPos(0)}>{t.send}</Button>
        </ControlField>
        <ControlField label={t.baud}>
          <Segmented
            aria-label={t.baud}
            value={baud}
            onValueChange={setBaud}
            options={[
              { value: "9600", label: "9600" },
              { value: "115200", label: "115200" },
            ]}
          />
        </ControlField>
        <ControlField label={t.parity}>
          <Segmented
            aria-label={t.parity}
            value={parity}
            onValueChange={setParity}
            options={[
              { value: "none", label: t.none },
              { value: "even", label: t.even },
              { value: "odd", label: t.odd },
            ]}
          />
        </ControlField>
        <SliderField label={t.drift} value={drift} onChange={setDrift} min={-10} max={10} step={0.5} format={(v) => `${v > 0 ? "+" : ""}${sig(v)}%`} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.sent} value={`${charName(byte, t.space)} = ${hex(byte)}`} sub={t.binary(bin(byte))} />
        <Readout label={t.bitTime} value={formatSI(bitTime, "s")} sub={t.frame(frame.length, formatSI(frame.length * bitTime, "s"))} />
        <Readout
          label={t.received}
          value={`${hex(rxByte)}${rxByte >= 0x20 && rxByte <= 0x7e ? ` ${charName(rxByte, t.space)}` : ""}`}
          sub={framingError ? t.framingError : rxByte === byte ? t.match : t.wrong}
          color={trace.second}
        />
        <Readout label={t.shift} value={t.bits(fixed(lastShift, 2))} sub={t.limit} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
