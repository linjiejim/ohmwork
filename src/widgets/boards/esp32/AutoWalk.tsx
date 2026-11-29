import { BlockWalk, Concept, Layer } from "../kit"
import { Bjt, Junction, Port, Resistor, Wire } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * ESP32-DevKitC V4 auto-program: Q1 and Q2 cross-coupled. Canvas 460 × 280.
 *   DTR port (50, 80) → junction (80, 80) → R21 120…180 → Q1 base (210, 80); Q1 at (240, 80):
 *     collector (254, 50) → (254, 30) → EN port (400, 30); emitter (254, 110)
 *   RTS port (50, 220) → junction (100, 220) → R22 120…180 → Q2 base (210, 220); Q2 flipped at (240, 220):
 *     emitter (254, 190), collector (254, 250) → (254, 262) → IO0 port (400, 262)
 *   Q1 emitter → (254, 130) → (100, 130) → RTS junction (100, 220)
 *   Q2 emitter → (254, 170) → (80, 170) → DTR junction (80, 80), hopping over x 100 at y 170
 *   labels: R21 above its wire, R22 below; Q1, Q2 right of their bodies (x 270)
 */
const COPY = {
  zh: {
    title: "自动下载：两只交叉连接的三极管",
    hint: "CP2102N 的 DTR、RTS 怎么变成 EN 和 IO0？按「下一步」一只一只看。",
    label:
      "ESP32-DevKitC 的自动下载电路：DTR 经 10 kΩ 电阻 R21 接三极管 Q1 的基极，Q1 发射极接 RTS，集电极接 EN；RTS 经 10 kΩ 电阻 R22 接 Q2 的基极，Q2 发射极接 DTR，集电极接 IO0",
    en: "→ EN",
    io0: "→ IO0",
    steps: [
      {
        name: "全块",
        note: (
          <>
            两只 SS8050 加两只 10 kΩ，把 DTR、RTS 变成 EN 和 IO0。这是 ESP32 板子上几乎都有的一块，见<Concept to="schematics/common-blocks">常见单元电路</Concept>。DTR 一边接 Q1 的基极、一边接 Q2 的发射极，RTS 反过来，所以叫交叉连接。图上两根线相交的地方画了个小弯：没有圆点就不相连。
          </>
        ),
      },
      {
        name: "Q1 管 EN",
        note: (
          <>
            DTR 经 R21 接 Q1 的基极，Q1 的发射极接在 RTS 上，集电极接 EN。Q1 是 NPN <Concept to="semiconductors/bjt">三极管</Concept>，基极要比发射极高约 0.6 V 才导通。所以只有 DTR 高、RTS 低时 Q1 导通，把 EN 拉到 RTS 的 0 V，芯片复位。
          </>
        ),
      },
      {
        name: "Q2 管 IO0",
        note: <>Q2 是它的镜像：RTS 经 R22 接基极，发射极接 DTR，集电极接 IO0。只有 RTS 高、DTR 低时 Q2 导通，把 IO0 拉低。</>,
      },
      {
        name: "两根一样时",
        note: (
          <>
            DTR、RTS 一样高或一样低，两只三极管的基极和发射极一样高，谁也不导通，EN 和 IO0 都不动。很多串口软件打开串口时把 DTR、RTS 一起设成有效，两根同时变 0 V：交叉一接，这个动作就伤不到板子。反过来，只把 RTS 设成有效的软件，会让芯片一直停在复位里。
          </>
        ),
      },
      {
        name: "只会往下拉",
        note: (
          <>
            Q1、Q2 只能把 EN、IO0 往下拉，松开以后它们怎么回到高，由各自的上拉电阻和电容决定，和<Concept to="mcu/gpio">开漏输出</Concept>一个道理。所以 EN 键、BOOT 键照样能用，EN 回升的快慢也还是下一节那组 RC 说了算。
          </>
        ),
      },
      {
        name: "要的是顺序",
        note: <>进下载模式要两步：先让 EN 低（DTR 高、RTS 低），再让 IO0 低（DTR 低、RTS 高），EN 在 IO0 已经低了的时候回到高。下载工具 esptool 就是这样拨 DTR 和 RTS 的，下面的实验可以一步步走一遍。</>,
      },
    ],
  },
}

const TAGS: string[][] = [[], ["in", "q1", "e1"], ["in", "q2", "e2"], ["in", "q1", "q2", "e1", "e2"], ["q1", "q2"], []]

export function Esp32AutoWalk() {
  const t = useCopy(COPY)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  return (
    <BlockWalk board="esp32-devkitc" id="auto" title={t.title} hint={t.hint} width={460} height={280} label={t.label} steps={steps}>
      {/* ---------- inputs from the CP2102N ---------- */}
      <Layer tags={["in", "q1", "e2"]}>
        <Port x={50} y={80} label="DTR" side="left" />
        <Wire points={[[50, 80], [120, 80]]} />
        <Junction x={80} y={80} />
      </Layer>
      <Layer tags={["in", "q2", "e1"]}>
        <Port x={50} y={220} label="RTS" side="left" />
        <Wire points={[[50, 220], [120, 220]]} />
        <Junction x={100} y={220} />
      </Layer>

      {/* ---------- Q1: DTR on the base, RTS on the emitter, EN on the collector ---------- */}
      <Layer tags={["q1"]}>
        <Resistor x={150} y={80} label="R21" value="10 kΩ" />
        <Wire points={[[180, 80], [210, 80]]} />
        <Bjt x={240} y={80} label="Q1" value="SS8050" />
        <Wire points={[[254, 50], [254, 30], [400, 30]]} />
        <Port x={400} y={30} label={t.en} side="right" />
      </Layer>
      <Layer tags={["e1"]}>
        <Wire points={[[254, 110], [254, 130], [100, 130], [100, 220]]} />
      </Layer>

      {/* ---------- Q2: the mirror image ---------- */}
      <Layer tags={["q2"]}>
        <Resistor x={150} y={220} label="R22" value="10 kΩ" labelSide="bottom" />
        <Wire points={[[180, 220], [210, 220]]} />
        <Bjt x={240} y={220} flip label="Q2" value="SS8050" />
        <Wire points={[[254, 250], [254, 262], [400, 262]]} />
        <Port x={400} y={262} label={t.io0} side="right" />
      </Layer>
      <Layer tags={["e2"]}>
        {/* hops over the Q1-emitter wire at x 100: no dot, no connection */}
        <path d="M254 190V170H106A6 6 0 0 0 94 170H80V80" />
      </Layer>
    </BlockWalk>
  )
}
