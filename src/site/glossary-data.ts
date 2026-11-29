import type { Locale } from "../i18n/locale.ts"

export interface GlossaryEntry {
  term: string
  /** English name or what the abbreviation stands for. */
  en?: string
  /** One or two plain sentences. */
  text: string
  /** The same in English. */
  textEn: string
  /** Lesson key ("basics/ohms-law") where it is taught. */
  lesson?: string
}

/** Kept in rough learning order; the page sorts and filters it. */
export const GLOSSARY: GlossaryEntry[] = [
  { term: "电压", en: "Voltage", text: "两点之间的电位差，推动电荷流动的「压力」。单位伏特（V）。", textEn: "The difference in electric potential between two points: the “pressure” that pushes charge around. Measured in volts (V).", lesson: "basics/voltage-current-resistance" },
  { term: "电流", en: "Current", text: "电荷流动的快慢，每秒流过多少电荷。单位安培（A）。", textEn: "How fast charge flows: how much charge passes a point each second. Measured in amperes (A).", lesson: "basics/voltage-current-resistance" },
  { term: "电阻", en: "Resistance", text: "材料对电流的阻碍程度。单位欧姆（Ω）。也指电阻器这种元件。", textEn: "How strongly a material opposes current. Measured in ohms (Ω). The part made to provide it is a resistor.", lesson: "basics/voltage-current-resistance" },
  { term: "欧姆定律", en: "Ohm's law", text: "流过电阻的电流等于两端电压除以阻值：I = V / R。", textEn: "The current through a resistor equals the voltage across it divided by its resistance: I = V / R.", lesson: "basics/ohms-law" },
  { term: "压降", en: "Voltage drop", text: "电流流过元件时，元件两端出现的电压。电阻上的压降是 I × R。", textEn: "The voltage that appears across a part when current flows through it. Across a resistor it is I × R.", lesson: "basics/ohms-law" },
  { term: "功率", en: "Power", text: "每秒转换的能量，P = V × I。单位瓦特（W）。元件发热的多少由它决定。", textEn: "Energy converted per second, P = V × I. Measured in watts (W). It decides how hot a part gets.", lesson: "basics/power-energy" },
  { term: "串联", en: "Series", text: "元件首尾相接，流过同一个电流，总电阻相加。", textEn: "Parts connected end to end. They carry the same current, and their resistances add.", lesson: "basics/series-parallel" },
  { term: "并联", en: "Parallel", text: "元件两端分别接在一起，承受同一个电压，电流分流。", textEn: "Parts connected across the same two points. They share one voltage, and the current splits between them.", lesson: "basics/series-parallel" },
  { term: "分压器", en: "Voltage divider", text: "两只串联电阻，从中间取出按阻值比例缩小的电压。", textEn: "Two resistors in series. The point between them gives a smaller voltage, scaled by the ratio of the resistors.", lesson: "basics/voltage-divider" },
  { term: "KCL", en: "Kirchhoff's current law", text: "基尔霍夫电流定律：流进一个节点的电流之和等于流出的电流之和。", textEn: "The currents flowing into a node add up to the currents flowing out.", lesson: "basics/voltage-divider" },
  { term: "KVL", en: "Kirchhoff's voltage law", text: "基尔霍夫电压定律：沿任意闭合回路走一圈，电压升降的总和为零。", textEn: "Go once around any closed loop, and the voltage rises and drops add up to zero.", lesson: "basics/voltage-divider" },
  { term: "地", en: "Ground, GND", text: "电路里约定为 0 V 的参考点，其他电压都是相对它说的。不一定接大地。", textEn: "The point in a circuit agreed to be 0 V. Every other voltage is measured from it. It isn't necessarily connected to the earth.", lesson: "schematics/reading-schematics" },
  { term: "电容", en: "Capacitance", text: "储存电荷的能力，单位法拉（F）。电容两端的电压不能突变。", textEn: "The ability to store charge, measured in farads (F). The voltage across a capacitor can't change instantly.", lesson: "components/capacitors" },
  { term: "时间常数", en: "Time constant, τ", text: "RC 电路里 τ = R × C。经过 1 个 τ 充到 63%，约 5 个 τ 充满。", textEn: "In an RC circuit, τ = R × C. After one τ the capacitor is charged to 63%; after about 5 τ it is full.", lesson: "components/capacitors" },
  { term: "去耦电容", en: "Decoupling capacitor", text: "紧贴芯片电源引脚的小电容，就近提供瞬间电流、滤掉电源上的噪声。常用 100 nF。", textEn: "A small capacitor right next to a chip's power pin. It supplies sudden bursts of current close by and filters noise off the supply. 100 nF is typical.", lesson: "components/capacitors" },
  { term: "ESR", en: "Equivalent series resistance", text: "等效串联电阻：真实电容内部串着的一点电阻，影响滤波效果和发热。", textEn: "The small resistance in series inside a real capacitor. It affects how well the capacitor filters and how hot it gets.", lesson: "components/capacitors" },
  { term: "电感", en: "Inductance", text: "阻碍电流变化的能力，单位亨利（H）。流过电感的电流不能突变。", textEn: "The ability to oppose a change in current, measured in henries (H). The current through an inductor can't change instantly.", lesson: "components/inductors" },
  { term: "续流二极管", en: "Flyback diode", text: "反向并在线圈两端的二极管，开关断开时给电感电流一条路，保护开关管。", textEn: "A diode connected backward across a coil. When the switch opens, it gives the inductor's current a path and protects the switching transistor.", lesson: "components/inductors" },
  { term: "有效值", en: "RMS", text: "交流电在发热效果上等效的直流值。正弦波的有效值是峰值的 0.707 倍。", textEn: "Root mean square: the DC value that heats a resistor as much as the AC does. For a sine wave it is 0.707 times the peak.", lesson: "ac-signals/waveforms" },
  { term: "占空比", en: "Duty cycle", text: "一个周期里高电平所占的时间比例。", textEn: "The fraction of each period the signal spends high.", lesson: "digital/pwm" },
  { term: "阻抗", en: "Impedance", text: "交流电路里对电流的总阻碍，包含电阻和电抗，随频率变化。单位欧姆。", textEn: "The total opposition to current in an AC circuit, made of resistance and reactance. It changes with frequency. Measured in ohms.", lesson: "ac-signals/impedance" },
  { term: "容抗", en: "Capacitive reactance", text: "电容对交流的阻碍，Xc = 1 / (2πfC)。频率越高容抗越小。", textEn: "A capacitor's opposition to AC, Xc = 1 / (2πfC). The higher the frequency, the lower it is.", lesson: "ac-signals/impedance" },
  { term: "感抗", en: "Inductive reactance", text: "电感对交流的阻碍，XL = 2πfL。频率越高感抗越大。", textEn: "An inductor's opposition to AC, XL = 2πfL. The higher the frequency, the higher it is.", lesson: "ac-signals/impedance" },
  { term: "截止频率", en: "Cutoff frequency", text: "滤波器输出降到 −3 dB（约 70.7%）时的频率。RC 滤波器是 1 / (2πRC)。", textEn: "The frequency where a filter's output has fallen to −3 dB (about 70.7%). For an RC filter it is 1 / (2πRC).", lesson: "ac-signals/rc-filters" },
  { term: "波特图", en: "Bode plot", text: "用对数频率轴画出的增益和相位曲线，一眼看出电路对各频率的响应。", textEn: "Gain and phase plotted on a logarithmic frequency axis. It shows at a glance how a circuit responds at each frequency.", lesson: "ac-signals/rc-filters" },
  { term: "谐振", en: "Resonance", text: "电感和电容的电抗在某个频率上互相抵消，电路响应出现尖峰。", textEn: "At one frequency the reactances of an inductor and a capacitor cancel, and the circuit's response peaks.", lesson: "ac-signals/resonance" },
  { term: "Q 值", en: "Quality factor", text: "品质因数：谐振峰有多尖。Q 越高选频越好，带宽越窄。", textEn: "How sharp a resonant peak is. The higher the Q, the more selective the circuit and the narrower its bandwidth.", lesson: "ac-signals/resonance" },
  { term: "分贝", en: "Decibel, dB", text: "用对数表示的比值。功率比用 10·log，电压比用 20·log。3 dB 约为功率的 2 倍。", textEn: "A ratio on a logarithmic scale. Power ratios use 10·log, voltage ratios 20·log. 3 dB is about twice the power.", lesson: "ac-signals/spectrum" },
  { term: "谐波", en: "Harmonic", text: "频率是基波整数倍的正弦成分。方波由基波和一串奇次谐波叠加而成。", textEn: "A sine component at a whole-number multiple of the fundamental frequency. A square wave is the fundamental plus a series of odd harmonics.", lesson: "ac-signals/spectrum" },
  { term: "二极管", en: "Diode", text: "只让电流单向通过的器件。硅二极管导通压降约 0.7 V。", textEn: "A part that lets current through in one direction only. A silicon diode drops about 0.7 V when it conducts.", lesson: "semiconductors/diodes" },
  { term: "正向压降", en: "Forward voltage, Vf", text: "二极管或 LED 导通时两端的电压。硅管约 0.7 V，红色 LED 约 2 V，蓝白 LED 约 3 V。", textEn: "The voltage across a diode or LED when it conducts. About 0.7 V for silicon, about 2 V for a red LED, about 3 V for blue and white LEDs.", lesson: "semiconductors/diodes" },
  { term: "肖特基二极管", en: "Schottky diode", text: "压降低（0.2–0.4 V）、开关快的二极管，常用于电源和防反接。", textEn: "A diode with a low drop (0.2–0.4 V) that switches fast. Common in power supplies and reverse-polarity protection.", lesson: "semiconductors/diodes" },
  { term: "稳压二极管", en: "Zener diode", text: "工作在反向击穿区，两端电压基本恒定，用作简单的稳压或钳位。", textEn: "Works in reverse breakdown, where the voltage across it stays nearly constant. Used as a simple regulator or clamp.", lesson: "semiconductors/leds-zeners" },
  { term: "三极管", en: "BJT", text: "双极结型晶体管：用基极的小电流控制集电极的大电流。分 NPN 和 PNP。", textEn: "Bipolar junction transistor: a small base current controls a large collector current. Comes as NPN or PNP.", lesson: "semiconductors/bjt" },
  { term: "β", en: "hFE, current gain", text: "三极管的电流放大倍数：集电极电流与基极电流之比，通常几十到几百。", textEn: "A transistor's current gain: collector current divided by base current. Usually tens to hundreds.", lesson: "semiconductors/bjt" },
  { term: "饱和", en: "Saturation", text: "三极管完全导通的状态，集电极与发射极之间只剩约 0.2 V，用作开关时就工作在这里。", textEn: "A transistor fully on, with only about 0.2 V left between collector and emitter. A transistor used as a switch works here.", lesson: "semiconductors/bjt" },
  { term: "MOSFET", en: "Metal-oxide-semiconductor FET", text: "用栅极电压控制导通的场效应管，栅极几乎不取电流。分 N 沟道和 P 沟道。", textEn: "A field-effect transistor turned on by the voltage on its gate. The gate draws almost no current. Comes as N-channel or P-channel.", lesson: "semiconductors/mosfet" },
  { term: "阈值电压", en: "Threshold voltage, Vgs(th)", text: "MOSFET 刚开始导通所需的栅源电压。要完全导通，Vgs 得明显高于它。", textEn: "The gate–source voltage at which a MOSFET just starts to conduct. To turn it fully on, Vgs has to be well above it.", lesson: "semiconductors/mosfet" },
  { term: "导通电阻", en: "On-resistance, Rds(on)", text: "MOSFET 完全导通时漏源之间的电阻，越小发热越少。", textEn: "The resistance between drain and source when a MOSFET is fully on. The lower it is, the less it heats up.", lesson: "semiconductors/mosfet" },
  { term: "运放", en: "Op-amp", text: "运算放大器：增益极高的差分放大器，配上负反馈就得到精确可控的放大电路。", textEn: "Operational amplifier: a differential amplifier with very high gain. Add negative feedback and you get an amplifier that is precise and easy to set.", lesson: "analog/opamp-basics" },
  { term: "虚短", en: "Virtual short", text: "负反馈下，运放两个输入端的电压几乎相等。", textEn: "With negative feedback, an op-amp's two inputs sit at almost the same voltage.", lesson: "analog/opamp-basics" },
  { term: "虚断", en: "Virtual open", text: "运放的输入端几乎不取电流。", textEn: "An op-amp's inputs draw almost no current.", lesson: "analog/opamp-basics" },
  { term: "比较器", en: "Comparator", text: "比较两个电压谁高，输出高或低电平。", textEn: "Compares two voltages and outputs high or low depending on which is higher.", lesson: "analog/opamp-basics" },
  { term: "负反馈", en: "Negative feedback", text: "把输出的一部分反相送回输入，牺牲增益换来稳定和精确。", textEn: "Feeding part of the output back to the input, inverted. It trades gain for stability and precision.", lesson: "analog/opamp-basics" },
  { term: "静态工作点", en: "Q point, bias point", text: "没有输入信号时放大管的电压电流。设在线性区中间，信号才能不失真地摆动。", textEn: "An amplifier transistor's voltages and currents with no input signal. Set it in the middle of the linear region so the signal can swing without distortion.", lesson: "analog/transistor-amplifier" },
  { term: "整流", en: "Rectification", text: "把交流变成单方向的脉动直流，通常用二极管或整流桥。", textEn: "Turning AC into pulsing DC that flows one way, usually with diodes or a bridge rectifier.", lesson: "power/rectifiers" },
  { term: "纹波", en: "Ripple", text: "直流电源输出上残留的周期性波动。", textEn: "The periodic wobble left on the output of a DC supply.", lesson: "power/rectifiers" },
  { term: "LDO", en: "Low-dropout regulator", text: "低压差线性稳压器。简单安静，但多余的电压全变成热。", textEn: "A linear regulator that needs only a small difference between input and output. Simple and quiet, but all the excess voltage becomes heat.", lesson: "power/linear-regulators" },
  { term: "压差", en: "Dropout voltage", text: "线性稳压器正常工作所需的最小输入输出电压差。", textEn: "The smallest difference between input and output a linear regulator needs to keep working.", lesson: "power/linear-regulators" },
  { term: "Buck", en: "Step-down converter", text: "降压型开关电源：用开关管、电感和电容高效地把电压降下来。", textEn: "A switching supply that lowers a voltage efficiently with a switch, an inductor and a capacitor.", lesson: "power/switching-regulators" },
  { term: "Boost", en: "Step-up converter", text: "升压型开关电源：先让电感储能，再把它叠加到输入上得到更高电压。", textEn: "A switching supply that stores energy in an inductor, then stacks it on top of the input to get a higher voltage.", lesson: "power/switching-regulators" },
  { term: "mAh", en: "Milliamp-hour", text: "电池容量单位。2000 mAh 表示以 200 mA 放电大约能用 10 小时。", textEn: "A unit of battery capacity. 2000 mAh means about 10 hours at 200 mA.", lesson: "power/batteries" },
  { term: "逻辑电平", en: "Logic level", text: "数字电路里代表 0 和 1 的电压范围，例如 3.3 V 系统里高于 2 V 算高电平。", textEn: "The voltage ranges that stand for 0 and 1 in a digital circuit. In a 3.3 V system, for example, anything above 2 V counts as high.", lesson: "digital/logic-gates" },
  { term: "真值表", en: "Truth table", text: "列出所有输入组合及其对应输出的表格。", textEn: "A table that lists every combination of inputs and the output for each.", lesson: "digital/logic-gates" },
  { term: "触发器", en: "Flip-flop", text: "能记住 1 位数据的电路，只在时钟边沿更新。", textEn: "A circuit that remembers 1 bit and updates only on a clock edge.", lesson: "digital/sequential" },
  { term: "ADC", en: "Analog-to-digital converter", text: "模数转换器：把电压量化成数字。位数决定分辨率。", textEn: "Turns a voltage into a number. The number of bits sets the resolution.", lesson: "digital/adc-dac" },
  { term: "DAC", en: "Digital-to-analog converter", text: "数模转换器：把数字变回电压。", textEn: "Turns a number back into a voltage.", lesson: "digital/adc-dac" },
  { term: "采样率", en: "Sample rate", text: "每秒采样的次数。必须高于信号最高频率的 2 倍，否则会混叠。", textEn: "How many samples are taken per second. It must be more than twice the signal's highest frequency, or the signal aliases.", lesson: "digital/adc-dac" },
  { term: "混叠", en: "Aliasing", text: "采样太慢时，高频信号被错认成低频信号的现象。", textEn: "When sampling is too slow, a high-frequency signal shows up as a false low-frequency one.", lesson: "digital/adc-dac" },
  { term: "PWM", en: "Pulse-width modulation", text: "脉宽调制：用快速开关的占空比来控制平均电压或功率。", textEn: "Switching on and off quickly and setting the duty cycle to control the average voltage or power.", lesson: "digital/pwm" },
  { term: "GPIO", en: "General-purpose input/output", text: "单片机的通用输入输出引脚，可由程序设为输入或输出。", textEn: "A microcontroller's general-purpose pins. The program sets each one as an input or an output.", lesson: "mcu/gpio" },
  { term: "上拉电阻", en: "Pull-up resistor", text: "把信号线经电阻接到电源，让它在没人驱动时保持高电平。", textEn: "A resistor from a signal line to the supply, so the line stays high when nothing drives it.", lesson: "mcu/gpio" },
  { term: "开漏", en: "Open drain", text: "只能把线拉低、不能主动拉高的输出方式，要配上拉电阻。多个设备可以共用一根线。", textEn: "An output that can only pull the line low, never drive it high, so it needs a pull-up resistor. Several devices can share one line.", lesson: "mcu/gpio" },
  { term: "推挽", en: "Push-pull", text: "既能主动输出高电平又能主动输出低电平的输出方式。", textEn: "An output that actively drives both high and low.", lesson: "mcu/gpio" },
  { term: "消抖", en: "Debounce", text: "机械按键按下时触点会弹跳几毫秒，用电容或软件延时滤掉这些抖动。", textEn: "A mechanical button's contacts bounce for a few milliseconds when pressed. A capacitor or a software delay filters out the bounce.", lesson: "mcu/gpio" },
  { term: "UART", en: "Universal asynchronous receiver-transmitter", text: "异步串口：TX、RX 两根线，双方约定波特率，不需要时钟线。", textEn: "Asynchronous serial: two lines, TX and RX. Both sides agree on a baud rate, so no clock line is needed.", lesson: "mcu/uart" },
  { term: "波特率", en: "Baud rate", text: "串口每秒传输的码元数，常用 9600 和 115200。", textEn: "How many symbols a serial port sends per second. 9600 and 115200 are common.", lesson: "mcu/uart" },
  { term: "I²C", en: "Inter-integrated circuit", text: "两线制总线（SDA、SCL），靠地址区分多个从机，开漏输出加上拉。", textEn: "A two-wire bus (SDA, SCL). Devices are told apart by address, and the open-drain lines need pull-up resistors.", lesson: "mcu/i2c" },
  { term: "SPI", en: "Serial peripheral interface", text: "四线同步总线（SCK、MOSI、MISO、CS），速度快，每个从机一根片选。", textEn: "A fast four-wire synchronous bus (SCK, MOSI, MISO, CS), with one chip-select line per device.", lesson: "mcu/spi" },
  { term: "差分信号", en: "Differential signaling", text: "用两根线上的电压差表示信号，共同受到的干扰互相抵消。CAN、RS-485、USB 都用它。", textEn: "The signal is the voltage difference between two wires, so noise picked up by both cancels out. CAN, RS-485 and USB use it.", lesson: "mcu/buses-overview" },
  { term: "灵敏度", en: "Sensitivity", text: "传感器输出变化量与被测量变化量之比。", textEn: "How much a sensor's output changes for a given change in what it measures.", lesson: "sensors/sensor-basics" },
  { term: "NTC", en: "Negative temperature coefficient thermistor", text: "负温度系数热敏电阻：温度越高阻值越小。", textEn: "A thermistor whose resistance falls as the temperature rises.", lesson: "sensors/temperature" },
  { term: "惠斯通电桥", en: "Wheatstone bridge", text: "四只电阻组成的电桥，把微小的阻值变化转成差分电压。", textEn: "Four resistors in a bridge that turn a tiny change in resistance into a differential voltage.", lesson: "sensors/force-environment" },
  { term: "IMU", en: "Inertial measurement unit", text: "惯性测量单元：加速度计加陀螺仪，有的还带磁力计。", textEn: "An accelerometer plus a gyroscope, some with a magnetometer too.", lesson: "sensors/motion" },
  { term: "霍尔效应", en: "Hall effect", text: "磁场让流过导体的电流偏转，在侧面产生电压。用来测磁场、位置和电流。", textEn: "A magnetic field pushes the current in a conductor to one side and makes a voltage across it. Used to sense magnetic fields, position and current.", lesson: "sensors/motion" },
  { term: "波长", en: "Wavelength, λ", text: "电磁波一个周期在空间里走过的距离，λ = c / f。", textEn: "How far an electromagnetic wave travels in one period, λ = c / f.", lesson: "rf/em-waves" },
  { term: "调制", en: "Modulation", text: "让载波的幅度、频率或相位随信息变化，把信息搬到适合传输的频率上。", textEn: "Varying a carrier's amplitude, frequency or phase with the information, which moves it to a frequency that travels well.", lesson: "rf/modulation" },
  { term: "dBm", en: "Decibel-milliwatts", text: "以 1 mW 为基准的功率对数单位。0 dBm = 1 mW，20 dBm = 100 mW。", textEn: "Power on a log scale relative to 1 mW. 0 dBm = 1 mW, 20 dBm = 100 mW.", lesson: "rf/link-budget" },
  { term: "dBi", en: "Decibels relative to isotropic", text: "天线增益单位，相对于向各方向均匀辐射的理想点源。", textEn: "A unit of antenna gain, relative to an ideal point source that radiates equally in all directions.", lesson: "rf/antennas" },
  { term: "特征阻抗", en: "Characteristic impedance", text: "传输线本身的阻抗，由几何尺寸和介质决定，射频里通常是 50 Ω。", textEn: "The impedance of a transmission line itself, set by its geometry and dielectric. In RF it is usually 50 Ω.", lesson: "rf/transmission-lines" },
  { term: "驻波比", en: "VSWR", text: "衡量负载与传输线匹配程度的指标。1 是完美匹配，越大反射越多。", textEn: "Voltage standing wave ratio: how well a load matches its transmission line. 1 is a perfect match; the higher it is, the more is reflected.", lesson: "rf/transmission-lines" },
  { term: "阻抗匹配", en: "Impedance matching", text: "让源、传输线和负载的阻抗相等，功率才能全部送到负载而不被反射。", textEn: "Making the source, line and load impedances equal, so all the power reaches the load instead of reflecting.", lesson: "rf/transmission-lines" },
  { term: "接收灵敏度", en: "Receiver sensitivity", text: "接收机还能正确解调的最小信号功率，例如 −95 dBm。", textEn: "The weakest signal a receiver can still demodulate correctly, for example −95 dBm.", lesson: "rf/link-budget" },
  { term: "位号", en: "Reference designator", text: "原理图上每个元件的编号：R1、C3、U2、Q1。", textEn: "The label of each part on a schematic: R1, C3, U2, Q1.", lesson: "schematics/symbols" },
  { term: "网络标号", en: "Net label", text: "给导线起的名字。同名的导线即使没画连线，也是连在一起的。", textEn: "A name given to a wire. Wires with the same name are connected, even with no line drawn between them.", lesson: "schematics/reading-schematics" },
  { term: "数据手册", en: "Datasheet", text: "厂商给出的器件说明书：引脚、极限参数、电气特性和典型应用电路。", textEn: "The maker's description of a part: pins, absolute maximum ratings, electrical characteristics and typical application circuits.", lesson: "schematics/datasheets" },
  { term: "ESD", en: "Electrostatic discharge", text: "静电放电。人体带的静电足以击穿芯片引脚，对外接口要加保护器件。", textEn: "The static charge a person carries is enough to destroy a chip's pin, so connectors to the outside world need protection parts.", lesson: "schematics/common-blocks" },
  { term: "TVS", en: "Transient voltage suppressor", text: "瞬态电压抑制二极管：电压一超标就迅速导通，把浪涌和静电钳住。", textEn: "A diode that turns on quickly as soon as the voltage goes too high, clamping surges and static.", lesson: "components/switches-relays" },
  { term: "BOM", en: "Bill of materials", text: "物料清单：板子上每种元件的型号、数量和位号。", textEn: "The list of every kind of part on a board, with its part number, quantity and reference designators.", lesson: "design/design-flow" },
  { term: "封装", en: "Package, footprint", text: "元件的外形和引脚排列，比如 0603、SOT-23、QFN-32。PCB 上对应的焊盘图形也叫封装。", textEn: "A part's body and pin layout, such as 0603, SOT-23 or QFN-32. The matching pad pattern on the PCB is its footprint.", lesson: "design/pcb-basics" },
  { term: "过孔", en: "Via", text: "PCB 上连接不同层走线的金属化小孔。", textEn: "A small plated hole that connects traces on different layers of a PCB.", lesson: "design/pcb-basics" },
  { term: "回流路径", en: "Return path", text: "电流从负载流回电源的路。高频电流会紧贴着信号线下方的地平面走。", textEn: "The way current flows from the load back to the source. High-frequency current hugs the ground plane right under the signal trace.", lesson: "design/layout-emc" },
  { term: "EMC", en: "Electromagnetic compatibility", text: "电磁兼容：设备既不干扰别人，也不怕被别人干扰。", textEn: "A device neither interferes with other equipment nor is upset by interference from it.", lesson: "design/layout-emc" },
  { term: "示波器", en: "Oscilloscope", text: "把电压随时间的变化画成波形的仪器。", textEn: "An instrument that draws how a voltage changes over time as a waveform.", lesson: "design/measurement" },
]

/**
 * An entry's words in a language. In English the English name leads and the Chinese term (or the
 * abbreviation) sits beside it; in Chinese it is the other way round.
 */
export function glossaryText(entry: GlossaryEntry, locale: Locale): { term: string; alt?: string; text: string } {
  if (locale === "en") return { term: entry.en ?? entry.term, alt: entry.en ? entry.term : undefined, text: entry.textEn }
  return { term: entry.term, alt: entry.en, text: entry.text }
}
