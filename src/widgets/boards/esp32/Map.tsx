import { BoardMap, MapArrow, MapConnector } from "../kit"
import { useCopy } from "@/i18n/react"
import { lazySolid } from "@/lab"

/** The board in 3D with its tour: its own chunk with three.js, fetched only when the reader asks for it. */
const Esp32Solid = lazySolid(() => import("./Solid"))

/*
 * ESP32-DevKitC V4 as six blocks plus its connectors. Canvas 600 × 300; every arrow runs straight or turns at a
 * right angle.
 *   connectors (dashed): Micro USB 20…100 × 118…162, headers 520…590 × 246…286
 *   blocks: power 150…290 × 20…76, usb 150…290 × 112…168, auto 150…290 × 222…278,
 *           en 340…440 × 166…212, boot 340…440 × 232…278, module 480…580 × 20…220
 *   DTR RTS is named left of its arrow, clear of the EN line
 *   straight: power → module (3V3, y 48), usb → module (TX RX, y 140), auto → boot (IO0, y 255), en → module
 *   one turn: USB → power (VBUS), auto → en (EN, up from auto's top), boot → module (into its bottom, left of
 *   the headers arrow)
 */
const COPY = {
  zh: {
    title: "整块板子：点一块跳过去",
    hint: "一块 ESP32-DevKitC 拆开来就这几块。读完一块，它会打上勾。",
    label:
      "ESP32-DevKitC 的功能框图：Micro USB 进来的电经过电源块变成 3.3 V 给模组供电；USB 转串口芯片和模组之间是串口，它的 DTR、RTS 经自动下载电路控制模组的 EN 和 IO0；EN 复位电路和启动脚接在模组上，模组的引脚引到排针",
    usb: "Micro USB",
    headers: "排针",
    blocks: { power: "电源", usb: "USB 转串口", auto: "自动下载", en: "EN 复位", boot: "启动脚", module: "模组" },
  },
  en: {
    title: "The whole board: click a block to jump to it",
    hint: "Taken apart, an ESP32-DevKitC is just these few blocks. Each one gets a tick once you've read it.",
    label:
      "Block diagram of the ESP32-DevKitC: power from the Micro USB port goes through the power block, which makes 3.3 V for the module; serial lines run between the USB-to-serial chip and the module, and the chip's DTR and RTS control the module's EN and IO0 through the auto-program circuit; the EN reset circuit and the strapping pins connect to the module, and the module's pins go to the headers",
    usb: "Micro USB",
    headers: "Headers",
    blocks: { power: "Power", usb: "USB-to-serial", auto: "Auto-program", en: "EN reset", boot: "Strapping", module: "Module" },
  },
}

export function Esp32Map() {
  const t = useCopy(COPY)
  const b = t.blocks
  return (
    <BoardMap
      board="esp32-devkitc"
      title={t.title}
      hint={t.hint}
      width={600}
      height={300}
      label={t.label}
      solid={Esp32Solid}
      blocks={[
        { id: "usb", name: b.usb, part: "U1 CP2102N", x: 150, y: 112, w: 140, h: 56 },
        { id: "auto", name: b.auto, part: "Q1 · Q2", x: 150, y: 222, w: 140, h: 56 },
        { id: "en", name: b.en, part: "R11 · C9", x: 340, y: 166, w: 100, h: 46 },
        { id: "boot", name: b.boot, part: "IO0 · SW1", x: 340, y: 232, w: 100, h: 46 },
        { id: "power", name: b.power, part: "D3 · U2", x: 150, y: 20, w: 140, h: 56 },
        { id: "module", name: b.module, part: "WROOM-32E", x: 480, y: 20, w: 100, h: 200 },
      ]}
    >
      <MapConnector x={20} y={118} w={80} h={44} name={t.usb} />
      <MapConnector x={520} y={246} w={70} h={40} name={t.headers} />
      <MapArrow points={[[60, 118], [60, 48], [150, 48]]} label="VBUS" at={[105, 40]} />
      <MapArrow points={[[100, 140], [150, 140]]} label="D+ D−" at={[125, 132]} />
      <MapArrow points={[[290, 48], [480, 48]]} label="3V3" at={[385, 40]} />
      <MapArrow points={[[290, 140], [480, 140]]} label="TX RX" at={[385, 132]} />
      <MapArrow points={[[220, 168], [220, 222]]} label="DTR RTS" at={[212, 200]} anchor="end" />
      <MapArrow points={[[270, 222], [270, 189], [340, 189]]} label="EN" at={[305, 181]} />
      <MapArrow points={[[290, 255], [340, 255]]} label="IO0" at={[315, 247]} />
      <MapArrow points={[[440, 189], [480, 189]]} />
      <MapArrow points={[[440, 255], [494, 255], [494, 220]]} />
      <MapArrow points={[[555, 220], [555, 246]]} />
    </BoardMap>
  )
}
