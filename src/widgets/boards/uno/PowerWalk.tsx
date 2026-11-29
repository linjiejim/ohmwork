import { BlockWalk, Concept, Layer } from "../kit"
import { Capacitor, Chip, Diode, Fuse, Ground, Junction, Label, Mosfet, OpAmp, Port, Rail, Resistor, Wire, chipPins, trace, type ChipSpec } from "@/lab"
import { NetFlag } from "@/widgets/schematics/kit"
import { useCopy } from "@/i18n/react"

/*
 * Arduino UNO Rev3: the two supplies meeting on +5V. Canvas 560 × 340.
 *   DC row y 60: X1 (30) → D1 70…130 → VIN; PC1 at x 170 down to ground; VIN on to U1 IN (251)
 *   U1 NCP1117 box 265…375 × 32…88, OUT (389, 60) → +5V along y 60 to x 470 (junction) → rail at 530
 *   divider at x 220: VIN (220, 60) → RN1A 130…190 → CMP (220, 190) → RN1B 190…250 → ground; labels left
 *   U5A (plus on top) at (330, 204): + (290, 190) ← CMP; − (290, 218) ← 3V3 flag; out (374, 204)
 *   gate wire (374, 204) → (400, 204) → (400, 270) → T1 gate (426, 270)
 *   T1 P-MOS flipped at (456, 270): source (470, 240) up to +5V, drain (470, 300) ← USBVCC
 *   USB row y 300: port (30) → F1 70…130 → USBVCC along to (470, 300)
 */
const U1: ChipSpec = { x: 320, y: 60, w: 110, h: 64, left: ["IN"], right: ["OUT"], bottom: ["GND"] }

const COPY = {
  zh: {
    title: "电源：两路汇到一条 +5V",
    hint: "按「下一步」，看适配器和 USB 各走哪条路，比较器又是怎么在两者之间做决定的。",
    label: "Arduino Uno 电源选择电路：DC 插座经二极管和 NCP1117 稳压器到 +5V，USB 经保险丝和 P 沟道 MOSFET 到 +5V，比较器根据 VIN 的一半是否高于 3.3 V 控制 MOSFET",
    dc: "DC 插座",
    usb: "USB 5 V",
    steps: [
      { name: "全块", note: <>两路电源汇到同一条 +5V：上面一路来自 DC 插座，下面一路来自 USB。中间的比较器决定 USB 那一路接不接通。</> },
      {
        name: "适配器这一路",
        note: (
          <>
            适配器从 X1 进来，先过 D1（M7）：插反了它不导通，板子不会坏，见<Concept to="semiconductors/diodes">二极管</Concept>。D1 后面这段叫 VIN，PC1 滤波。U1 NCP1117 是 5 V 的<Concept to="power/linear-regulators">线性稳压器</Concept>，把 7–12 V 降成 5 V。排针上的 VIN 脚接在 D1 后面：从那里反接电池，D1 救不了。
          </>
        ),
      },
      {
        name: "USB 这一路",
        note: (
          <>
            USB 的 5 V 先过 F1，一只 500 mA 的<Concept to="components/switches-relays">自恢复保险丝</Concept>：板子短路时它发热变成高阻，护住电脑的 USB 口。再经 T1 接到 +5V。T1 是一只<Concept to="semiconductors/mosfet">P 沟道 MOSFET</Concept>，当高边开关用：栅极比源极低几伏就导通。
          </>
        ),
      },
      {
        name: "比较器看 VIN",
        note: (
          <>
            RN1A、RN1B 两只 10 kΩ 把 VIN <Concept to="basics/voltage-divider">分压</Concept>成一半，送到 U5A 的 + 端；− 端接 3V3（U2 LP2985 从 5 V 降出来的）。U5A 是 LMV358 的一半，这里不加反馈，当<Concept to="analog/opamp-basics">比较器</Concept>用：VIN 的一半高过 3.3 V，也就是 VIN 超过 6.6 V，输出就是高。
          </>
        ),
      },
      {
        name: "切断 USB",
        note: (
          <>
            比较器输出高，T1 的栅极和源极（+5V）差不多一样高，T1 关断，USB 这一路断开，板子由适配器供电。没插适配器时 VIN 是 0，比较器输出低，栅极比源极低 5 V，T1 导通，换 USB 供电。两路都在时适配器优先，USB 不会和 U1 抢着往 +5V 上送电。
          </>
        ),
      },
      {
        name: "第一口电",
        note: (
          <>
            只插 USB 时，比较器自己接在 +5V 上，+5V 还没电，谁来打开 T1？答案是 T1 体内的寄生二极管：它从 USBVCC 指向 +5V，先漏过去「5 V 减一个二极管压降」，比较器上了电，输出低，再把 T1 完全打开。
          </>
        ),
      },
    ],
  },
  en: {
    title: "Power: two sources meet on one +5V",
    hint: "Click “Next” to see which path the adapter and USB each take, and how the comparator decides between them.",
    label: "Arduino Uno power selection circuit: the DC jack goes through a diode and an NCP1117 regulator to +5V, USB goes through a fuse and a P-channel MOSFET to +5V, and a comparator controls the MOSFET depending on whether half of VIN is above 3.3 V",
    dc: "DC jack",
    usb: "USB 5 V",
    steps: [
      { name: "Whole block", note: <>Two supplies meet on the same +5V: the upper path comes from the DC jack, the lower one from USB. The comparator in the middle decides whether the USB path is connected.</> },
      {
        name: "The adapter path",
        note: (
          <>
            The adapter comes in at X1 and first passes D1 (an M7): plugged in backward, it doesn't conduct and the board isn't harmed; see <Concept to="semiconductors/diodes">Diodes</Concept>. The stretch after D1 is called VIN, filtered by PC1. U1, an NCP1117, is a 5 V <Concept to="power/linear-regulators">linear regulator</Concept> that brings 7–12 V down to 5 V. The VIN pin on the header connects after D1: connect a battery backward there and D1 can't save you.
          </>
        ),
      },
      {
        name: "The USB path",
        note: (
          <>
            USB's 5 V first passes F1, a 500 mA <Concept to="components/switches-relays">resettable fuse</Concept>: if the board shorts, it heats up and turns high-resistance, protecting the computer's USB port. Then it goes through T1 to +5V. T1 is a <Concept to="semiconductors/mosfet">P-channel MOSFET</Concept> used as a high-side switch: it turns on when its gate is a few volts below its source.
          </>
        ),
      },
      {
        name: "The comparator watches VIN",
        note: (
          <>
            RN1A and RN1B, two 10 kΩ, <Concept to="basics/voltage-divider">divide</Concept> VIN in half and feed it to U5A's + input; the − input goes to 3V3 (made from 5 V by U2, an LP2985). U5A is half of an LMV358, used here with no feedback as a <Concept to="analog/opamp-basics">comparator</Concept>: when half of VIN is above 3.3 V, that is, when VIN is above 6.6 V, its output is high.
          </>
        ),
      },
      {
        name: "Cutting off USB",
        note: (
          <>
            With the comparator output high, T1's gate is about as high as its source (+5V), so T1 turns off, the USB path is disconnected, and the board runs from the adapter. With no adapter, VIN is 0, the comparator output is low, the gate is 5 V below the source, T1 turns on, and USB takes over. With both present the adapter wins, so USB and U1 never fight to feed +5V.
          </>
        ),
      },
      {
        name: "The first power-up",
        note: (
          <>
            With only USB plugged in, the comparator itself runs from +5V, and +5V has no power yet. So who turns T1 on? The answer is T1's parasitic body diode: it points from USBVCC to +5V and first lets through “5 V minus a diode drop”; the comparator powers up, its output goes low, and T1 turns fully on.
          </>
        ),
      },
    ],
  },
}

const TAGS: string[][] = [[], ["dc", "ldo", "rail"], ["usb", "t1", "rail"], ["cmp"], ["cmp", "t1"], ["t1", "usb"]]

export function UnoPowerWalk() {
  const t = useCopy(COPY)
  const u1 = chipPins(U1)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  return (
    <BlockWalk board="arduino-uno" id="power" title={t.title} hint={t.hint} width={560} height={340} label={t.label} steps={steps}>
      {/* ---------- DC jack → D1 → VIN ---------- */}
      <Layer tags={["dc"]}>
        <Port x={30} y={60} label={t.dc} side="top" />
        <Wire points={[[30, 60], [70, 60]]} />
        <Diode x={100} y={60} label="D1" value="M7" />
        <Wire points={[[130, 60], [251, 60]]} />
        <Junction x={170} y={60} />
        <Junction x={220} y={60} />
        <Label x={150} y={52} size={12} muted>
          VIN
        </Label>
        <Capacitor x={170} y={90} rot={90} polarized label="PC1" value="47 µF" labelSide="left" />
        <Ground x={170} y={120} />
      </Layer>

      {/* ---------- U1 NCP1117 5 V ---------- */}
      <Layer tags={["ldo"]}>
        <Chip {...U1} label="U1" sub="NCP1117" />
        <Ground x={u1.GND[0]} y={u1.GND[1]} />
        <Wire points={[u1.OUT, [470, 60]]} />
      </Layer>

      {/* ---------- +5V ---------- */}
      <Layer tags={["rail", "ldo", "t1"]}>
        <Junction x={470} y={60} />
        <Wire points={[[470, 60], [530, 60]]} />
        <Rail x={530} y={60} label="+5V" color={trace.voltage} />
      </Layer>

      {/* ---------- VIN ÷ 2 → U5A ← 3V3 ---------- */}
      <Layer tags={["cmp"]}>
        <Wire points={[[220, 60], [220, 130]]} />
        <Resistor x={220} y={160} rot={90} label="RN1A" value="10 kΩ" labelSide="left" />
        <Resistor x={220} y={220} rot={90} label="RN1B" value="10 kΩ" labelSide="left" />
        <Ground x={220} y={250} />
        <Junction x={220} y={190} />
        <Wire points={[[220, 190], [290, 190]]} />
        <Label x={252} y={182} size={12} muted>
          VIN/2
        </Label>
        <OpAmp x={330} y={204} plusOnTop label="U5A" value="LMV358" labelSide="top" />
        <NetFlag x={286} y={218} name="3V3" side="left" />
        <Wire points={[[286, 218], [290, 218]]} />
        <Wire points={[[374, 204], [400, 204], [400, 270], [426, 270]]} />
        <Label x={404} y={232} anchor="start" size={12} muted>
          GATE
        </Label>
      </Layer>

      {/* ---------- T1 between USBVCC and +5V ---------- */}
      <Layer tags={["t1"]}>
        <Wire points={[[470, 60], [470, 240]]} />
        <Mosfet x={456} y={270} type="p" flip label="T1" value="FDN340P" />
      </Layer>

      {/* ---------- USB → F1 → USBVCC ---------- */}
      <Layer tags={["usb"]}>
        <Port x={30} y={300} label={t.usb} side="bottom" />
        <Wire points={[[30, 300], [70, 300]]} />
        <Fuse x={100} y={300} label="F1" value="500 mA" />
        <Wire points={[[130, 300], [470, 300]]} />
        <Label x={300} y={292} size={12} muted>
          USBVCC
        </Label>
      </Layer>
    </BlockWalk>
  )
}
