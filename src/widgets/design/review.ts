import { K_RISE } from "@/widgets/mcu/shared"
import { DROPOUT, type Regulator } from "@/widgets/power/ldo"
import { LEDS, ledLoop } from "@/widgets/semiconductors/led"
import { FETS, operate } from "@/widgets/semiconductors/mosfet"
import { riseC, widthMm } from "./trace-width"

/*
 * 「审一份 AI 给的电路」: a plant waterer an assistant might draw, and the sums that check it, done with the
 * models of the lessons each claim comes from. The words are in ReviewLab.tsx.
 *
 * ESP32 figures: https://documentation.espressif.com/esp32_datasheet_en.pdf (deep sleep 10 µA, 240 mA while
 * transmitting 802.11b, ADC attenuation 3 good for 150–2450 mV).
 */

export const CELL = { full: 4.2, mid: 3.7, empty: 3.0, mah: 2600 }
export const V33 = 3.3

/** The 3.3 V rail behind a regulator while the cell is at `v`. */
export const rail = (v: number, reg: Regulator) => Math.min(V33, v - DROPOUT[reg])

// ── how long a charge lasts ─────────────────────────────────────────────────

/** Average over a wake-up with Wi-Fi, and asleep. */
export const AWAKE_A = 0.12
const SLEEP_A = 10e-6
/** What the regulator takes for itself, day and night: AMS1117 about 5 mA, a micropower LDO a few µA. */
export const QUIESCENT_A: Record<Regulator, number> = { ams1117: 5e-3, modern: 5e-6 }
export const PUMP = { v: 5, ohms: 4, run: 0.25 }
/** The boost converter turns 5 V × 0.25 A into this much at the cell. */
const BOOST_EFFICIENCY = 0.85
export const PUMP_CELL_A = (PUMP.v * PUMP.run) / BOOST_EFFICIENCY / CELL.mid
const DIVIDER_A = CELL.mid / 200e3

export interface Plan {
  reg: Regulator
  /** Minutes between wake-ups, and seconds awake each time. */
  every: number
  awake: number
  /** Seconds of watering a day. */
  water: number
}
export type Part = "mcu" | "sleep" | "regulator" | "pump" | "divider"

/** mAh a day, part by part. */
export function daily({ reg, every, awake, water }: Plan): Record<Part, number> {
  const share = Math.min(1, awake / (every * 60))
  const day = 24 * 1000
  return {
    mcu: AWAKE_A * share * day,
    sleep: SLEEP_A * (1 - share) * day,
    regulator: QUIESCENT_A[reg] * day,
    pump: PUMP_CELL_A * (water / 3600) * 1000,
    divider: DIVIDER_A * day,
  }
}
export function lasts(plan: Plan) {
  const perDay = Object.values(daily(plan)).reduce((a, b) => a + b, 0)
  return { perDay, days: CELL.mah / perDay }
}
export const PROPOSED: Plan = { reg: "ams1117", every: 10, awake: 3, water: 60 }

// ── the other checks ────────────────────────────────────────────────────────

export const divider = { top: 100e3, bottom: 100e3, adcMax: 2.45, out: CELL.full / 2, amps: CELL.full / 200e3 }
export const pumpStart = PUMP.v / PUMP.ohms
/** The pump's current with the gate at 3.3 V, for a standard MOSFET whose threshold happens to be `vth`. */
export const pumpAt = (vth: number) => operate(V33, { ...FETS.standard, vth }, PUMP.ohms, PUMP.v).id
export const blueLed = ledLoop(V33, 330, LEDS.blue).i
export const redLed = ledLoop(V33, 330, LEDS.red).i

export const BUS_F = 100e-12
export const FAST_LIMIT = 300e-9
export const riseTime = (ohms: number) => K_RISE * ohms * BUS_F
export const pullUpMax = FAST_LIMIT / (K_RISE * BUS_F)

/** How far the rail sags while a burst of `amps` lasts `seconds` and only the capacitor feeds it. */
export const sag = (farads: number, amps = 0.24, seconds = 1e-6) => (amps * seconds) / farads

export const trace = { drawn: 0.2, need: widthMm(pumpStart, 10, 1, "outer"), rise: riseC(pumpStart, 0.2, 1, "outer") }

/** Which of the ten claims stand. */
export const HOLDS = [false, false, true, false, false, true, false, false, true, false] as const
