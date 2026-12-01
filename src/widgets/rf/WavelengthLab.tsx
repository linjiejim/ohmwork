import * as React from "react"
import { useCopy } from "@/i18n/react"
import { catVar } from "jim-learn/kit/lib"
import { Button, ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, PlayButton, Readout, SliderField, TAU, Tex, formatSI, trace, usePlayback, useTime } from "@/lab"
import { C0, Canvas, formatLength } from "./kit"

const F_MIN = 1e5
const F_MAX = 1e11
const DECADES = 6

const LICENSED = catVar("purple")
const FREE = catVar("teal")

type BandId = "mw" | "nfc" | "fm" | "433" | "868" | "915" | "gnss" | "cell" | "2g4" | "wifi5" | "mmw" | "60g" | "radar"

interface Band {
  id: BandId
  /** Has a quick-jump button (its text is in COPY.chips); bands without one are only found by dragging. */
  chip?: boolean
  /** 0: licensed services (upper row). 1: licence-free bands (lower row). */
  row: 0 | 1
  /** [low, high] in Hz. A service may own several pieces. */
  ranges: [number, number][]
  /** Where the button lands. */
  jump: number
}

/* Allocations differ by country; these are the commonly quoted edges. */
const BANDS: Band[] = [
  { id: "mw", chip: true, row: 0, ranges: [[526.5e3, 1606.5e3]], jump: 1e6 },
  { id: "nfc", chip: true, row: 1, ranges: [[13.553e6, 13.567e6]], jump: 13.56e6 },
  { id: "fm", chip: true, row: 0, ranges: [[87.5e6, 108e6]], jump: 98e6 },
  { id: "433", chip: true, row: 1, ranges: [[433.05e6, 434.79e6]], jump: 433.92e6 },
  { id: "868", chip: true, row: 1, ranges: [[863e6, 870e6]], jump: 868e6 },
  { id: "915", chip: true, row: 1, ranges: [[902e6, 928e6]], jump: 915e6 },
  { id: "gnss", chip: true, row: 0, ranges: [[1559e6, 1610e6]], jump: 1575.42e6 },
  {
    id: "cell",
    chip: true,
    row: 0,
    ranges: [
      [703e6, 960e6],
      [1710e6, 2200e6],
      [2300e6, 2400e6],
      [2496e6, 2690e6],
      [3300e6, 4200e6],
      [4400e6, 5000e6],
    ],
    jump: 1.8e9,
  },
  { id: "2g4", chip: true, row: 1, ranges: [[2400e6, 2483.5e6]], jump: 2.45e9 },
  { id: "wifi5", chip: true, row: 1, ranges: [[5150e6, 5850e6]], jump: 5.5e9 },
  { id: "mmw", chip: true, row: 0, ranges: [[24.25e9, 29.5e9]], jump: 28e9 },
  { id: "60g", row: 1, ranges: [[57e9, 66e9]], jump: 60e9 },
  { id: "radar", row: 0, ranges: [[76e9, 81e9]], jump: 77e9 },
]

/* ITU band names (in COPY.itu). Each runs from the previous `to` up to its own. */
const ITU = [
  { to: 3e5, code: "LF" },
  { to: 3e6, code: "MF" },
  { to: 3e7, code: "HF" },
  { to: 3e8, code: "VHF" },
  { to: 3e9, code: "UHF" },
  { to: 3e10, code: "SHF" },
  { to: Infinity, code: "EHF" },
] as const
type ItuCode = (typeof ITU)[number]["code"]
type Size = "towerHundreds" | "tower" | "whip" | "rod" | "board" | "fingernail" | "package"

const COPY = {
  zh: {
    chips: {
      mw: "中波广播",
      nfc: "NFC",
      fm: "调频广播",
      "433": "433 MHz",
      "868": "868 MHz",
      "915": "915 MHz",
      gnss: "GPS L1",
      cell: "蜂窝",
      "2g4": "2.4 GHz",
      wifi5: "5 GHz Wi-Fi",
      mmw: "5G 毫米波",
    } as Partial<Record<BandId, string>>,
    notes: {
      mw: "中波广播（526.5–1606.5 kHz）：调幅电台。波长几百米，能贴着地面绕过山丘，夜里还会被电离层反射到上千公里外。",
      nfc: "13.56 MHz：NFC 和公交卡、门禁卡。波长 22 m，读卡距离却只有几厘米，靠的是两个线圈之间的磁场耦合，不是辐射出去的电磁波。",
      fm: "调频广播（87.5–108 MHz）：波长约 3 m，基本只能传到看得见的范围，所以每座城市都有自己的发射塔。",
      "433": "433 MHz 免许可频段（433.05–434.79 MHz）：车钥匙、遥控插座、无线门铃。绕射好，但整段只有 1.74 MHz 宽，传不快。",
      "868": "868 MHz（863–870 MHz）：欧洲的免许可频段，LoRa 和无线抄表在用。中国的 LoRa 设备多用 470–510 MHz。",
      "915": "915 MHz（902–928 MHz）：美洲的免许可频段，LoRa、Z-Wave 在用。在中国和欧洲，这一段分给了别的业务，不能随便用。",
      gnss: "卫星导航 L1（1575.42 MHz）：GPS L1 和北斗 B1C 都以它为中心。卫星在两万公里外，信号到地面时比噪声还弱，要靠扩频才能捞出来。",
      cell: "蜂窝移动通信（2G–5G）：各国分配不同，大致集中在 700–960 MHz、1.7–2.7 GHz 和 3.3–5 GHz。运营商买下执照，独占使用。",
      "2g4": "2.4 GHz 免许可频段（2400–2483.5 MHz）：全球通用。Wi-Fi、蓝牙、Zigbee、无线鼠标和微波炉，都挤在这 83.5 MHz 里。",
      wifi5: "5 GHz Wi-Fi（5150–5850 MHz，各国开放的子段不同）：可用带宽是 2.4 GHz 频段的好几倍，更快也更清净，但穿墙更差。",
      mmw: "5G 毫米波（24.25–29.5 GHz 一带）：单个信道就有几百 MHz 宽，速率极高，但一堵墙、一棵树就能挡住。",
      "60g": "60 GHz 免许可频段（57–66 GHz）：WiGig 和手势、存在检测雷达。氧气会吸收这个频率，又穿不了墙，基本只在一个房间里用。",
      radar: "车载毫米波雷达（76–81 GHz）：波长不到 4 mm，一整排天线可以直接做在芯片封装上。",
    } satisfies Record<BandId, string>,
    itu: {
      LF: { name: "低频（长波）", note: "低频（长波）：波长上千米，沿地面能传几千公里，用于导航和授时。可用带宽极小，传不了多少数据。" },
      MF: { name: "中频（中波）", note: "中频：除了中波广播，还有航海通信和业余无线电。波长几百米，天线只能是铁塔或长线。" },
      HF: { name: "高频（短波）", note: "高频（短波）：能被电离层反射回地面，一跳上千公里。短波广播、远洋通信、业余无线电在用。" },
      VHF: { name: "甚高频", note: "甚高频：对讲机、航空通信、调频广播。电离层不再反射，基本按视距传播。" },
      UHF: { name: "特高频", note: "特高频：电视、对讲机、手机、Wi-Fi、蓝牙都在这里。天线只有几厘米到几十厘米，穿墙绕射还过得去，是最拥挤的一段。" },
      SHF: { name: "超高频", note: "超高频（厘米波）：卫星电视、雷达、点对点微波。带宽充裕，但几乎只走直线，怕遮挡。" },
      EHF: { name: "极高频（毫米波）", note: "极高频（毫米波）：带宽极大，但雨、墙甚至树叶都会明显削弱信号，只适合短距离或对准了的波束。" },
    } satisfies Record<ItuCode, { name: string; note: string }>,
    sizes: {
      towerHundreds: "上百米的铁塔",
      tower: "几十米高的塔",
      whip: "几米长的拉杆",
      rod: "一根小棒",
      board: "能画在电路板上",
      fingernail: "指甲盖上能放一排",
      package: "能做进芯片封装",
    } satisfies Record<Size, string>,
    spectrum: "100 kHz 到 100 GHz 的无线电频谱：上排是需要执照的业务，下排是免许可频段，竖线是当前频率",
    wave: (wavelength: string, span: string) => `一列向右传播的电磁波，波长 ${wavelength}，画面宽 ${span}`,
    oneWavelength: "一个波长 λ = ",
    title: "频率、波长与频谱",
    hint: "拖动频率，或者点一个常见频段：看波长怎么变，这个频率被谁占着。",
    licensed: "上排：需要执照的业务",
    free: "下排：免许可频段",
    frequency: "频率 f",
    jump: "跳到常见频段",
    wavelength: "波长",
    antenna: "天线",
    rfRule: "导线比这长就按射频对待",
    band: "所在频段",
    near: "当前频率紧挨着这一段。",
  },
  en: {
    chips: {
      mw: "AM radio",
      nfc: "NFC",
      fm: "FM radio",
      "433": "433 MHz",
      "868": "868 MHz",
      "915": "915 MHz",
      gnss: "GPS L1",
      cell: "Cellular",
      "2g4": "2.4 GHz",
      wifi5: "5 GHz Wi-Fi",
      mmw: "5G mmWave",
    },
    notes: {
      mw: "AM broadcasting (526.5–1606.5 kHz): medium-wave stations. The wavelength is a few hundred meters, so the signal hugs the ground and bends around hills; at night the ionosphere also reflects it more than a thousand kilometers away.",
      nfc: "13.56 MHz: NFC, transit cards and access cards. The wavelength is 22 m, yet a card is read from only a few centimeters away: it works through the magnetic coupling between two coils, not through radiated waves.",
      fm: "FM broadcasting (87.5–108 MHz): the wavelength is about 3 m, and the signal reaches little farther than the line of sight, so every city has its own transmitter tower.",
      "433": "The 433 MHz license-free band (433.05–434.79 MHz): car keys, remote-controlled sockets, wireless doorbells. It bends around obstacles well, but the whole band is only 1.74 MHz wide, so it can't carry data fast.",
      "868": "868 MHz (863–870 MHz): Europe's license-free band, used by LoRa and wireless meter reading. LoRa devices in China mostly use 470–510 MHz.",
      "915": "915 MHz (902–928 MHz): the license-free band in the Americas, used by LoRa and Z-Wave. In China and Europe this range belongs to other services and can't be used freely.",
      gnss: "Satellite navigation L1 (1575.42 MHz): GPS L1 and BeiDou B1C are both centered on it. The satellites are 20,000 km away, and by the time the signal reaches the ground it is weaker than the noise; spread spectrum is what digs it out.",
      cell: "Cellular networks (2G–5G): allocations differ by country, but they cluster around 700–960 MHz, 1.7–2.7 GHz and 3.3–5 GHz. Carriers buy licenses and have the frequencies to themselves.",
      "2g4": "The 2.4 GHz license-free band (2400–2483.5 MHz): the same worldwide. Wi-Fi, Bluetooth, Zigbee, wireless mice and microwave ovens all crowd into these 83.5 MHz.",
      wifi5: "5 GHz Wi-Fi (5150–5850 MHz; each country opens different sub-bands): several times the bandwidth of the 2.4 GHz band, faster and less crowded, but worse at going through walls.",
      mmw: "5G millimeter wave (around 24.25–29.5 GHz): a single channel is hundreds of MHz wide, so the data rate is very high, but one wall or one tree can block it.",
      "60g": "The 60 GHz license-free band (57–66 GHz): WiGig and radar for gestures and presence detection. Oxygen absorbs this frequency and it can't get through walls, so it's mostly used within one room.",
      radar: "Automotive millimeter-wave radar (76–81 GHz): the wavelength is under 4 mm, so a whole row of antennas fits right on the chip package.",
    },
    itu: {
      LF: { name: "Low frequency (long wave)", note: "Low frequency (long wave): wavelengths over a kilometer, and signals that follow the ground for thousands of kilometers, used for navigation and time signals. The available bandwidth is tiny, so it can't carry much data." },
      MF: { name: "Medium frequency (medium wave)", note: "Medium frequency: besides AM broadcasting, there's maritime communication and amateur radio. The wavelength is hundreds of meters, so the antenna has to be a tower or a long wire." },
      HF: { name: "High frequency (shortwave)", note: "High frequency (shortwave): the ionosphere reflects it back to the ground, more than a thousand kilometers per hop. Used by shortwave broadcasting, ocean communication and amateur radio." },
      VHF: { name: "Very high frequency", note: "Very high frequency: walkie-talkies, aviation radio, FM broadcasting. The ionosphere no longer reflects it, so it travels mostly line of sight." },
      UHF: { name: "Ultra high frequency", note: "Ultra high frequency: TV, walkie-talkies, phones, Wi-Fi and Bluetooth all live here. Antennas are a few to a few tens of centimeters, it still gets through walls and around obstacles reasonably well, and it's the most crowded part of the spectrum." },
      SHF: { name: "Super high frequency", note: "Super high frequency (centimeter waves): satellite TV, radar, point-to-point microwave links. Plenty of bandwidth, but it travels almost only in straight lines and is easily blocked." },
      EHF: { name: "Extremely high frequency (millimeter wave)", note: "Extremely high frequency (millimeter waves): huge bandwidth, but rain, walls and even leaves weaken the signal noticeably, so it suits only short distances or carefully aimed beams." },
    },
    sizes: {
      towerHundreds: "A tower over 100 m tall",
      tower: "A tower tens of meters tall",
      whip: "A telescopic rod a few meters long",
      rod: "A short rod",
      board: "Can be drawn on a circuit board",
      fingernail: "A row fits on a fingernail",
      package: "Fits inside a chip package",
    },
    spectrum: "The radio spectrum from 100 kHz to 100 GHz: the upper row is licensed services, the lower row license-free bands, and the vertical line is the current frequency",
    wave: (wavelength: string, span: string) => `An electromagnetic wave traveling to the right, wavelength ${wavelength}, picture ${span} wide`,
    oneWavelength: "One wavelength λ = ",
    title: "Frequency, wavelength and the spectrum",
    hint: "Drag the frequency, or click a common band: see how the wavelength changes and who occupies this frequency.",
    licensed: "Upper row: licensed services",
    free: "Lower row: license-free bands",
    frequency: "Frequency f",
    jump: "Jump to a common band",
    wavelength: "Wavelength",
    antenna: "antenna",
    rfRule: "A wire longer than this is treated as RF",
    band: "Band",
    near: "The frequency is just beside this band. ",
  },
}

const ITU_EDGES = [F_MIN, 3e5, 3e6, 3e7, 3e8, 3e9, 3e10, F_MAX]

/** One slider step is 1.4%, so a band narrower than that is still "hit" when the frequency lands right beside it. */
const NEAR = 1.015

function findBand(f: number): { band: Band; inside: boolean } | undefined {
  const order = [...BANDS.filter((b) => b.row === 1), ...BANDS.filter((b) => b.row === 0)]
  const inside = order.find((b) => b.ranges.some(([lo, hi]) => f >= lo && f <= hi))
  if (inside) return { band: inside, inside: true }
  const near = order.find((b) => b.ranges.some(([lo, hi]) => f >= lo / NEAR && f <= hi * NEAR))
  return near ? { band: near, inside: false } : undefined
}

/** What a quarter-wave antenna of this size looks like in practice. */
function antennaSize(quarter: number): Size {
  if (quarter >= 100) return "towerHundreds"
  if (quarter >= 10) return "tower"
  if (quarter >= 1) return "whip"
  if (quarter >= 0.1) return "rod"
  if (quarter >= 0.01) return "board"
  if (quarter >= 0.001) return "fingernail"
  return "package"
}

const TICKS = ["100 kHz", "1 MHz", "10 MHz", "100 MHz", "1 GHz", "10 GHz", "100 GHz"]

/** The radio spectrum on a log axis: who lives where, and a cursor at the current frequency. */
function SpectrumStrip({ f, activeId }: { f: number; activeId?: string }) {
  const t = useCopy(COPY)
  const ituIndex = ITU.findIndex((b) => f < b.to)
  return (
    <Canvas height={78} label={t.spectrum}>
      {(w) => {
        const x0 = 16
        const pw = w - 32
        const fx = (hz: number) => x0 + (Math.log10(hz / F_MIN) / DECADES) * pw
        const sparse = pw < 420
        const cx = fx(f)
        return (
          <>
            {/* ITU band names */}
            {ITU.map((b, i) => (
              <Label key={b.code} x={(fx(ITU_EDGES[i]) + fx(ITU_EDGES[i + 1])) / 2} y={13} size={12} weight={i === ituIndex ? 600 : 400} color={i === ituIndex ? "var(--foreground)" : "var(--faint-foreground)"}>
                {b.code}
              </Label>
            ))}
            {ITU_EDGES.slice(1, -1).map((edge) => (
              <line key={edge} x1={fx(edge)} x2={fx(edge)} y1={3} y2={56} stroke="var(--border)" strokeWidth={1} />
            ))}
            {/* the two rows */}
            <rect x={x0} y={20} width={pw} height={14} rx={2} fill="var(--muted)" stroke="none" />
            <rect x={x0} y={38} width={pw} height={14} rx={2} fill="var(--muted)" stroke="none" />
            {BANDS.flatMap((b) =>
              b.ranges.map(([lo, hi], i) => {
                const width = Math.max(3, fx(hi) - fx(lo))
                return (
                  <rect
                    key={`${b.id}${i}`}
                    x={(fx(lo) + fx(hi)) / 2 - width / 2}
                    y={b.row === 0 ? 20 : 38}
                    width={width}
                    height={14}
                    rx={1.5}
                    fill={b.row === 0 ? LICENSED : FREE}
                    opacity={b.id === activeId ? 1 : 0.4}
                    stroke="none"
                  />
                )
              }),
            )}
            {/* frequency axis */}
            <line x1={x0} x2={x0 + pw} y1={56} y2={56} stroke="var(--input)" strokeWidth={1} />
            {TICKS.map((text, i) => {
              const x = x0 + (pw * i) / DECADES
              const labelled = !sparse || i % 2 === 0
              return (
                <g key={text}>
                  <line x1={x} x2={x} y1={56} y2={labelled ? 61 : 59} stroke="var(--input)" strokeWidth={1} />
                  {labelled && (
                    <Label x={i === 0 ? x - 6 : i === DECADES ? x + 6 : x} y={74} size={12} anchor={i === 0 ? "start" : i === DECADES ? "end" : "middle"} color="var(--faint-foreground)">
                      {text}
                    </Label>
                  )}
                </g>
              )
            })}
            {/* cursor */}
            <line x1={cx} x2={cx} y1={18} y2={56} strokeWidth={1.5} />
            <path d={`M${cx - 4} 16H${cx + 4}L${cx} 22Z`} fill="currentColor" strokeWidth={1} />
          </>
        )
      }}
    </Canvas>
  )
}

/** A sine wave drifting to the right over a ruler. The ruler re-ranges by decades so 1–10 wavelengths are always on screen. */
function TravellingWave({ wavelength, playing }: { wavelength: number; playing: boolean }) {
  const tt = useCopy(COPY)
  const t = useTime(playing)
  const span = 10 ** Math.ceil(Math.log10(wavelength))
  const cycles = span / wavelength
  return (
    <Canvas height={104} label={tt.wave(formatLength(wavelength), formatLength(span))}>
      {(w) => {
        const x0 = 16
        const pw = w - 32
        const lpx = pw / cycles
        const shift = t * 0.12 * pw
        const n = 240
        let d = ""
        for (let i = 0; i <= n; i++) {
          const x = (pw * i) / n
          const y = 52 - 18 * Math.sin((TAU * (x - shift)) / lpx)
          d += `${i ? "L" : "M"}${(x0 + x).toFixed(1)} ${y.toFixed(1)}`
        }
        return (
          <>
            <Label x={x0} y={12} anchor="start" size={12} muted>
              {tt.oneWavelength}
              {formatLength(wavelength)}
            </Label>
            <path d={`M${x0} 22H${x0 + lpx}M${x0} 18V26M${x0 + lpx} 18V26`} stroke="var(--muted-foreground)" strokeWidth={1.25} />
            <line x1={x0} x2={x0 + pw} y1={52} y2={52} stroke="var(--border)" strokeWidth={1} />
            <path d={d} stroke={trace.voltage} strokeWidth={2} />
            {/* ruler */}
            <line x1={x0} x2={x0 + pw} y1={82} y2={82} stroke="var(--input)" strokeWidth={1} />
            {Array.from({ length: 11 }, (_, i) => {
              const x = x0 + (pw * i) / 10
              return <line key={i} x1={x} x2={x} y1={82} y2={i % 5 === 0 ? 88 : 85} stroke="var(--input)" strokeWidth={1} />
            })}
            <Label x={x0} y={101} anchor="start" size={12} color="var(--faint-foreground)">
              0
            </Label>
            <Label x={x0 + pw / 2} y={101} size={12} color="var(--faint-foreground)">
              {formatLength(span / 2)}
            </Label>
            <Label x={x0 + pw} y={101} anchor="end" size={12} color="var(--faint-foreground)">
              {formatLength(span)}
            </Label>
          </>
        )
      }}
    </Canvas>
  )
}

/** Frequency → wavelength → antenna size, on a map of who uses which part of the spectrum. */
export function WavelengthLab() {
  const t = useCopy(COPY)
  const [f, setF] = React.useState(2.45e9)
  const playback = usePlayback()
  const wavelength = C0 / f
  const hit = findBand(f)
  const itu = ITU.find((b) => f < b.to) ?? ITU[ITU.length - 1]
  return (
    <Lab title={t.title} hint={t.hint} actions={<PlayButton playback={playback} />} onReset={() => setF(2.45e9)}>
      <LabStage>
        <div className="flex flex-col gap-4">
          <TravellingWave wavelength={wavelength} playing={playback.playing} />
          <div>
            <SpectrumStrip f={f} activeId={hit?.band.id} />
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: LICENSED }} />
                {t.licensed}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: FREE }} />
                {t.free}
              </span>
            </div>
          </div>
        </div>
      </LabStage>
      <LabControls columns={1}>
        <SliderField label={t.frequency} value={f} onChange={setF} min={F_MIN} max={F_MAX} log format={(v) => formatSI(v, "Hz", 6)} />
        <ControlField label={t.jump}>
          {BANDS.filter((b) => b.chip).map((b) => (
            <Button key={b.id} size="sm" aria-pressed={hit?.band.id === b.id && hit.inside} className={hit?.band.id === b.id ? "border-foreground" : undefined} onClick={() => setF(b.jump)}>
              <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: b.row === 0 ? LICENSED : FREE }} />
              {t.chips[b.id]}
            </Button>
          ))}
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={<>{t.wavelength} <Tex>{String.raw`\lambda = c/f`}</Tex></>} value={formatLength(wavelength)} color={trace.voltage} />
        <Readout label={<><Tex>{String.raw`\lambda/4`}</Tex> {t.antenna}</>} value={formatLength(wavelength / 4)} sub={t.sizes[antennaSize(wavelength / 4)]} />
        <Readout label={<Tex>{String.raw`\lambda/10`}</Tex>} value={formatLength(wavelength / 10)} sub={t.rfRule} />
        <Readout label={t.band} value={itu.code} sub={t.itu[itu.code].name} />
      </LabReadouts>
      <LabNote>{hit ? `${hit.inside ? "" : t.near}${t.notes[hit.band.id]}` : t.itu[itu.code].note}</LabNote>
    </Lab>
  )
}
