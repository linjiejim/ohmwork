import { BlockWalk, Concept, Layer } from "../kit"
import { Chip, Crystal, Label, Wire } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * Inside the ESP32-WROOM-32E, and how it sits on the DevKitC. A top view, not to scale. Canvas 560 × 300.
 *   module outline 140…420 × 30…285, its name above at y 20; pads down both sides and along the bottom
 *   antenna band 30…100: a meander from the feed (230, 92) left to x 160, then up and down to x 400
 *   board edge: dashed line at y 100 across the canvas, "板边" at the left; overhang dimension at x 120 (30…100)
 *   shield (dashed) 155…405 × 112…272: chip box 185…275 × 158…222, feed from its top (230, 158) up to (230, 92);
 *     flash box 315…385 × 165…215, SPI wire between them at y 190; crystal at (230, 250) wired up to the chip
 */
const PADS_Y = Array.from({ length: 10 }, (_, i) => 125 + i * 15)
const PADS_X = Array.from({ length: 8 }, (_, i) => 175 + i * 32)

const COPY = {
  zh: {
    title: "模组：铁壳下面和顶上那一截",
    hint: "ESP32 本体藏在模组里。按「下一步」看壳子里有什么，天线为什么伸到板子外面。",
    label:
      "ESP32-WROOM-32E 模组示意图：金属屏蔽罩下面是 ESP32 芯片、40 MHz 晶振和 SPI flash，模组顶端是 PCB 天线；装在 DevKitC 上时，天线那一截伸出板边约 6 mm",
    name: "D2 · ESP32-WROOM-32E",
    edge: "板边",
    overhang: "约 6 mm",
    antenna: "PCB 天线",
    shield: "屏蔽罩下面",
    steps: [
      {
        name: "全块",
        note: (
          <>
            银色铁壳加上顶上那一截天线，就是模组 ESP32-WROOM-32E，原图上的位号是 D2。芯片、晶振、flash、天线都在里面，射频部分乐鑫已经调好，还做了认证。底板上只剩 USB、电源和两个按键，前面几节已经拆完了。
          </>
        ),
      },
      {
        name: "芯片和晶振",
        note: (
          <>
            壳子下面是 ESP32-D0WD-V3，双核，片内没有 flash。旁边一颗 40 MHz <Concept to="analog/oscillators-555">晶振</Concept>给它当时钟。模组里有它自己的去耦电容，底板在模组的 3V3 脚旁边又放了 C21 22 μF 和 C22 0.1 μF。
          </>
        ),
      },
      {
        name: "flash",
        note: (
          <>
            程序存在旁边这颗 flash 里（4、8 或 16 MB），走 <Concept to="mcu/spi">SPI</Concept>，占掉 GPIO6–11 六个脚，电源是上一节 IO12 选的 VDD_SDIO。排针上的 SD0–SD3、CMD、CLK 就是这几根线：WROOM-32E 上它们没接出来，更早的模组上接着 flash，都不能拿来用。
          </>
        ),
      },
      {
        name: "天线",
        note: (
          <>
            模组顶上这一截是 PCB 天线：铜皮画成的一段弯折线，经匹配网络接到芯片的射频脚，见<Concept to="rf/antennas">天线</Concept>。附近的铜和金属都会让它失谐，所以这一截的上下各层都不能有铜。
          </>
        ),
      },
      {
        name: "伸出板边",
        note: (
          <>
            在 DevKitC 上，模组顶端伸出板边约 6 mm，天线下面没有电路板。自己画板子也照这样：天线放在板外，下面不铺铜，装进外壳时天线周围至少留 15 mm。把板子插在一块铺满铜的底板上、铜正好压在天线下面，Wi-Fi 会差很多。
          </>
        ),
      },
    ],
  },
  en: {
    title: "The module: under the metal can, and the strip on top",
    hint: "The ESP32 itself is hidden inside the module. Click “Next” to see what's under the can, and why the antenna sticks out past the board.",
    label:
      "Diagram of the ESP32-WROOM-32E module: under the metal shield are the ESP32 chip, a 40 MHz crystal and SPI flash, and at the top end of the module is a PCB antenna; mounted on the DevKitC, the antenna end sticks out about 6 mm past the board edge",
    name: "D2 · ESP32-WROOM-32E",
    edge: "board edge",
    overhang: "about 6 mm",
    antenna: "PCB antenna",
    shield: "shield",
    steps: [
      {
        name: "Whole block",
        note: (
          <>
            The silver can plus the antenna strip on top is the module, an ESP32-WROOM-32E, designator D2 on the original. The chip, crystal, flash and antenna are all inside; Espressif has already tuned the RF section and had it certified. That leaves only USB, power and two buttons on the carrier board, and the sections above have taken all of those apart.
          </>
        ),
      },
      {
        name: "Chip and crystal",
        note: (
          <>
            Under the can is an ESP32-D0WD-V3: dual-core, with no flash on the chip. Next to it, a 40 MHz <Concept to="analog/oscillators-555">crystal</Concept> provides its clock. The module has its own decoupling capacitors, and the carrier board adds C21 22 μF and C22 0.1 μF next to the module's 3V3 pin.
          </>
        ),
      },
      {
        name: "Flash",
        note: (
          <>
            The program is stored in the flash chip next to it (4, 8 or 16 MB), over <Concept to="mcu/spi">SPI</Concept>, which takes up six pins, GPIO6–11; its supply is VDD_SDIO, the voltage IO12 picks at boot, as the strapping pins section showed. The SD0–SD3, CMD and CLK pins on the header are these lines: on the WROOM-32E they aren't connected, and on earlier modules they go to the flash; either way, you can't use them.
          </>
        ),
      },
      {
        name: "Antenna",
        note: (
          <>
            The strip on top of the module is a PCB antenna: a meandering line drawn in copper, connected through a matching network to the chip's RF pin; see <Concept to="rf/antennas">antennas</Concept>. Nearby copper and metal detune it, so there must be no copper on any layer above or below this strip.
          </>
        ),
      },
      {
        name: "Past the board edge",
        note: (
          <>
            On the DevKitC, the top end of the module sticks out about 6 mm past the board edge, so there's no circuit board under the antenna. Do the same on your own boards: put the antenna off the board with no copper poured under it, and when it goes into an enclosure, keep at least 15 mm clear around the antenna. Plug the board into a carrier board covered in copper, with the copper right under the antenna, and Wi-Fi gets much worse.
          </>
        ),
      },
    ],
  },
}

const TAGS: string[][] = [[], ["chip", "xtal"], ["flash", "chip"], ["ant"], ["ant", "edge"]]

export function Esp32ModuleWalk() {
  const t = useCopy(COPY)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  return (
    <BlockWalk board="esp32-devkitc" id="module" title={t.title} hint={t.hint} width={560} height={300} label={t.label} steps={steps}>
      {/* ---------- the module: outline, pads, name ---------- */}
      <Layer tags={["edge"]}>
        <path d="M20 100H540" stroke="var(--muted-foreground)" strokeDasharray="6 4" />
        <Label x={30} y={93} anchor="start" size={12} muted>
          {t.edge}
        </Label>
        <path d="M120 30V100M114 30H126M114 100H126" stroke="var(--muted-foreground)" strokeWidth={1.25} />
        <Label x={112} y={69} anchor="end" size={12} muted>
          {t.overhang}
        </Label>
      </Layer>
      {/* the outline stays at full strength in every step: it is the frame the lit parts sit in */}
      <g>
        <rect x={140} y={30} width={280} height={255} rx={4} />
        <Label x={280} y={20} size={13}>
          {t.name}
        </Label>
        {PADS_Y.map((y) => (
          <g key={y}>
            <rect x={137} y={y - 3} width={8} height={6} rx={1} strokeWidth={1.25} />
            <rect x={415} y={y - 3} width={8} height={6} rx={1} strokeWidth={1.25} />
          </g>
        ))}
        {PADS_X.map((x) => (
          <rect key={x} x={x - 3} y={280} width={6} height={8} rx={1} strokeWidth={1.25} />
        ))}
        <rect x={155} y={112} width={250} height={160} rx={3} stroke="var(--muted-foreground)" strokeDasharray="4 3" strokeWidth={1.25} />
        <Label x={163} y={128} anchor="start" size={12} muted>
          {t.shield}
        </Label>
      </g>

      {/* ---------- antenna ---------- */}
      <Layer tags={["ant"]}>
        <path d="M230 92H160V48H190V80H220V48H250V80H280V48H310V80H340V48H370V80H400" />
        <Wire points={[[230, 158], [230, 92]]} />
        <Label x={430} y={69} anchor="start" size={12} muted>
          {t.antenna}
        </Label>
      </Layer>

      {/* ---------- chip, crystal, flash ---------- */}
      <Layer tags={["chip"]}>
        <Chip x={230} y={190} w={90} h={64} label="ESP32" sub="D0WD-V3" />
      </Layer>
      <Layer tags={["xtal"]}>
        <Wire points={[[200, 222], [200, 250]]} />
        <Wire points={[[260, 222], [260, 250]]} />
        <Crystal x={230} y={250} />
        <Label x={270} y={254} anchor="start" size={12} muted>
          40 MHz
        </Label>
      </Layer>
      <Layer tags={["flash"]}>
        <Wire points={[[275, 190], [315, 190]]} />
        <Label x={295} y={182} size={12} muted>
          SPI
        </Label>
        <Chip x={350} y={190} w={70} h={50} label="flash" sub="4 MB" />
      </Layer>
    </BlockWalk>
  )
}
