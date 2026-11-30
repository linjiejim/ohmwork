import * as React from "react"
import { BoardMap, MapArrow, MapConnector, type BoardSolid } from "../kit"
import { useCopy } from "@/i18n/react"
import { UNO_SOLID_COPY, unoFocus, unoScene } from "./solid-copy"

/*
 * The UNO as five blocks plus its connectors. Canvas 600 × 300; every arrow runs straight or turns at a right angle.
 *   connectors (dashed): DC 20…116 × 20…64, USB 20…116 × 168…212, headers 514…592 × 150…190
 *   blocks: power 168…304 × 14…114, serial 168…304 × 162…218, mcu 376…480 × 14…202,
 *           reset 376…480 × 228…284, led 514…592 × 14…70 (blocks 56 high keep a name clear of the tick)
 *   USB → serial → mcu is one straight line (y 190); so is power → mcu (+5V, y 64)
 */
const COPY = {
  zh: {
    title: "整块板子：点一块跳过去",
    hint: "一块 Uno 拆开来就这几块。读完一块，它会打上勾。",
    label: "Arduino Uno 的功能框图：DC 插座和 USB 口进来的电经过电源切换给主芯片供电，USB 转串口芯片和主芯片之间是串口和自动复位，主芯片驱动 L 灯和排针",
    dc: "DC 插座",
    usb: "USB 口",
    headers: "排针",
    blocks: { power: "电源", serial: "USB 转串口", reset: "自动复位", mcu: "主芯片", led: "L 灯" },
  },
  en: {
    title: "The whole board: click a block to jump to it",
    hint: "Taken apart, an Uno is just these few blocks. Each one gets a tick once you've read it.",
    label: "Block diagram of the Arduino Uno: power from the DC jack and the USB port goes through the power switchover to the main chip; the serial lines and auto-reset run between the USB-to-serial chip and the main chip; the main chip drives the L LED and the headers",
    dc: "DC jack",
    usb: "USB port",
    headers: "Headers",
    blocks: { power: "Power", serial: "USB-to-serial", reset: "Auto-reset", mcu: "Main chip", led: "L LED" },
  },
}

export function UnoMap() {
  const t = useCopy(COPY)
  const b = t.blocks
  const s = useCopy(UNO_SOLID_COPY)
  const solid: BoardSolid = React.useMemo(
    () => ({ scene: unoScene, focus: unoFocus(s.labels), about: s.about, parts: s.parts, overview: s.overview, label: s.label }),
    [s],
  )
  return (
    <BoardMap
      board="arduino-uno"
      title={t.title}
      hint={t.hint}
      width={600}
      height={300}
      label={t.label}
      solid={solid}
      blocks={[
        { id: "power", name: b.power, part: "U1 · U5A · T1", x: 168, y: 14, w: 136, h: 100 },
        { id: "serial", name: b.serial, part: "U3 16U2", x: 168, y: 162, w: 136, h: 56 },
        { id: "mcu", name: b.mcu, part: "ATmega328P", x: 376, y: 14, w: 104, h: 188 },
        { id: "reset", name: b.reset, part: "C5 · RN1D", x: 376, y: 228, w: 104, h: 56 },
        { id: "led", name: b.led, part: "U5B", x: 514, y: 14, w: 78, h: 56 },
      ]}
    >
      <MapConnector x={20} y={20} w={96} h={44} name={t.dc} />
      <MapConnector x={20} y={168} w={96} h={44} name={t.usb} />
      <MapConnector x={514} y={150} w={78} h={40} name={t.headers} />
      <MapArrow points={[[116, 42], [168, 42]]} />
      <MapArrow points={[[68, 168], [68, 92], [168, 92]]} label="VBUS" at={[118, 84]} />
      <MapArrow points={[[116, 190], [168, 190]]} label="D+ D−" at={[142, 182]} />
      <MapArrow points={[[304, 64], [376, 64]]} label="+5V" at={[340, 56]} />
      <MapArrow points={[[304, 190], [376, 190]]} label="TX RX" at={[340, 182]} />
      <MapArrow points={[[236, 218], [236, 256], [376, 256]]} label="DTR" at={[306, 248]} />
      <MapArrow points={[[428, 228], [428, 202]]} label="RESET" at={[436, 219]} anchor="start" />
      <MapArrow points={[[480, 42], [514, 42]]} label="D13" at={[497, 34]} />
      <MapArrow points={[[480, 170], [514, 170]]} />
    </BoardMap>
  )
}
