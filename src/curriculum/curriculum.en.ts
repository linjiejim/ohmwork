import type { Level } from "./curriculum.ts"

/*
 * The course catalogue in English: what curriculum.ts says, keyed by id. Structure (order, levels,
 * minutes, slugs) stays in curriculum.ts; only words live here. A missing entry falls back to Chinese,
 * and src/tests/i18n.test.ts lists what is still missing.
 */
export interface Words {
  title: string
  summary: string
}

export const LEVELS_EN: Record<Level, string> = { 入门: "Beginner", 基础: "Core", 进阶: "Advanced" }

export const STAGES_EN: Record<string, Words> = {
  foundations: { title: "Stage 1 · Circuit basics", summary: "Start here with no background: what electricity is, how to work out a circuit, and the parts you meet everywhere." },
  analog: { title: "Stage 2 · Semiconductors and analog", summary: "Circuits that control: switching, amplifying, regulating." },
  systems: { title: "Stage 3 · Digital, microcontrollers and sensors", summary: "From 0 and 1 to a system that senses the world." },
  practice: { title: "Stage 4 · Wireless and real design", summary: "A first look at RF, then turning what you know into a schematic and a board." },
  teardowns: { title: "Teardowns · open-source boards", summary: "Put what you've learned to work on real boards: take boards with published schematics apart block by block, and see why every part is there." },
}

export const CHAPTERS_EN: Record<string, Words> = {
  basics: { title: "Electricity basics", summary: "Voltage, current, resistance, and the few laws that tie them together." },
  components: { title: "Basic components", summary: "Resistors, capacitors, inductors and switches: what they do and how to choose them." },
  "ac-signals": { title: "AC and signals", summary: "Once voltage changes over time, circuits gain a new dimension: frequency." },
  semiconductors: { title: "Semiconductor devices", summary: "How diodes, BJTs and MOSFETs work, and how to use them as switches." },
  analog: { title: "Analog circuits", summary: "Amplifiers, comparators and oscillators built from op-amps and transistors." },
  power: { title: "Power supplies", summary: "Every circuit starts with power: rectifying, regulating, batteries." },
  digital: { title: "Digital circuits", summary: "Logic gates, flip-flops, and the bridge between the analog and digital worlds." },
  mcu: { title: "Microcontrollers and buses", summary: "How to use a microcontroller's pins, and how chips talk to each other." },
  sensors: { title: "Sensors", summary: "Turning temperature, light, motion and force into signals a microcontroller can read." },
  rf: { title: "RF and wireless", summary: "When signals leave the wire: waves, modulation, antennas and matching." },
  schematics: { title: "Reading schematics", summary: "Break an unfamiliar schematic into blocks you recognize." },
  design: { title: "Circuit and PCB design", summary: "From an idea to a working board, and how to debug it." },
  boards: { title: "Open-source board teardowns", summary: "From the power input to the main chip: each board in a few blocks. Predict, read the schematic step by step, then try it." },
}

export const LESSONS_EN: Record<string, Words & { keywords?: string[] }> = {
  "basics/voltage-current-resistance": { title: "Voltage, current and resistance", summary: "The three basic quantities of a circuit, pictured as water in pipes." },
  "basics/ohms-law": { title: "Ohm's law", summary: "Know any two of the three and you can work out the third." },
  "basics/power-energy": { title: "Power and energy", summary: "Work out how hot a part gets and how long a battery lasts." },
  "basics/series-parallel": { title: "Series and parallel", summary: "The two basic ways to connect parts, and their equivalent resistance." },
  "basics/voltage-divider": { title: "Voltage dividers and Kirchhoff's laws", summary: "Get the voltage you want from two resistors, and learn to write circuit equations." },
  "components/resistors": { title: "Resistors", summary: "Read color bands, recognize packages, choose value and power rating." },
  "components/capacitors": { title: "Capacitors", summary: "Charging, discharging and the time constant, and why decoupling capacitors are everywhere." },
  "components/inductors": { title: "Inductors", summary: "Current can't change instantly: stored energy, flyback and back-EMF." },
  "components/switches-relays": { title: "Switches, relays and protection", summary: "Buttons, relays, fuses and TVS diodes, and what each one guards against." },
  "ac-signals/waveforms": { title: "Waveforms and their parameters", summary: "Amplitude, frequency, phase, RMS and duty cycle." },
  "ac-signals/impedance": { title: "Reactance and impedance", summary: "Capacitors and inductors resist different frequencies differently." },
  "ac-signals/rc-filters": { title: "RC filters", summary: "Keep the frequencies you want with one resistor and one capacitor." },
  "ac-signals/resonance": { title: "LC resonance", summary: "An inductor and a capacitor trade energy back and forth, and ring at one frequency." },
  "ac-signals/spectrum": { title: "Spectrum and decibels", summary: "Every waveform is a sum of sine waves; decibels describe how big." },
  "semiconductors/diodes": { title: "Diodes", summary: "A one-way valve for current: the I–V curve, forward drop and common uses." },
  "semiconductors/leds-zeners": { title: "LEDs and Zener diodes", summary: "Size an LED's resistor, and get a reference voltage from a Zener." },
  "semiconductors/bjt": { title: "Bipolar transistors (BJT)", summary: "A small current controls a large one: cut-off, active and saturation." },
  "semiconductors/mosfet": { title: "MOSFETs", summary: "A voltage-controlled switch: threshold, on-resistance and gate drive." },
  "analog/opamp-basics": { title: "Op-amp basics", summary: "Two golden rules explain most op-amp circuits." },
  "analog/opamp-circuits": { title: "Common op-amp circuits", summary: "Inverting, non-inverting, follower, summing: two resistors set the gain." },
  "analog/transistor-amplifier": { title: "Transistor amplifiers", summary: "Bias a transistor at the right operating point so it amplifies without distortion." },
  "analog/oscillators-555": { title: "Oscillators and the 555 timer", summary: "How circuits keep their own beat: RC oscillators, the 555 and crystals." },
  "power/rectifiers": { title: "Rectifiers and filtering", summary: "From AC to DC: half-wave, full-wave, bridges and the smoothing capacitor." },
  "power/linear-regulators": { title: "Linear regulators", summary: "How an LDO regulates, why it gets hot, and when not to use one." },
  "power/switching-regulators": { title: "Switching regulators: buck and boost", summary: "Step voltage down or up efficiently with an inductor and a fast switch." },
  "power/batteries": { title: "Batteries and charging", summary: "Capacity, discharge curves, and how a lithium cell is charged." },
  "digital/logic-gates": { title: "Logic levels and gates", summary: "How high and low voltages mean 1 and 0, and what the seven gates do." },
  "digital/combinational": { title: "Binary and combinational logic", summary: "Adding, decoding and selecting with gates." },
  "digital/sequential": { title: "Flip-flops and sequential logic", summary: "Circuits with memory: flip-flops, counters and shift registers." },
  "digital/adc-dac": { title: "ADCs and DACs", summary: "Sampling, quantization, resolution, and what aliasing is." },
  "digital/pwm": { title: "PWM", summary: "Only on and off, yet every brightness and speed in between." },
  "mcu/gpio": { title: "Microcontrollers and GPIO", summary: "Push-pull, open-drain, pull-ups and pull-downs; wiring buttons and LEDs." },
  "mcu/uart": { title: "UART serial", summary: "Two wires and an agreed baud rate: what a frame looks like." },
  "mcu/i2c": { title: "The I²C bus", summary: "Many chips on two wires: addresses, acknowledgements and pull-ups." },
  "mcu/spi": { title: "The SPI bus", summary: "Fast synchronous transfers on four wires: clock polarity and phase." },
  "mcu/buses-overview": { title: "CAN, RS-485 and USB at a glance", summary: "Buses that reach further and shrug off noise, and how to pick an interface." },
  "sensors/sensor-basics": { title: "Sensors and signal conditioning", summary: "Sensitivity, range, accuracy and resolution, and getting a signal into an ADC." },
  "sensors/temperature": { title: "Temperature sensors", summary: "Thermistors, digital temperature chips and thermocouples, and where each fits." },
  "sensors/light-distance": { title: "Light and distance sensors", summary: "Photoresistors, photodiodes, infrared and ultrasonic ranging." },
  "sensors/motion": { title: "Motion and position sensors", summary: "Accelerometers, gyroscopes, Hall sensors and encoders." },
  "sensors/force-environment": { title: "Force, pressure and environment sensors", summary: "Weighing with strain gauges and bridges; measuring humidity, pressure and gas." },
  "rf/em-waves": { title: "Electromagnetic waves and the radio spectrum", summary: "Frequency, wavelength, and who uses which band." },
  "rf/modulation": { title: "Modulation: putting information on a carrier", summary: "AM, FM, PM, digital modulation and constellation diagrams." },
  "rf/antennas": { title: "Antennas", summary: "How an antenna turns current into waves: length, pattern and gain." },
  "rf/transmission-lines": { title: "Transmission lines and matching", summary: "Why 50 Ω, and how a mismatch reflects the signal back." },
  "rf/link-budget": { title: "Link budgets and common radios", summary: "Work out how far a signal reaches; where Wi-Fi, Bluetooth, LoRa and NFC fit." },
  "schematics/symbols": { title: "Schematic symbols", summary: "The common symbols, in both the IEC and the US style." },
  "schematics/reading-schematics": { title: "How to read a schematic", summary: "Net labels, power symbols, buses: follow the signal." },
  "schematics/common-blocks": { title: "Common building blocks", summary: "Decoupling, reset, crystals, level shifting, reverse protection: recognize them on sight." },
  "schematics/datasheets": { title: "Reading datasheets", summary: "Absolute maximums, typical values and graphs: where to start." },
  "design/design-flow": { title: "From requirements to a circuit", summary: "Requirements, block diagram, parts, schematic, PCB, prototype, debug: the whole path." },
  "design/pcb-basics": { title: "PCB basics", summary: "Layers, traces, vias and footprints; how wide a trace should be." },
  "design/layout-emc": { title: "Layout, grounding and EMC", summary: "Current always comes back: return paths, decoupling loops and interference." },
  "boards/arduino-uno": { title: "Taking apart an Arduino Uno", summary: "How it picks its power source, how sketches get uploaded, and why opening the serial monitor resets it." },
  "boards/raspberry-pi-pico": { title: "Taking apart a Raspberry Pi Pico", summary: "How one buck-boost chip makes 3.3 V from anything between 1.8 and 5.5 V, where the program lives, and why holding BOOTSEL turns the board into a USB drive." },
  "boards/esp32-devkitc": { title: "Taking apart an ESP32-DevKitC", summary: "What the module hides, how two transistors put the chip into download mode by themselves, and which pins you can't tie up at boot." },
  "design/measurement": { title: "Instruments and debugging", summary: "Using a multimeter, an oscilloscope and a logic analyzer, and what to check first when a board won't work." },
}
