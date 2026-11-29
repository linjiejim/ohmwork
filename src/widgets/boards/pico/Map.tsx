import { BoardMap } from "../kit"
import { Arrow, Label } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * The Pico as six blocks plus its connectors. Canvas 600 × 280.
 *   connectors (plain): USB 20…110 × 118…162, headers 510…590 × 118…162
 *   left column: power 160…290 × 16…72, sense 160…290 × 112…168, usb 160…290 × 208…264
 *   middle: clock 350…460 × 16…64, core (RP2040) 350…460 × 100…180, flash 340…470 × 216…264
 *   arrow names are Labels set beside the line (vertical ones at x + 8, the two diagonals out of USB end 12 left
 *   of it), never on the line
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
      blocks={[
        { id: "power", name: b.power, part: "U2 RT6150", x: 160, y: 16, w: 130, h: 56 },
        { id: "sense", name: b.sense, part: "R5 · R6 · Q1", x: 160, y: 112, w: 130, h: 56 },
        { id: "core", name: b.core, part: "RP2040", x: 350, y: 100, w: 110, h: 80 },
        { id: "clock", name: b.clock, part: "X1 12 MHz", x: 350, y: 16, w: 110, h: 48 },
        { id: "flash", name: b.flash, part: "U3 · SW1", x: 340, y: 216, w: 130, h: 48 },
        { id: "usb", name: b.usb, part: "R12 · R13", x: 160, y: 208, w: 130, h: 56 },
      ]}
    >
      <Plain x={20} y={118} w={90} h={44} name={t.usb} />
      <Plain x={510} y={118} w={80} h={44} name={t.headers} />
      <Arrow from={[96, 118]} to={[160, 58]} />
      <Label x={122} y={84} anchor="end" size={12} muted>
        VBUS
      </Label>
      <Arrow from={[96, 162]} to={[160, 222]} />
      <Label x={124} y={208} anchor="end" size={12} muted>
        D+ D−
      </Label>
      <Arrow from={[225, 72]} to={[225, 112]} />
      <Label x={233} y={96} anchor="start" size={12} muted>
        VSYS
      </Label>
      <Arrow from={[290, 50]} to={[350, 118]} label="3V3" />
      <Arrow from={[290, 140]} to={[350, 140]} />
      <Arrow from={[290, 236]} to={[366, 180]} />
      <Arrow from={[405, 64]} to={[405, 100]} />
      <Arrow from={[405, 216]} to={[405, 180]} />
      <Label x={413} y={202} anchor="start" size={12} muted>
        QSPI
      </Label>
      <Arrow from={[460, 140]} to={[510, 140]} label="GPIO" labelSide={-1} />
    </BoardMap>
  )
}
