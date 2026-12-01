import * as React from "react"
import { useCopy } from "@/i18n/react"
import { catVar } from "jim-learn/kit/lib"
import { ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Readout, Schematic, Segmented } from "@/lab"

/*
 * Cross-section of a 2-layer and a 4-layer board. Not to scale: 35 μm of
 * copper on a 1.6 mm board would be a hairline.
 *
 * Canvas 320 × 190. The section spans x 16..180; labels start at x 194.
 *   y  30..37   solder mask (top)          (opening over the pad at x 134..168)
 *   y  37..46   top copper:  trace 20..42, via pad 48..80, trace 96..120, pad 136..166
 *   y  46..148  FR-4          4-layer only: plane L2 at y 62..71, plane L3 at y 123..132,
 *                              both with a clearance hole (50..78) around the via
 *   y 148..157  bottom copper: via pad 48..80, trace 92..160
 *   y 157..164  solder mask (bottom)
 *   via: barrel walls x 56..59 and 69..72 from y 37 to 157, hole 59..69
 *   silkscreen: x 22..44, y 25.5..30
 *   call-outs above the board (baseline y 14): 丝印 at x 33, 过孔 at x 64, 焊盘 at x 151
 */
const XL = 16
const XR = 180
const COPPER = catVar("amber")
const MASK = catVar("green")
const FR4 = catVar("gray")

type Layers = "2" | "4"

interface Callout {
  /** Vertical centre of the band this label points at. */
  at: number
  /** Baseline of the label text. */
  y: number
}

/** Where each layer name goes; the names themselves are in COPY.layers, in the same order. */
const LABELS: Record<Layers, Callout[]> = {
  "2": [
    { at: 33.5, y: 36 },
    { at: 41.5, y: 53.5 },
    { at: 97, y: 101 },
    { at: 152.5, y: 149 },
    { at: 160.5, y: 176 },
  ],
  "4": [
    { at: 33.5, y: 36 },
    { at: 41.5, y: 53.5 },
    { at: 54, y: 71 },
    { at: 66.5, y: 88.5 },
    { at: 97, y: 106 },
    { at: 127.5, y: 123.5 },
    { at: 140, y: 141 },
    { at: 152.5, y: 158.5 },
    { at: 160.5, y: 176 },
  ],
}

const COPY = {
  zh: {
    layers: {
      "2": ["阻焊（绿油）", "顶层铜：走线和焊盘", "FR-4 基材", "底层铜", "阻焊"],
      "4": ["阻焊（绿油）", "L1 顶层：信号", "半固化片", "L2：地平面", "FR-4 芯板", "L3：电源平面", "半固化片", "L4 底层：信号", "阻焊"],
    } as Record<Layers, string[]>,
    title: "PCB 的截面",
    hint: "切换双层板和四层板，看一块板子从上到下是怎么叠起来的。示意图不按比例。",
    four: "四层板的截面：信号、地平面、电源平面、信号，一个过孔贯穿四层",
    two: "双层板的截面：上下两层铜夹着 FR-4 基材，一个过孔连接两层",
    silk: "丝印",
    via: "过孔",
    pad: "焊盘",
    count: "层数",
    twoLayer: "双层板",
    fourLayer: "四层板",
    copper: "铜层",
    four4: "4 层",
    two2: "2 层",
    fourStack: "信号 – 地 – 电源 – 信号",
    twoStack: "顶层和底层都走线",
    thickness: "常见的总板厚",
    weight: "常用铜厚",
    inner: "内层有时用 0.5 oz",
    fourNote: "四层板把中间两层整层铺成地和电源。每根信号线的正下方都有一片完整的地，电源也不用再到处拉线。下一课会讲这片地为什么这么重要。",
    twoNote: "双层板最便宜，够用于大多数低速电路。走线和地都挤在这两层里，所以习惯上把底层尽量留给一整片地。",
  },
  en: {
    layers: {
      "2": ["Solder mask", "Top copper: traces", "FR-4 substrate", "Bottom copper", "Solder mask"],
      "4": ["Solder mask", "L1 top: signal", "Prepreg", "L2: ground plane", "FR-4 core", "L3: power plane", "Prepreg", "L4 bottom: signal", "Solder mask"],
    },
    title: "PCB cross-section",
    hint: "Switch between a two-layer and a four-layer board to see how a board is stacked from top to bottom. Not to scale.",
    four: "Cross-section of a four-layer board: signal, ground plane, power plane, signal, with a via through all four layers",
    two: "Cross-section of a two-layer board: two copper layers with FR-4 between them, and a via joining the two",
    silk: "Silk",
    via: "Via",
    pad: "Pad",
    count: "Layers",
    twoLayer: "2 layers",
    fourLayer: "4 layers",
    copper: "Copper layers",
    four4: "4",
    two2: "2",
    fourStack: "Signal – ground – power – signal",
    twoStack: "Traces on both top and bottom",
    thickness: "Typical board thickness",
    weight: "Common copper weight",
    inner: "Inner layers sometimes 0.5 oz",
    fourNote: "A four-layer board makes the two middle layers solid ground and power planes. Every signal trace has unbroken ground right underneath it, and power no longer needs traces running everywhere. The next lesson explains why that ground matters so much.",
    twoNote: "A two-layer board is the cheapest, and good enough for most low-speed circuits. Traces and ground all have to share these two layers, so by custom the bottom layer is kept as one solid ground pour as far as possible.",
  },
}

const copper = (x0: number, x1: number, y: number) => <rect key={`${x0}-${y}`} x={x0} y={y} width={x1 - x0} height={9} fill={COPPER} stroke="none" />

/** What a PCB is made of, seen from the side: two layers or four. */
export function StackupLab() {
  const t = useCopy(COPY)
  const [layers, setLayers] = React.useState<Layers>("2")
  const four = layers === "4"
  return (
    <Lab title={t.title} hint={t.hint} onReset={() => setLayers("2")}>
      <LabStage>
        <Schematic width={320} height={190} label={four ? t.four : t.two}>
          {/* dielectric */}
          <rect x={XL} y={46} width={XR - XL} height={102} fill={FR4} fillOpacity={0.2} stroke="none" />
          {/* solder mask, top and bottom; it also fills the gaps between outer traces */}
          <rect x={XL} y={30} width={XR - XL} height={16} fill={MASK} fillOpacity={0.6} stroke="none" />
          <rect x={XL} y={148} width={XR - XL} height={16} fill={MASK} fillOpacity={0.6} stroke="none" />
          {/* outer copper */}
          {copper(20, 42, 37)}
          {copper(48, 80, 37)}
          {copper(96, 120, 37)}
          {copper(136, 166, 37)}
          {copper(48, 80, 148)}
          {copper(92, 160, 148)}
          {/* inner planes with a clearance hole around the via */}
          {four && copper(XL, 50, 62)}
          {four && copper(78, XR, 62)}
          {four && copper(XL, 50, 123)}
          {four && copper(78, XR, 123)}
          {/* mask opening over the pad */}
          <rect x={134} y={30} width={34} height={7} fill="var(--sunken)" stroke="none" />
          {/* via: plated barrel and the drilled hole */}
          <rect x={56} y={37} width={3} height={120} fill={COPPER} stroke="none" />
          <rect x={69} y={37} width={3} height={120} fill={COPPER} stroke="none" />
          <rect x={59} y={30} width={10} height={134} fill="var(--sunken)" stroke="none" />
          {/* silkscreen ink on top of the mask */}
          <rect x={22} y={25.5} width={22} height={4.5} fill="var(--background)" stroke="var(--muted-foreground)" strokeWidth={0.75} />
          {/* call-outs above */}
          <g stroke="var(--faint-foreground)" strokeWidth={1}>
            <path d="M33 18V24M64 18V28M151 18V35" />
          </g>
          <Label x={33} y={14}>
            {t.silk}
          </Label>
          <Label x={64} y={14}>
            {t.via}
          </Label>
          <Label x={151} y={14}>
            {t.pad}
          </Label>
          {/* layer names with leaders */}
          {LABELS[layers].map((c, i) => (
            <g key={c.y}>
              <path d={`M${XR + 2} ${c.at}L${XR + 10} ${c.y - 4.5}`} stroke="var(--faint-foreground)" strokeWidth={1} />
              <Label x={XR + 14} y={c.y} anchor="start">
                {t.layers[layers][i]}
              </Label>
            </g>
          ))}
        </Schematic>
      </LabStage>
      <LabControls>
        <ControlField label={t.count}>
          <Segmented aria-label={t.count} value={layers} onValueChange={setLayers} options={[{ value: "2", label: t.twoLayer }, { value: "4", label: t.fourLayer }]} />
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={t.copper} value={four ? t.four4 : t.two2} sub={four ? t.fourStack : t.twoStack} />
        <Readout label={t.thickness} value="1.6 mm" />
        <Readout label={t.weight} value="1 oz ≈ 35 μm" sub={four ? t.inner : undefined} />
      </LabReadouts>
      <LabNote>
        {four ? t.fourNote : t.twoNote}
      </LabNote>
    </Lab>
  )
}
