import * as React from "react"
import { useCopy } from "@/i18n/react"
import { ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, Segmented, Select, SliderField, fixed, formatSI, sig, trace } from "@/lab"
import { formatDb } from "./kit"

/** Free-space path loss in dB, distance in metres, frequency in MHz. */
function fspl(metres: number, mhz: number) {
  return 20 * Math.log10(metres / 1000) + 20 * Math.log10(mhz) + 32.44
}

type Rx = "wifi" | "ble" | "zigbee" | "lora"

/* Typical receiver sensitivities (order of magnitude; real parts vary by a few dB with data rate and chip). */
const RECEIVERS: { value: Rx; name: string; dbm: number }[] = [
  { value: "wifi", name: "Wi-Fi", dbm: -75 },
  { value: "ble", name: "BLE", dbm: -95 },
  { value: "zigbee", name: "Zigbee", dbm: -100 },
  { value: "lora", name: "LoRa SF12", dbm: -137 },
]

const BANDS = [
  { value: "433", label: "433" },
  { value: "868", label: "868" },
  { value: "2400", label: "2400" },
  { value: "5800", label: "5800" },
]

const D_MIN = 1
const D_MAX = 20_000

function formatDistance(metres: number) {
  if (metres >= 999.5) return `${sig(metres / 1000, 3)} km`
  if (metres >= 0.995) return `${sig(metres, 3)} m`
  return `${sig(metres * 100, 2)} cm`
}

const INITIAL = { tx: 0, gt: 0, gr: 0, band: "2400", distance: 10, extra: 0, receiver: "ble" }

const COPY = {
  zh: {
    receivers: {
      wifi: "Wi-Fi 高速率：约 −75 dBm",
      ble: "蓝牙 BLE：约 −95 dBm",
      zigbee: "Zigbee：约 −100 dBm",
      lora: "LoRa SF12：约 −137 dBm",
    } satisfies Record<Rx, string>,
    lost: (pr: string, below: string) => `接收功率 ${pr} 比灵敏度还低 ${below} dB：收不到。缩短距离、加大功率、换高增益天线，或者换一种更灵敏（也更慢）的技术。`,
    thin: (m: string) => `余量只有 ${m} dB：纸面上能通，但有人走过、关一扇门就可能掉线。实际设计至少留 10–20 dB 的衰落余量。`,
    good: (m: string, far: string) => `余量 ${m} dB，链路可靠。余量可以拿来换距离：每 6 dB 能让自由空间里的距离翻一倍。${far}`,
    far: "不过几十公里外的「理论最远」只在毫无遮挡时成立，地面上先撞上的是地形和地球曲率。",
    title: "链路预算计算器",
    hint: "拖动距离和额外损耗，看接收功率什么时候跌到灵敏度以下。",
    distanceAxis: "距离 (m)",
    powerAxis: "接收功率 (dBm)",
    received: "接收功率",
    sensitivity: (name: string, dbm: string) => `${name} 灵敏度 ${dbm} dBm`,
    reachLine: (d: string) => `理论最远 ${d}`,
    tx: "发射功率",
    txValue: (dbm: string, w: string) => `${dbm} dBm（${w}）`,
    distance: "距离",
    gt: "发射天线增益",
    gr: "接收天线增益",
    extra: "额外损耗（墙、人体、馈线）",
    band: "频率（MHz）",
    sensitivityField: "接收机灵敏度（典型量级）",
    sensitivityAria: "接收机灵敏度",
    eirpSub: "发射功率 + 发射天线增益",
    fspl: "自由空间路径损耗",
    margin: "链路余量",
    marginSub: (dbm: string) => `接收功率 − 灵敏度（${dbm} dBm）`,
    reach: "理论最远距离",
    reachSub: "自由空间，余量为 0",
  },
  en: {
    receivers: {
      wifi: "Wi-Fi, high data rate: about −75 dBm",
      ble: "Bluetooth LE: about −95 dBm",
      zigbee: "Zigbee: about −100 dBm",
      lora: "LoRa SF12: about −137 dBm",
    },
    lost: (pr: string, below: string) => `The received power, ${pr}, is ${below} dB below the sensitivity: nothing gets through. Shorten the distance, raise the power, use higher-gain antennas, or switch to a more sensitive (and slower) technology.`,
    thin: (m: string) => `Only ${m} dB of margin: it works on paper, but someone walking past or a door closing could drop the link. Real designs leave at least 10–20 dB of fade margin.`,
    good: (m: string, far: string) => `${m} dB of margin: the link is reliable. Margin can be traded for distance: every 6 dB doubles the range in free space.${far}`,
    far: " But a “theoretical range” tens of kilometers away only holds with nothing in the way; on the ground, terrain and the curve of the Earth get in the way first.",
    title: "Link budget calculator",
    hint: "Drag the distance and the extra loss, and see when the received power drops below the sensitivity.",
    distanceAxis: "Distance (m)",
    powerAxis: "Received power (dBm)",
    received: "Received power",
    sensitivity: (name: string, dbm: string) => `${name} sensitivity ${dbm} dBm`,
    reachLine: (d: string) => `Max range ${d}`,
    tx: "Transmit power",
    txValue: (dbm: string, w: string) => `${dbm} dBm (${w})`,
    distance: "Distance",
    gt: "Transmit antenna gain",
    gr: "Receive antenna gain",
    extra: "Extra loss (walls, bodies, feed line)",
    band: "Frequency (MHz)",
    sensitivityField: "Receiver sensitivity (typical)",
    sensitivityAria: "Receiver sensitivity",
    eirpSub: "transmit power + transmit antenna gain",
    fspl: "Free-space path loss",
    margin: "Link margin",
    marginSub: (dbm: string) => `received power − sensitivity (${dbm} dBm)`,
    reach: "Theoretical max range",
    reachSub: "free space, zero margin",
  },
}

/** A link budget you can drag: everything in dB adds up to the received power, compared against what the receiver needs. */
export function LinkBudgetLab() {
  const t = useCopy(COPY)
  const [s, setS] = React.useState(INITIAL)
  const set =
    <K extends keyof typeof INITIAL>(key: K) =>
    (v: (typeof INITIAL)[K]) =>
      setS((old) => ({ ...old, [key]: v }))

  const mhz = Number(s.band)
  const receiver = RECEIVERS.find((r) => r.value === s.receiver) ?? RECEIVERS[1]
  const eirp = s.tx + s.gt
  const received = (metres: number) => eirp + s.gr - fspl(metres, mhz) - s.extra
  const loss = fspl(s.distance, mhz)
  const pr = received(s.distance)
  const margin = pr - receiver.dbm
  // the distance at which the margin runs out: solve FSPL(d) = EIRP + Gr − extra − sensitivity
  const reach = 1000 * 10 ** ((eirp + s.gr - s.extra - receiver.dbm - 32.44 - 20 * Math.log10(mhz)) / 20)

  const note: { tone: "good" | "warn" | "bad"; text: string } =
    margin < 0
      ? { tone: "bad", text: t.lost(formatDb(pr, "dBm"), fixed(-margin, 1)) }
      : margin < 10
        ? { tone: "warn", text: t.thin(fixed(margin, 1)) }
        : { tone: "good", text: t.good(fixed(margin, 1), reach > D_MAX ? t.far : "") }

  return (
    <Lab title={t.title} hint={t.hint} onReset={() => setS(INITIAL)}>
      <LabStage>
        <Plot
          height={240}
          x={{ min: D_MIN, max: D_MAX, log: true, label: t.distanceAxis }}
          y={{ min: -160, max: 40, label: t.powerAxis }}
          series={[
            { fn: received, label: t.received, color: trace.voltage },
            { fn: () => receiver.dbm, label: t.sensitivity(receiver.name, fixed(receiver.dbm, 0)), color: trace.ref, dashed: true },
          ]}
          lines={reach >= D_MIN && reach <= D_MAX ? [{ x: reach, label: t.reachLine(formatDistance(reach)) }] : []}
          markers={[{ x: s.distance, y: pr, label: formatDb(pr, "dBm"), color: trace.voltage }]}
        />
      </LabStage>
      <LabControls>
        <SliderField label={t.tx} value={s.tx} onChange={set("tx")} min={-10} max={30} step={1} format={(v) => t.txValue(fixed(v, 0), formatSI(10 ** (v / 10) / 1000, "W"))} color={trace.voltage} />
        <SliderField label={t.distance} value={s.distance} onChange={set("distance")} min={D_MIN} max={D_MAX} log unit="m" />
        <SliderField label={t.gt} value={s.gt} onChange={set("gt")} min={-5} max={12} step={0.5} unit="dBi" />
        <SliderField label={t.gr} value={s.gr} onChange={set("gr")} min={-5} max={12} step={0.5} unit="dBi" />
        <SliderField label={t.extra} value={s.extra} onChange={set("extra")} min={0} max={60} step={1} unit="dB" color={trace.power} />
        <ControlField label={t.band}>
          <Segmented size="sm" value={s.band} onValueChange={set("band")} options={BANDS} aria-label={t.band} />
        </ControlField>
        <ControlField label={t.sensitivityField}>
          <Select options={RECEIVERS.map((r) => ({ value: r.value, label: t.receivers[r.value] }))} value={s.receiver} onValueChange={set("receiver")} aria-label={t.sensitivityAria} className="w-full" />
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label="EIRP" value={formatDb(eirp, "dBm")} sub={t.eirpSub} />
        <Readout label={t.fspl} value={formatDb(loss)} />
        <Readout label={t.received} value={formatDb(pr, "dBm")} color={trace.voltage} />
        <Readout label={t.margin} value={formatDb(margin)} sub={t.marginSub(fixed(receiver.dbm, 0))} />
        <Readout label={t.reach} value={formatDistance(reach)} sub={t.reachSub} />
      </LabReadouts>
      <LabNote tone={note.tone}>{note.text}</LabNote>
    </Lab>
  )
}
