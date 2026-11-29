import { BlockWalk, Concept, Layer } from "../kit"
import { Capacitor, Chip, Ground, Junction, Label, Port, Switch, Wire, chipPins, type ChipSpec } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * ESP32-DevKitC V4 BOOT button and the strapping pins. Canvas 540 × 290.
 *   D2 module box 55…145 × 40…280 (pitch 50, one gap under IO0): right IO0 (159, 60), IO2 (159, 160),
 *     IO12 (159, 210), IO15 (159, 260); its name in the gap row (100, 108…124), not on a pin row
 *   IO0 along y 60 to the Q2 port (480, 60); "内部上拉" above it at x 200
 *     SW1 at (240, 90) rot 90: (240, 60) … ground (240, 120); labels left (end x 217)
 *     C15 at (300, 90) rot 90, dashed (not fitted): (300, 60) … ground (300, 120); labels right (x 320)
 *   IO2, IO12, IO15 run to ports at x 260 that say what the chip wants at boot; internal pull named above each line
 */
const D2: ChipSpec = { x: 100, y: 160, w: 90, h: 240, right: ["IO0", "", "IO2", "IO12", "IO15"], pitch: 50 }

const COPY = {
  zh: {
    title: "BOOT 键和启动脚",
    hint: "芯片离开复位的那一刻会看几个脚的电平。按「下一步」看是哪几个，接错了会怎样。",
    label:
      "ESP32-DevKitC 的启动脚：IO0 片内上拉，接 BOOT 键 SW1 到地，并联的电容 C15 不贴，自动下载电路的 Q2 也接在 IO0 上；IO2 和 IO12 片内下拉，IO15 片内上拉",
    module: "模组",
    boot: "BOOT 键",
    nc: "不贴",
    q2: "← Q2",
    pullUp: "内部上拉",
    pullDown: "内部下拉",
    io2: "下载时要低",
    io12: "开机时要低",
    io15: "低：不打日志",
    steps: [
      {
        name: "全块",
        note: (
          <>
            ESP32 离开复位的那一刻，会读几个引脚的电平来决定怎么启动，这几个脚叫<strong>启动脚</strong>（strapping pin）。读完就锁存起来，之后它们是普通的 GPIO。每个启动脚片内都有上拉或下拉，什么都不接时就是默认值，见<Concept to="mcu/gpio">上拉和下拉</Concept>。
          </>
        ),
      },
      {
        name: "IO0 和 BOOT 键",
        note: (
          <>
            IO0 片内上拉，约 45 kΩ，板上没有另加电阻。读到高，从 flash 启动，跑你的程序；读到低，进入下载模式，等串口发程序来。SW1 就是 BOOT 键，按下把 IO0 接地：按住 BOOT 再按一下 EN，就是手动进下载模式。Q2 做的是同一件事。
          </>
        ),
      },
      {
        name: "C15 的故事",
        note: (
          <>
            2017 年的原理图上，C15 0.1 μF 是贴着的，并在 BOOT 键两端。上电时 IO0 只靠片内约 45 kΩ 给它充电，<Concept to="components/capacitors">时间常数</Concept>约 4.5 ms，比 EN 的 2 ms 还慢：EN 先过了门槛，IO0 还是低，板子一上电就进了下载模式。后来的原理图把 C15 标成不贴（NC）。手里的早期板子有这个毛病，拆掉 C15 就好。
          </>
        ),
      },
      {
        name: "IO2",
        note: <>IO2 片内下拉。进下载模式时它必须是低或者悬空：IO0 低、IO2 却被外面拉高，芯片进不了下载模式。给 IO2 接东西，别让它在开机时被拉高。</>,
      },
      {
        name: "IO12",
        note: (
          <>
            IO12（MTDI）片内下拉，它决定模组里 flash 的电压：开机读到高，VDD_SDIO 换成 1.8 V。WROOM-32E 的 flash 要 3.3 V，电压不够，板子起不来，也下载不进程序。外接的模块要是带上拉，接在 IO12 上就会出这个事。
          </>
        ),
      },
      {
        name: "IO15",
        note: <>IO15（MTDO）片内上拉。开机读到低，芯片就不在串口上打印启动日志。不会坏事，只是串口监视器里少了开头那几行，查问题时容易让人以为板子没起来。</>,
      },
    ],
  },
  en: {
    title: "BOOT button and strapping pins",
    hint: "The moment the chip leaves reset, it looks at the levels on a few pins. Click “Next” to see which ones, and what happens if they're wired wrong.",
    label:
      "The ESP32-DevKitC's strapping pins: IO0 has an on-chip pull-up and connects to ground through the BOOT button SW1, with capacitor C15 across the button not fitted, and the auto-program circuit's Q2 also connects to IO0; IO2 and IO12 have on-chip pull-downs, and IO15 an on-chip pull-up",
    module: "Module",
    boot: "BOOT",
    nc: "not fitted",
    q2: "← Q2",
    pullUp: "chip's pull-up",
    pullDown: "chip's pull-down",
    io2: "low to download",
    io12: "low at boot",
    io15: "low: no boot log",
    steps: [
      {
        name: "Whole block",
        note: (
          <>
            The moment the ESP32 leaves reset, it reads the levels on a few pins to decide how to boot. These are the <strong>strapping pins</strong>. The chip latches what it read, and from then on they're ordinary GPIO. Each strapping pin has an on-chip pull-up or pull-down, which sets its default when nothing is connected; see <Concept to="mcu/gpio">pull-ups and pull-downs</Concept>.
          </>
        ),
      },
      {
        name: "IO0 and the BOOT button",
        note: (
          <>
            IO0 has an on-chip pull-up of about 45 kΩ, and the board adds no resistor of its own. Read high, the chip boots from flash and runs your program; read low, it enters download mode and waits for a program over serial. SW1 is the BOOT button, and pressing it connects IO0 to ground: hold BOOT and tap EN, and you've entered download mode by hand. Q2 does the same thing.
          </>
        ),
      },
      {
        name: "The story of C15",
        note: (
          <>
            On the 2017 schematic, C15, 0.1 μF, was fitted across the BOOT button. At power-up, IO0 charges it only through the on-chip pull-up of about 45 kΩ, a <Concept to="components/capacitors">time constant</Concept> of about 4.5 ms, slower than EN's 2 ms: EN passed the threshold first while IO0 was still low, so the board went into download mode as soon as it was powered. Later schematics mark C15 as not fitted (NC). If you have an early board with this problem, removing C15 fixes it.
          </>
        ),
      },
      {
        name: "IO2",
        note: <>IO2 has an on-chip pull-down. To enter download mode it must be low or floating: with IO0 low but IO2 pulled high from outside, the chip can't enter download mode. If you connect something to IO2, don't let it pull IO2 high at boot.</>,
      },
      {
        name: "IO12",
        note: (
          <>
            IO12 (MTDI) has an on-chip pull-down, and it decides the voltage of the flash inside the module: read high at boot, and VDD_SDIO switches to 1.8 V. The WROOM-32E's flash needs 3.3 V; without enough voltage the board won't boot, and you can't upload a program either. An external module with a pull-up, connected to IO12, causes exactly this.
          </>
        ),
      },
      {
        name: "IO15",
        note: <>IO15 (MTDO) has an on-chip pull-up. Read low at boot, and the chip doesn't print its boot log on the serial port. Nothing breaks; the serial monitor is just missing those first few lines, which can easily make you think the board didn't start when you're tracking down a problem.</>,
      },
    ],
  },
}

const TAGS: string[][] = [[], ["chip", "io0", "boot", "q2"], ["io0", "c15", "boot", "chip"], ["io2", "chip"], ["io12", "chip"], ["io15", "chip"]]

export function Esp32BootWalk() {
  const t = useCopy(COPY)
  const d2 = chipPins(D2)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  const strap = (pin: string, pull: string, want: string) => (
    <>
      <Wire points={[d2[pin], [260, d2[pin][1]]]} />
      <Label x={200} y={d2[pin][1] - 8} size={12} muted>
        {pull}
      </Label>
      <Port x={260} y={d2[pin][1]} label={want} side="right" />
    </>
  )
  return (
    <BlockWalk board="esp32-devkitc" id="boot" title={t.title} hint={t.hint} width={540} height={290} label={t.label} steps={steps}>
      <Layer tags={["chip"]}>
        <Chip {...D2} />
        {/* the name sits in the gap row under IO0, clear of the pin names */}
        <Label x={100} y={108} weight={600}>
          D2
        </Label>
        <Label x={100} y={124} size={12} muted>
          {t.module}
        </Label>
      </Layer>

      {/* ---------- IO0: internal pull-up, BOOT button, C15, Q2 ---------- */}
      <Layer tags={["io0", "boot", "c15", "q2"]}>
        <Wire points={[d2.IO0, [480, 60]]} />
        <Junction x={240} y={60} />
        <Junction x={300} y={60} />
      </Layer>
      <Layer tags={["io0"]}>
        <Label x={200} y={52} size={12} muted>
          {t.pullUp}
        </Label>
      </Layer>
      <Layer tags={["boot"]}>
        <Switch x={240} y={90} rot={90} label="SW1" value={t.boot} labelSide="left" />
        <Ground x={240} y={120} />
      </Layer>
      <Layer tags={["c15"]}>
        <g strokeDasharray="4 3">
          <Capacitor x={300} y={90} rot={90} label="C15" value={t.nc} />
        </g>
        <Ground x={300} y={120} />
      </Layer>
      <Layer tags={["q2"]}>
        <Port x={480} y={60} label={t.q2} side="right" />
      </Layer>

      {/* ---------- the other strapping pins ---------- */}
      <Layer tags={["io2"]}>{strap("IO2", t.pullDown, t.io2)}</Layer>
      <Layer tags={["io12"]}>{strap("IO12", t.pullDown, t.io12)}</Layer>
      <Layer tags={["io15"]}>{strap("IO15", t.pullUp, t.io15)}</Layer>
    </BlockWalk>
  )
}
