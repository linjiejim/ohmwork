import { BoardMap, MapArrow, MapConnector } from "../kit"
import { useCopy } from "@/i18n/react"
import { lazySolid } from "@/lab"

/** The board in 3D with its tour: its own chunk with three.js, fetched only when the reader asks for it. */
const PicoSolid = lazySolid(() => import("./Solid"))

/*
 * The Pico as six blocks plus its connectors, on three rows (y 44, 140, 236). Canvas 600 × 280; every arrow runs
 * straight or turns at a right angle.
 *   connectors (dashed): USB 14…90 × 118…162, headers 442…588 × 118…162
 *   left column: power 130…260 × 16…72, sense 130…260 × 112…168, usb 130…260 × 208…264
 *   core (RP2040) 302…398 × 16…264, spanning all three rows, so everything meets it in a straight line
 *   right column: clock 442…588 × 16…72, flash 442…588 × 208…264 (wide enough for "Flash and BOOTSEL";
 *   blocks 56 high keep the name clear of the tick)
 */
const COPY = {
  zh: {
    title: "整块板子：点一块跳过去",
    hint: "一块 Pico 拆开来就这几块。读完一块，它会打上勾。",
    label:
      "Raspberry Pi Pico 的功能框图：USB 口的 VBUS 进电源块，电源块经升降压芯片给 RP2040 供 3.3 V；电压检测块量 VBUS 和 VSYS；USB 数据线直接进 RP2040；12 MHz 晶振给 RP2040 时钟；RP2040 经 QSPI 读外置闪存，旁边是 BOOTSEL 按键；RP2040 的 GPIO 引到排针",
    usb: "USB 口",
    headers: "排针",
    blocks: { power: "电源", sense: "电压检测", usb: "USB 数据线", core: "芯片供电", clock: "时钟", flash: "闪存和 BOOTSEL" },
  },
  en: {
    title: "The whole board: click a block to jump to it",
    hint: "Taken apart, a Pico is just these few blocks. Each one gets a tick once you've read it.",
    label:
      "Block diagram of the Raspberry Pi Pico: VBUS from the USB port goes into the power block, which feeds the RP2040 3.3 V through a buck-boost chip; the voltage-sensing block measures VBUS and VSYS; the USB data lines go straight into the RP2040; a 12 MHz crystal clocks the RP2040; the RP2040 reads the external flash over QSPI, with the BOOTSEL button beside it; the RP2040's GPIOs go to the headers",
    usb: "USB port",
    headers: "Headers",
    blocks: { power: "Power", sense: "Voltage sensing", usb: "USB data lines", core: "Chip power", clock: "Clock", flash: "Flash and BOOTSEL" },
  },
}

export function PicoMap() {
  const t = useCopy(COPY)
  const b = t.blocks
  return (
    <BoardMap
      board="raspberry-pi-pico"
      title={t.title}
      hint={t.hint}
      width={600}
      height={280}
      label={t.label}
      solid={PicoSolid}
      blocks={[
        { id: "power", name: b.power, part: "U2 RT6150", x: 130, y: 16, w: 130, h: 56 },
        { id: "sense", name: b.sense, part: "R5 · R6 · Q1", x: 130, y: 112, w: 130, h: 56 },
        { id: "core", name: b.core, part: "RP2040", x: 302, y: 16, w: 96, h: 248 },
        { id: "clock", name: b.clock, part: "X1 12 MHz", x: 442, y: 16, w: 146, h: 56 },
        { id: "flash", name: b.flash, part: "U3 · SW1", x: 442, y: 208, w: 146, h: 56 },
        { id: "usb", name: b.usb, part: "R12 · R13", x: 130, y: 208, w: 130, h: 56 },
      ]}
    >
      <MapConnector x={14} y={118} w={76} h={44} name={t.usb} />
      <MapConnector x={442} y={118} w={146} h={44} name={t.headers} />
      <MapArrow points={[[52, 118], [52, 44], [130, 44]]} label="VBUS" at={[91, 36]} />
      <MapArrow points={[[52, 162], [52, 236], [130, 236]]} label="D+ D−" at={[91, 228]} />
      <MapArrow points={[[195, 72], [195, 112]]} label="VSYS" at={[203, 96]} anchor="start" />
      <MapArrow points={[[260, 44], [302, 44]]} label="3V3" at={[281, 36]} />
      <MapArrow points={[[260, 140], [302, 140]]} />
      <MapArrow points={[[260, 236], [302, 236]]} />
      <MapArrow points={[[442, 44], [398, 44]]} />
      <MapArrow points={[[398, 140], [442, 140]]} label="GPIO" at={[420, 132]} />
      <MapArrow points={[[442, 236], [398, 236]]} label="QSPI" at={[420, 228]} />
    </BoardMap>
  )
}
