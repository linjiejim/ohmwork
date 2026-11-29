import { BoardMap } from "../kit"
import { Arrow, Label } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * ESP32-DevKitC V4 as six blocks plus its connectors. Canvas 600 × 300.
 *   connectors (plain): Micro USB 20…100 × 118…162, headers 480…580 × 246…286
 *   blocks: power 150…290 × 20…76, usb 150…290 × 112…168, auto 150…290 × 222…278,
 *           en 340…440 × 166…212, boot 340…440 × 232…278, module 480…580 × 20…220
 *   arrows: USB → power (VBUS, label up-left of the shaft), USB → usb (D+ D− under the shaft), power → module (3V3),
 *           usb → module (TX RX), usb ↓ auto (DTR RTS, label right of the shaft), auto → en (EN),
 *           auto → boot (IO0), en → module, boot → module, module ↓ headers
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
}

function Plain({ x, y, w, h, name }: { x: number; y: number; w: number; h: number; name: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="var(--sunken)" stroke="var(--input)" strokeDasharray="4 3" />
      <text x={x + w / 2} y={y + h / 2 + 4.5} textAnchor="middle" fontSize={13} stroke="none" fill="var(--muted-foreground)">
        {name}
      </text>
    </g>
  )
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
      blocks={[
        { id: "usb", name: b.usb, part: "U1 CP2102N", x: 150, y: 112, w: 140, h: 56 },
        { id: "auto", name: b.auto, part: "Q1 · Q2", x: 150, y: 222, w: 140, h: 56 },
        { id: "en", name: b.en, part: "R11 · C9", x: 340, y: 166, w: 100, h: 46 },
        { id: "boot", name: b.boot, part: "IO0 · SW1", x: 340, y: 232, w: 100, h: 46 },
        { id: "power", name: b.power, part: "D3 · U2", x: 150, y: 20, w: 140, h: 56 },
        { id: "module", name: b.module, part: "WROOM-32E", x: 480, y: 20, w: 100, h: 200 },
      ]}
    >
      <Plain x={20} y={118} w={80} h={44} name={t.usb} />
      <Plain x={480} y={246} w={100} h={40} name={t.headers} />
      <Arrow from={[70, 118]} to={[150, 62]} />
      <Label x={104} y={82} anchor="end" size={12} muted>
        VBUS
      </Label>
      <Arrow from={[100, 140]} to={[150, 140]} label="D+ D−" />
      <Arrow from={[290, 48]} to={[480, 48]} label="3V3" labelSide={-1} />
      <Arrow from={[290, 140]} to={[480, 140]} label="TX RX" labelSide={-1} />
      <Arrow from={[220, 168]} to={[220, 222]} />
      <Label x={228} y={200} anchor="start" size={12} muted>
        DTR RTS
      </Label>
      <Arrow from={[290, 236]} to={[340, 200]} label="EN" labelSide={-1} />
      <Arrow from={[290, 256]} to={[340, 256]} label="IO0" />
      <Arrow from={[440, 189]} to={[480, 189]} />
      <Arrow from={[440, 246]} to={[480, 212]} />
      <Arrow from={[530, 220]} to={[530, 246]} />
    </BoardMap>
  )
}
