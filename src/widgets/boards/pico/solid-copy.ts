import type { BoardFocus } from "../three/BoardScene"

/*
 * The Pico's 3D tour: what each block of the map shows on the real board, and what a click on a part says
 * about it. The board and its parts come from Raspberry Pi's STEP model and BOM; the model has no copper,
 * so instead of lit traces each block draws the path power or a signal takes as arcs from part to part
 * (BoardFocus.links), every one of them a connection on the official schematic (the walks' notes give the
 * nets). The 29 small resistors and capacitors aren't in the model, so the text says where they would be.
 * All of it loads with the scene, only when the reader picks 立体.
 */

/** Per block: the parts it is made of, the arcs to draw (from → to, as the current or signal goes), labels. */
export const picoFocus = (labels: Record<string, Record<string, string>>): Record<string, BoardFocus> => ({
  power: {
    // VBUS → D1 → VSYS → U2 (with L1, C1 in, C2 out) → 3V3 → RP2040
    parts: ["J1", "D1", "C1", "U2", "L1", "C2", "U1"],
    nets: [],
    links: [
      { from: "J1", to: "D1", tone: "power" },
      { from: "D1", to: "U2", tone: "power" },
      { from: "U2", to: "U1", tone: "power" },
    ],
    labels: labels.power,
  },
  sense: {
    // VSYS (D1's output) → R5 / R6 → Q1 → GPIO29; VBUS → R10 / R1 → GPIO24
    parts: ["D1", "Q1", "J1", "U1"],
    nets: [],
    links: [
      { from: "D1", to: "Q1", tone: "signal" },
      { from: "Q1", to: "U1", tone: "signal" },
      { from: "J1", to: "U1", tone: "signal" },
    ],
    labels: labels.sense,
  },
  core: {
    // 3V3 from U2 into VREG_VIN, IOVDD, USB_VDD and (through R7, R9) ADC_AVDD
    parts: ["U2", "C2", "U1"],
    nets: [],
    links: [{ from: "U2", to: "U1", tone: "power" }],
    labels: labels.core,
  },
  clock: {
    // X1 between XIN and XOUT
    parts: ["X1", "U1"],
    nets: [],
    links: [{ from: "X1", to: "U1", tone: "signal" }],
    labels: labels.clock,
  },
  flash: {
    // QSPI: U3 ↔ RP2040; BOOTSEL → R11 → QSPI_SS, the flash's chip select
    parts: ["U3", "U1", "SW1"],
    nets: [],
    links: [
      { from: "U3", to: "U1", tone: "signal" },
      { from: "SW1", to: "U3", tone: "signal" },
    ],
    labels: labels.flash,
  },
  usb: {
    // D+ / D− through R12, R13 into USB_DP, USB_DM
    parts: ["J1", "U1"],
    nets: [],
    links: [{ from: "J1", to: "U1", tone: "signal" }],
    labels: labels.usb,
  },
})

export const PICO_SOLID_COPY = {
  zh: {
    label: "Raspberry Pi Pico 的立体图：按官方 3D 模型搭的电路板和主要元件，可以拖动旋转，点一块看它在板子上的位置，点一个元件看它的作用",
    overview:
      "这块板子按 Raspberry Pi 公开的 3D 模型和设计文件搭成：外形、两条长边的邮票孔、右端的调试焊盘和主要元件都在原来的位置。拖动旋转；点下面一块，看它是哪几个元件，电和信号从哪到哪；点元件看它是干什么的。官方模型里没有走线，也没有那 29 只小电阻、电容，这里也不画。USB 口旁的绿灯 D2 接在 GPIO25，这里让它闪着，像跑着 Blink 程序。",
    about: {
      power:
        "USB 的 VBUS 先过 D1 变成 VSYS，C1 滤波后进 U2；U2 和电感 L1 把它变成 3V3，C2 滤波，再送去 RP2040 和闪存。模型里没有铜线，亮起来的弧线只表示电从哪个元件到哪个元件，不是真实走线。",
      sense:
        "两组分压电阻（R10、R1 看 VBUS，R5、R6 看 VSYS）和 C3 都只有 1.0 × 0.5 mm 或更小，官方模型里没有，板上看得到的只有 Q1。VSYS 的三分之一经 Q1 进 GPIO29（ADC3），VBUS 分压后进 GPIO24。",
      core:
        "RP2040 只要板子给 3.3 V，就是 U2 的输出；1.1 V 的核心电压由它片内的稳压器做。它周围的 8 只 100 nF、3 只 2.2 µF 去耦电容只有 0.6 × 0.3 mm、1.0 × 0.5 mm，官方模型里没有。",
      clock: "X1 就在 RP2040 旁边，接它的 XIN、XOUT。两只 15 pF（C16、C17）和 R14 1 kΩ 太小，官方模型里没有。",
      flash:
        "U3 紧挨着 RP2040，经 QSPI 的六根线连过去，程序从这里读出来跑。BOOTSEL 键 SW1 经 R11 1 kΩ 接在 SS 上，也就是闪存的片选：按住它上电，bootrom 就不碰闪存，直接进 USB 启动。",
      usb: "D+、D− 从 J1 出来，各串一只 27 Ω（R12、R13，0.6 × 0.3 mm，模型里没有），直接进 RP2040：它自己就会 USB，不用另放一颗转换芯片。",
    },
    labels: {
      power: { J1: "USB", D1: "D1", C1: "C1", U2: "U2 RT6150", L1: "L1", C2: "C2", U1: "RP2040" },
      sense: { D1: "D1（VSYS）", Q1: "Q1", J1: "USB（VBUS）", U1: "RP2040" },
      core: { U2: "U2 3V3", C2: "C2", U1: "RP2040" },
      clock: { X1: "X1 12 MHz", U1: "RP2040" },
      flash: { U3: "U3 闪存", SW1: "BOOTSEL", U1: "RP2040" },
      usb: { J1: "Micro-USB", U1: "RP2040" },
    },
    parts: {
      U1: { name: "RP2040", role: "主芯片，树莓派自己做的单片机：两个 Cortex-M0+ 核，7 × 7 mm 的 QFN-56 封装。片内没有存程序的闪存，程序在旁边的 U3 里；1.1 V 的核心电压由片内稳压器做。" },
      U2: { name: "RT6150B 升降压稳压器", role: "VSYS 在 1.8–5.5 V 之间都能稳出 3.3 V：比 3.3 V 高时降压，低时升压。EN 引到排针的 3V3_EN，PS 接 GPIO23。" },
      L1: { name: "2.2 µH 电感", role: "U2 的储能电感，接在它的 LX1、LX2 两脚之间。" },
      C1: { name: "47 µF 陶瓷电容", role: "VSYS 上的输入滤波，在 U2 的输入端。" },
      C2: { name: "47 µF 陶瓷电容", role: "3V3 上的输出滤波，在 U2 的输出端。" },
      D1: { name: "MBR120VLSF 肖特基二极管", role: "VBUS 经它变成 VSYS。压降小（1 A 时约 0.3 V），挡住 VSYS 往 USB 口倒流。" },
      J1: { name: "Micro-USB 插座", role: "VBUS 经 D1 给整块板子供电，也经 R10、R1 分压送到 GPIO24；D+、D− 经 27 Ω 的 R12、R13 直接进 RP2040。" },
      Q1: { name: "DMG1012T N 沟道 MOSFET", role: "栅极接 3V3：板子有电时它导通，把 VSYS 的三分之一送到 GPIO29（ADC3）；3V3 关掉时它断开，分压点的电不会经 ADC 脚漏进没电的芯片。" },
      X1: { name: "12 MHz 晶振", role: "RP2040 的时钟，3.2 × 2.5 mm，±30 ppm，要 10 pF 的负载电容（C16、C17 各 15 pF）。USB 启动要求它正好是 12 MHz。" },
      U3: { name: "W25Q16JV 闪存（2 MB）", role: "程序放在这里，经 QSPI 的六根线接 RP2040。RP2040 上电先跑片内的 bootrom，再从这里读程序。" },
      SW1: { name: "BOOTSEL 键", role: "一头接地，另一头经 R11 1 kΩ 接到 QSPI_SS。按住它再上电，RP2040 不从闪存启动，直接进 USB 启动，电脑上出现一个 U 盘。" },
      D2: { name: "板载 LED（绿）", role: "经 R3 470 Ω 接在 GPIO25，高电平亮。" },
      J0: { name: "40 个邮票孔焊盘", role: "两条长边各 20 个，间距 2.54 mm。每个焊盘一个通孔，板边再切开半个孔：能焊排针，也能把整块 Pico 当模块直接焊在另一块板上。出厂不焊排针；8 个地脚（含 AGND）的焊盘是方的。" },
      J2: { name: "SWD 调试焊盘", role: "SWCLK、GND、SWDIO 三个焊盘，也是邮票孔。接调试器下载程序、单步调试，不经过 USB。" },
    },
  },
  en: {
    label: "The Raspberry Pi Pico in 3D: the circuit board and its main parts, built from the official 3D model. Drag to turn it, pick a block to see where it is on the board, click a part to see what it does",
    overview:
      "This board is built from Raspberry Pi's published 3D model and design files: the outline, the castellations along both long edges, the debug pads at the right end and the main parts are where they really are. Drag to turn it; pick a block below to see which parts it is and where power and signals go; click a part to see what it does. The official model has no traces and none of the 29 small resistors and capacitors, so they aren't drawn here. The green LED D2 by the USB socket is on GPIO25; here it blinks, as if running the Blink program.",
    about: {
      power:
        "VBUS from USB goes through D1 and becomes VSYS, which C1 smooths on its way into U2. U2 and the inductor L1 turn it into 3V3, C2 smooths that, and it goes on to the RP2040 and the flash. The model has no copper, so the glowing arcs only show which part the power goes from and to, not the real traces.",
      sense:
        "The two dividers (R10 and R1 for VBUS, R5 and R6 for VSYS) and C3 are 1.0 × 0.5 mm or smaller and aren't in the official model; the one part you can see is Q1. A third of VSYS goes through Q1 into GPIO29 (ADC3); VBUS, divided down, goes into GPIO24.",
      core:
        "The board only gives the RP2040 3.3 V, the output of U2; the chip's own regulator makes the 1.1 V core voltage. Its eight 100 nF and three 2.2 µF decoupling capacitors are 0.6 × 0.3 mm and 1.0 × 0.5 mm, and aren't in the official model.",
      clock: "X1 sits right next to the RP2040, on its XIN and XOUT. The two 15 pF capacitors (C16, C17) and R14, 1 kΩ, are too small to be in the official model.",
      flash:
        "U3 sits right by the RP2040, joined to it by the six QSPI lines; the program is read from here as it runs. The BOOTSEL button SW1 connects through R11, 1 kΩ, to SS, the flash's chip select: hold it at power-up and the bootrom leaves the flash alone and goes straight into USB boot.",
      usb: "D+ and D− come out of J1, each through a 27 Ω resistor (R12, R13, 0.6 × 0.3 mm, not in the model), straight into the RP2040: it speaks USB itself, with no converter chip.",
    },
    labels: {
      power: { J1: "USB", D1: "D1", C1: "C1", U2: "U2 RT6150", L1: "L1", C2: "C2", U1: "RP2040" },
      sense: { D1: "D1 (VSYS)", Q1: "Q1", J1: "USB (VBUS)", U1: "RP2040" },
      core: { U2: "U2 3V3", C2: "C2", U1: "RP2040" },
      clock: { X1: "X1 12 MHz", U1: "RP2040" },
      flash: { U3: "U3 flash", SW1: "BOOTSEL", U1: "RP2040" },
      usb: { J1: "Micro-USB", U1: "RP2040" },
    },
    parts: {
      U1: { name: "RP2040", role: "The main chip, Raspberry Pi's own microcontroller: two Cortex-M0+ cores in a 7 × 7 mm QFN-56 package. It has no flash for programs inside; the program lives in U3 next to it, and an on-chip regulator makes the 1.1 V core voltage." },
      U2: { name: "RT6150B buck-boost regulator", role: "Makes 3.3 V from anything between 1.8 and 5.5 V on VSYS: it steps down when VSYS is above 3.3 V and up when it's below. EN goes to the 3V3_EN header pin, PS to GPIO23." },
      L1: { name: "2.2 µH inductor", role: "U2's energy-storage inductor, between its LX1 and LX2 pins." },
      C1: { name: "47 µF ceramic capacitor", role: "Input filter on VSYS, at U2's input." },
      C2: { name: "47 µF ceramic capacitor", role: "Output filter on 3V3, at U2's output." },
      D1: { name: "MBR120VLSF Schottky diode", role: "VBUS goes through it and becomes VSYS. It drops little (about 0.3 V at 1 A) and stops VSYS from flowing back into the USB port." },
      J1: { name: "Micro-USB socket", role: "VBUS powers the whole board through D1 and, divided by R10 and R1, tells GPIO24 that USB is plugged in; D+ and D− go through the 27 Ω resistors R12 and R13 straight into the RP2040." },
      Q1: { name: "DMG1012T N-channel MOSFET", role: "Its gate is on 3V3: while the board is powered it conducts and passes a third of VSYS to GPIO29 (ADC3); when 3V3 is switched off it opens, so the divider can't leak into the unpowered chip through the ADC pin." },
      X1: { name: "12 MHz crystal", role: "The RP2040's clock: 3.2 × 2.5 mm, ±30 ppm, wanting a 10 pF load (C16 and C17, 15 pF each). USB boot needs exactly 12 MHz." },
      U3: { name: "W25Q16JV flash (2 MB)", role: "Where the program lives, joined to the RP2040 by the six QSPI lines. At power-up the RP2040 runs its on-chip bootrom first, then reads the program from here." },
      SW1: { name: "BOOTSEL button", role: "One side is ground, the other goes through R11, 1 kΩ, to QSPI_SS. Hold it while powering up and the RP2040 skips the flash and goes into USB boot: a USB drive shows up on the computer." },
      D2: { name: "On-board LED (green)", role: "On GPIO25 through R3, 470 Ω; it lights when GPIO25 is high." },
      J0: { name: "40 castellated pads", role: "20 along each long edge, 2.54 mm apart. Each pad has a plated hole, and the board edge cuts another hole in half: solder on header pins, or solder the whole Pico straight onto another board as a module. It ships without headers; the 8 ground pads (AGND included) are square." },
      J2: { name: "SWD debug pads", role: "SWCLK, GND and SWDIO, castellated as well. A debugger connects here to load programs and step through them, without USB." },
    },
  },
}
