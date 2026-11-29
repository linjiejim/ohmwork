import { BoardMap } from "../kit"
import { Arrow } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * The UNO as five blocks plus its connectors. Canvas 600 × 260.
 *   connectors (plain): DC 20…120 × 20…64, USB 20…120 × 176…220, headers 520…590 × 190…230
 *   blocks: power 160…300 × 14…70, serial 160…300 × 170…226, mcu 380…490 × 70…170,
 *           reset 390…490 × 200…248, led 520…590 × 20…68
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

export function UnoMap() {
  const t = useCopy(COPY)
  const b = t.blocks
  return (
    <BoardMap
      board="arduino-uno"
      title={t.title}
      hint={t.hint}
      width={600}
      height={260}
      label={t.label}
      blocks={[
        { id: "power", name: b.power, part: "U1 · U5A · T1", x: 160, y: 14, w: 140, h: 56 },
        { id: "serial", name: b.serial, part: "U3 16U2", x: 160, y: 170, w: 140, h: 56 },
        { id: "mcu", name: b.mcu, part: "ATmega328P", x: 380, y: 70, w: 110, h: 100 },
        { id: "reset", name: b.reset, part: "C5 · RN1D", x: 390, y: 200, w: 100, h: 48 },
        { id: "led", name: b.led, part: "U5B", x: 520, y: 20, w: 70, h: 48 },
      ]}
    >
      <Plain x={20} y={20} w={100} h={44} name={t.dc} />
      <Plain x={20} y={176} w={100} h={44} name={t.usb} />
      <Plain x={520} y={190} w={70} h={40} name={t.headers} />
      <Arrow from={[120, 42]} to={[160, 42]} />
      <Arrow from={[120, 198]} to={[160, 198]} label="D+ D−" />
      <Arrow from={[90, 176]} to={[200, 70]} label="VBUS" labelSide={-1} />
      <Arrow from={[300, 42]} to={[380, 96]} label="+5V" />
      <Arrow from={[300, 184]} to={[380, 140]} label="TX RX" />
      <Arrow from={[300, 214]} to={[390, 224]} label="DTR" labelSide={-1} />
      <Arrow from={[440, 200]} to={[440, 170]} label="RESET" />
      <Arrow from={[490, 96]} to={[520, 56]} label="D13" />
      <Arrow from={[490, 150]} to={[520, 200]} />
    </BoardMap>
  )
}
