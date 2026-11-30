import type { BoardFocus } from "../three/BoardScene"

/*
 * The ESP32-DevKitC's 3D tour: what each block of the map shows on the real board, and what a click on a
 * part says about it. Parts and their places come from Espressif's PCB layout; what connects to what comes
 * from their schematic, as the walk-throughs in this folder read it (PowerWalk, UsbWalk, AutoWalk, EnWalk,
 * BootWalk, ModuleWalk). The layout print carries no net names, so the paths are drawn as arcs from part to
 * part (`links`), never as lit copper. C19, C20, R23 and R24 are on the board but not in the lesson: they get
 * no card rather than a guess. All of it loads with the scene, only when the reader picks 立体.
 */

/** Per block: the parts it is made of, the paths between them, labels over key parts. */
export const esp32Focus = (labels: Record<string, Record<string, string>>): Record<string, BoardFocus> => ({
  power: {
    parts: ["J1", "D3", "C1", "R2", "D1", "U2", "C3"],
    nets: [],
    // VBUS → D3 → EXT_5V → U2 → VDD33 → the module; EXT_5V also lights D1 through R2
    links: [
      { from: "J1", to: "D3", tone: "power" },
      { from: "D3", to: "U2", tone: "power" },
      { from: "D3", to: "R2", tone: "power" },
      { from: "R2", to: "D1", tone: "power" },
      { from: "U2", to: "D2", tone: "power" },
    ],
    labels: labels.power,
  },
  usb: {
    parts: ["J1", "D4", "D5", "D6", "R25", "R26", "U1", "R17", "R18"],
    nets: [],
    // D+ D− straight into the CP2102N; its TXD → R18 → RXD0, the module's TXD0 → R17 → its RXD
    links: [
      { from: "J1", to: "U1", tone: "signal" },
      { from: "U1", to: "R18", tone: "signal" },
      { from: "R18", to: "D2", tone: "signal" },
      { from: "D2", to: "R17", tone: "signal" },
      { from: "R17", to: "U1", tone: "signal" },
    ],
    labels: labels.usb,
  },
  auto: {
    parts: ["U1", "R21", "R22", "Q1", "Q2"],
    nets: [],
    // DTR → R21 → Q1's base, RTS → R22 → Q2's base; Q1 pulls EN, Q2 pulls IO0
    links: [
      { from: "U1", to: "R21", tone: "signal" },
      { from: "R21", to: "Q1", tone: "signal" },
      { from: "U1", to: "R22", tone: "signal" },
      { from: "R22", to: "Q2", tone: "signal" },
      { from: "Q1", to: "D2", tone: "signal" },
      { from: "Q2", to: "D2", tone: "signal" },
    ],
    labels: labels.auto,
  },
  en: {
    parts: ["R11", "C9", "C14", "SW2", "Q1"],
    nets: [],
    // all on EN: R11 up to 3.3 V, C9 and C14 to ground, SW2 and Q1 pull it down
    links: [
      { from: "R11", to: "D2", tone: "power" },
      { from: "SW2", to: "D2", tone: "signal" },
      { from: "Q1", to: "D2", tone: "signal" },
    ],
    labels: labels.en,
  },
  boot: {
    parts: ["SW1", "Q2"],
    nets: [],
    links: [
      { from: "SW1", to: "D2", tone: "signal" },
      { from: "Q2", to: "D2", tone: "signal" },
    ],
    labels: labels.boot,
  },
  module: {
    parts: ["D2", "C21", "C22"],
    nets: [],
    links: [{ from: "U2", to: "D2", tone: "power" }],
    labels: labels.module,
  },
})

export const ESP32_SOLID_COPY = {
  zh: {
    label: "ESP32-DevKitC V4 的立体图：真实的电路板、走线和元件，可以拖动旋转，点一块看它在板子上的位置，点一个元件看它的作用",
    overview:
      "这是照乐鑫公布的 PCB 版图搭出来的 ESP32-DevKitC V4：板形、焊盘、走线和丝印都在原来的位置。拖动旋转；点下面一块，看它是哪几个元件；点元件看它是干什么的。版图里没有网络名，电和信号的去向画成板子上方的弧线，不是真的走线。伸出板外的那一截是模组的天线，红色电源灯一直亮着。",
    about: {
      power: "USB 的 5 V 从 Micro USB 进来，先过 D3 变成 EXT_5V，C1 和红灯 D1 挂在这一段上；U2 AMS1117 再把它降成 3.3 V，C3 在输出端，送进模组。弧线就是电走的路，光点从插座往外跑。",
      usb: "D+、D− 从插座直接进 U1 CP2102N，D4–D6 三只 ESD 二极管挨着插座，R25、R26 分压告诉它 USB 插着。它的 TXD、RXD 经 0 Ω 的 R18、R17 和模组的 RXD0、TXD0 相连，两个方向的光点各走一边。",
      auto: "CP2102N 的 DTR 经 R21 进 Q1，RTS 经 R22 进 Q2；Q1 拉低 EN，Q2 拉低 IO0，两根线都通到模组。",
      en: "R11 把 EN 拉到 3.3 V，C9 和并在 EN 键上的 C14 让它慢慢升起来；EN 键 SW2 和 Q1 都能把它拉低。",
      boot: "BOOT 键 SW1 和 Q2 都接在 IO0 上，芯片离开复位时 IO0 是低，就进下载模式。键旁那对空着的焊盘是 C15：早期的板子贴着它，上电会误进下载模式，后来改成不贴。",
      module: "铁壳下面是 ESP32 芯片、40 MHz 晶振和 flash；伸出板边约 6 mm 的那一截是 PCB 天线，下面没有电路板。C21、C22 在模组的 3.3 V 上；两排排针朝下，模组的引脚都引到这里。",
    },
    labels: {
      power: { J1: "Micro USB", D3: "D3 BAT760", U2: "U2 AMS1117", C1: "C1 22 μF", C3: "C3 22 μF", D1: "D1 红灯" },
      usb: { J1: "Micro USB", U1: "U1 CP2102N", D4: "D4–D6 ESD", R18: "R17 · R18 0 Ω", R25: "R25 · R26" },
      auto: { U1: "CP2102N", R21: "R21", R22: "R22", Q1: "Q1 → EN", Q2: "Q2 → IO0" },
      en: { R11: "R11 10 kΩ", C9: "C9", C14: "C14", SW2: "EN 键", Q1: "Q1" },
      boot: { SW1: "BOOT 键", Q2: "Q2" },
      module: { D2: "ESP32-WROOM-32E", C21: "C21 22 μF", C22: "C22 0.1 μF" },
    },
    parts: {
      J1: { name: "Micro USB 插座", role: "板上唯一的 USB 口：电脑的 5 V 从这里进来，经 D3 给整块板子供电；D+、D− 直接去 CP2102N。" },
      D6: { name: "ESD 保护二极管（LESD5D5.0）", role: "接在 VBUS 上：静电打到 USB 线上时，先从它泄到地。" },
      D5: { name: "ESD 保护二极管（LESD5D5.0）", role: "接在 D+ 上：静电先从它泄到地，保护 CP2102N。" },
      D4: { name: "ESD 保护二极管（LESD5D5.0）", role: "接在 D− 上：静电先从它泄到地，保护 CP2102N。" },
      R25: { name: "22.1 kΩ 电阻", role: "和 R26 把 VBUS 的 5 V 分压成约 3.4 V，送进 CP2102N 的 VBUS 脚，让它知道 USB 线插着。" },
      R26: { name: "47.5 kΩ 电阻", role: "VBUS 分压的下半截，和 R25 一起。" },
      U1: { name: "CP2102N USB 转串口芯片", role: "把电脑的 USB 翻译成串口，TXD、RXD 接 ESP32 的 UART0；DTR、RTS 两根控制线去自动下载电路。它用板上的 3.3 V 供电。" },
      R18: { name: "0 Ω 电阻", role: "CP2102N 的 TXD 到 ESP32 的 RXD0（IO3）。0 Ω 相当于一段导线，只是留了个能拆开的位置。" },
      R17: { name: "0 Ω 电阻", role: "ESP32 的 TXD0（IO1）到 CP2102N 的 RXD。排针上的 TX、RX 就接在这两根线上。" },
      R21: { name: "10 kΩ 电阻", role: "DTR 经它接 Q1 的基极。" },
      R22: { name: "10 kΩ 电阻", role: "RTS 经它接 Q2 的基极。" },
      Q1: { name: "SS8050 NPN 三极管", role: "基极接 DTR（经 R21），发射极接 RTS，集电极接 EN：DTR 高、RTS 低时导通，把 EN 拉低，芯片复位。" },
      Q2: { name: "SS8050 NPN 三极管", role: "基极接 RTS（经 R22），发射极接 DTR，集电极接 IO0：RTS 高、DTR 低时导通，把 IO0 拉低。" },
      R11: { name: "10 kΩ 电阻", role: "把 EN 上拉到 3.3 V。和 C9、C14 一起，EN 放开后约 2.8 ms 芯片才离开复位。" },
      C9: { name: "0.1 μF 电容", role: "EN 和地之间的电容，和 R11 组成 RC，让 EN 慢慢升起来。" },
      C14: { name: "0.1 μF 电容", role: "并在 EN 键两端，其实也是一只从 EN 到地的电容，和 C9 加在一起。" },
      SW2: { name: "EN 键", role: "按下把 EN 直接接地，芯片复位；松开后 EN 沿 RC 曲线回来，芯片从头启动。" },
      SW1: { name: "BOOT 键", role: "按下把 IO0 接地。按住 BOOT 再按一下 EN，芯片进入下载模式。" },
      D3: { name: "BAT760 肖特基二极管", role: "USB 的 VBUS 先过它，后面这段叫 EXT_5V，直接引到排针的 5V 脚。压降比普通二极管小；从 5V 脚供电时它挡着，电不会倒灌进电脑。" },
      C1: { name: "22 μF 电容", role: "接在 EXT_5V 上，也就是 AMS1117 的输入端。" },
      U2: { name: "AMS1117-3.3 线性稳压器", role: "把 EXT_5V 降成 3.3 V（VDD33），给模组和 CP2102N。输入要比输出高约 1.1 V 才稳得住。" },
      C3: { name: "22 μF 电容", role: "AMS1117 输出端（VDD33）的电容。" },
      D1: { name: "电源指示灯（红）", role: "经 R2 接在 EXT_5V 上，看的是 5 V 那一段：只从 3V3 脚给板子供电时，它不亮。" },
      R2: { name: "2 kΩ 电阻", role: "红灯 D1 的限流电阻。" },
      D2: { name: "ESP32-WROOM-32E 模组", role: "铁壳下面是 ESP32-D0WD-V3 芯片、40 MHz 晶振和 flash，伸出板边的那一截是 PCB 天线。你的程序在这里跑。" },
      C21: { name: "22 μF 电容", role: "模组 3.3 V 上的大电容：模组发 Wi-Fi 时电流会突然变大，它就近顶上。" },
      C22: { name: "0.1 μF 电容", role: "模组 3.3 V 上的小电容，滤掉高频的波动。" },
      J2: { name: "排针（3V3 这一排）", role: "19 根针朝下，插面包板用。从模组那头起：3V3、EN、VP、VN、34、35、32、33、25、26、27、14、12、GND、13、D2、D3、CMD、5V。D2、D3、CMD 是 flash 的那几根线，不能拿来用。" },
      J3: { name: "排针（GND 这一排）", role: "从模组那头起：GND、23、22、TX、RX、21、GND、19、18、5、17、16、4、0、2、15、D1、D0、CLK。TX、RX 连着 CP2102N；0、2、5、15 是启动脚；D1、D0、CLK 是 flash 的线，不能用。" },
    },
  },
  en: {
    label: "The ESP32-DevKitC V4 in 3D: the real circuit board, traces and parts. Drag to turn it, pick a block to see where it is on the board, click a part to see what it does",
    overview:
      "This is the ESP32-DevKitC V4 built from Espressif's published PCB layout: the outline, pads, traces and silkscreen are where they really are. Drag to turn it; pick a block below to see which parts it is; click a part to see what it does. The layout carries no net names, so where power and signals go is drawn as arcs above the board, not as the traces themselves. The strip sticking out past the board is the module's antenna, and the red power LED stays lit.",
    about: {
      power: "USB's 5 V comes in at the Micro USB socket and passes D3 to become EXT_5V, where C1 and the red LED D1 hang; U2, an AMS1117, brings it down to 3.3 V, with C3 on its output, and on into the module. The arcs are the path the power takes, with pulses running out from the socket.",
      usb: "D+ and D− go straight from the socket into U1, the CP2102N, past three ESD diodes, D4–D6, right by the socket; R25 and R26 divide VBUS to tell it USB is plugged in. Its TXD and RXD connect to the module's RXD0 and TXD0 through the 0 Ω R18 and R17, with pulses running each way.",
      auto: "The CP2102N's DTR goes through R21 into Q1, and RTS through R22 into Q2; Q1 pulls EN low and Q2 pulls IO0 low, and both lines run to the module.",
      en: "R11 pulls EN up to 3.3 V, and C9 plus C14, across the EN button, make it rise slowly; the EN button SW2 and Q1 can both pull it low.",
      boot: "The BOOT button SW1 and Q2 both connect to IO0; if IO0 is low when the chip leaves reset, it enters download mode. The empty pair of pads by the button is C15: early boards had it fitted and went into download mode at power-up, so it was later left off.",
      module: "Under the metal can are the ESP32 chip, a 40 MHz crystal and the flash; the strip sticking out about 6 mm past the board edge is the PCB antenna, with no board under it. C21 and C22 sit on the module's 3.3 V; the two header rows point down, and the module's pins all lead to them.",
    },
    labels: {
      power: { J1: "Micro USB", D3: "D3 BAT760", U2: "U2 AMS1117", C1: "C1 22 μF", C3: "C3 22 μF", D1: "D1 red LED" },
      usb: { J1: "Micro USB", U1: "U1 CP2102N", D4: "D4–D6 ESD", R18: "R17 · R18 0 Ω", R25: "R25 · R26" },
      auto: { U1: "CP2102N", R21: "R21", R22: "R22", Q1: "Q1 → EN", Q2: "Q2 → IO0" },
      en: { R11: "R11 10 kΩ", C9: "C9", C14: "C14", SW2: "EN button", Q1: "Q1" },
      boot: { SW1: "BOOT button", Q2: "Q2" },
      module: { D2: "ESP32-WROOM-32E", C21: "C21 22 μF", C22: "C22 0.1 μF" },
    },
    parts: {
      J1: { name: "Micro USB socket", role: "The board's only USB port: the computer's 5 V comes in here and powers the whole board through D3; D+ and D− go straight to the CP2102N." },
      D6: { name: "ESD protection diode (LESD5D5.0)", role: "On VBUS: static that hits the USB cable drains to ground through it first." },
      D5: { name: "ESD protection diode (LESD5D5.0)", role: "On D+: static drains to ground through it first, protecting the CP2102N." },
      D4: { name: "ESD protection diode (LESD5D5.0)", role: "On D−: static drains to ground through it first, protecting the CP2102N." },
      R25: { name: "22.1 kΩ resistor", role: "With R26, divides VBUS's 5 V down to about 3.4 V for the CP2102N's VBUS pin, so it knows a USB cable is plugged in." },
      R26: { name: "47.5 kΩ resistor", role: "The lower half of the VBUS divider, with R25." },
      U1: { name: "CP2102N USB-to-serial chip", role: "Translates the computer's USB into serial; TXD and RXD go to the ESP32's UART0, and the DTR and RTS control lines go to the auto-program circuit. It runs on the board's 3.3 V." },
      R18: { name: "0 Ω resistor", role: "From the CP2102N's TXD to the ESP32's RXD0 (IO3). A 0 Ω is as good as a piece of wire; it just leaves a spot where the link can be removed." },
      R17: { name: "0 Ω resistor", role: "From the ESP32's TXD0 (IO1) to the CP2102N's RXD. The TX and RX header pins sit on these two lines." },
      R21: { name: "10 kΩ resistor", role: "DTR reaches Q1's base through it." },
      R22: { name: "10 kΩ resistor", role: "RTS reaches Q2's base through it." },
      Q1: { name: "SS8050 NPN transistor", role: "Base to DTR (through R21), emitter to RTS, collector to EN: it conducts when DTR is high and RTS low, pulling EN low, and the chip resets." },
      Q2: { name: "SS8050 NPN transistor", role: "Base to RTS (through R22), emitter to DTR, collector to IO0: it conducts when RTS is high and DTR low, pulling IO0 low." },
      R11: { name: "10 kΩ resistor", role: "Pulls EN up to 3.3 V. With C9 and C14, the chip leaves reset about 2.8 ms after EN is let go." },
      C9: { name: "0.1 μF capacitor", role: "Between EN and ground; with R11 it forms the RC that makes EN rise slowly." },
      C14: { name: "0.1 μF capacitor", role: "Across the EN button, which makes it just another capacitor from EN to ground, adding to C9." },
      SW2: { name: "EN button", role: "Pressing it connects EN straight to ground and the chip resets; let go, and EN comes back along the RC curve and the chip starts over." },
      SW1: { name: "BOOT button", role: "Pressing it connects IO0 to ground. Hold BOOT and tap EN, and the chip enters download mode." },
      D3: { name: "BAT760 Schottky diode", role: "USB's VBUS passes it first; the section after it is EXT_5V, which goes straight to the 5V header pin. It drops less voltage than an ordinary diode, and when you power the board from the 5V pin it blocks the way back into the computer." },
      C1: { name: "22 μF capacitor", role: "On EXT_5V, which is the AMS1117's input." },
      U2: { name: "AMS1117-3.3 linear regulator", role: "Brings EXT_5V down to 3.3 V (VDD33) for the module and the CP2102N. Its input needs to be about 1.1 V above its output for it to regulate." },
      C3: { name: "22 μF capacitor", role: "On the AMS1117's output (VDD33)." },
      D1: { name: "Power LED (red)", role: "On EXT_5V through R2, so it watches the 5 V section: power the board only through the 3V3 pin and it stays off." },
      R2: { name: "2 kΩ resistor", role: "The current-limiting resistor for the red LED D1." },
      D2: { name: "ESP32-WROOM-32E module", role: "Under the metal can are an ESP32-D0WD-V3 chip, a 40 MHz crystal and the flash; the strip sticking out past the board is the PCB antenna. Your program runs here." },
      C21: { name: "22 μF capacitor", role: "The big capacitor on the module's 3.3 V: when the module transmits over Wi-Fi the current jumps, and it covers the jump from close by." },
      C22: { name: "0.1 μF capacitor", role: "The small capacitor on the module's 3.3 V, filtering out fast ripple." },
      J2: { name: "Header (the 3V3 row)", role: "19 pins pointing down, for a breadboard. From the module end: 3V3, EN, VP, VN, 34, 35, 32, 33, 25, 26, 27, 14, 12, GND, 13, D2, D3, CMD, 5V. D2, D3 and CMD are flash lines; you can't use them." },
      J3: { name: "Header (the GND row)", role: "From the module end: GND, 23, 22, TX, RX, 21, GND, 19, 18, 5, 17, 16, 4, 0, 2, 15, D1, D0, CLK. TX and RX connect to the CP2102N; 0, 2, 5 and 15 are strapping pins; D1, D0 and CLK are flash lines you can't use." },
    },
  },
}
