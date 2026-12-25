/** The motor chapter's models against the datasheets they claim to follow. */
import { describe, expect, it } from "vitest"
import { COAST_STOP, PRESETS, change, drive, edge } from "@/widgets/motors/bridge"
import { NO_LOAD_RPM, R, STALL_A, STALL_NM, rpm, stallHeating, startUp, steady } from "@/widgets/motors/dc"
import { DATASHEET, fieldAngle, increment, pullOut, settle } from "@/widgets/motors/stepper"

describe("the DC motor (RS-385PH-2465 at 12 V)", () => {
  it("lands on the catalogue's best-efficiency row, which the model was not given", () => {
    const p = steady(12, 9.64e-3)
    expect(rpm(p.w)).toBeCloseTo(6840, -1)
    expect(p.i).toBeCloseTo(0.86, 1)
    expect(p.out).toBeCloseTo(6.91, 1)
    // and that row really is the best: the efficiency falls off on both sides
    expect(steady(12, 7e-3).efficiency).toBeLessThan(p.efficiency)
    expect(steady(12, 13e-3).efficiency).toBeLessThan(p.efficiency)
  })

  it("has the catalogue's end points", () => {
    expect(rpm(steady(12, 0).w)).toBeCloseTo(NO_LOAD_RPM, 0)
    expect(steady(12, STALL_NM * 1.01)).toMatchObject({ stalled: true, w: 0, e: 0, i: STALL_A })
  })

  it("starts with the stall current, and a soft start lowers the peak", () => {
    expect(startUp(12, 1e-5, 0, 1).peak).toBeCloseTo(STALL_A, 2)
    expect(startUp(12, 1e-5, 0.5, 1).peak).toBeLessThan(STALL_A / 2)
    expect(startUp(12, 1e-5, 0, 2).speed.at(-1)![1]).toBeCloseTo(NO_LOAD_RPM, -1)
  })

  it("heats 10 g of copper past 130 °C within ten seconds of a 12 V stall", () => {
    const { temp, current } = stallHeating(12, 30)
    expect(temp.find(([, c]) => c >= 130)![0]).toBeLessThan(10)
    expect(current[0][1]).toBeCloseTo(12 / R, 3)
    expect(current.at(-1)![1]).toBeLessThan(current[0][1])
  })
})

describe("the H-bridge", () => {
  const all = [false, true]
  const combos = all.flatMap((q1) => all.flatMap((q2) => all.flatMap((q3) => all.map((q4) => ({ q1, q2, q3, q4 })))))

  it("calls every combination with both switches of a leg on a short, and no other", () => {
    for (const g of combos) expect(drive(g) === "short").toBe((g.q1 && g.q2) || (g.q3 && g.q4))
    for (const [name, g] of Object.entries(PRESETS)) expect(drive(g)).toBe(name)
  })

  it("brakes with the back-EMF's own current, and reversing at speed doubles the stall current", () => {
    const brake = change("brake")
    expect(brake.peak).toBeCloseTo(-steady(12, 0).e / R, 1)
    expect(brake.stop).toBeGreaterThan(0.4)
    expect(brake.stop).toBeLessThan(0.5)
    expect(brake.speed.at(-1)![1]).toBe(0)
    expect(Math.abs(change("reverse").peak) / STALL_A).toBeCloseTo(1.97, 1)
    expect(change("coast").stop).toBeNull()
    expect(COAST_STOP).toBeCloseTo(4.5, 1)
  })

  it("loses power to shoot-through with no dead time and to the body diode with too much", () => {
    expect(edge(0, 150e-9, 20e3).shoot).toBeGreaterThan(2)
    expect(edge(0, 150e-9, 20e3).diode).toBe(0)
    expect(edge(150e-9, 150e-9, 20e3).shoot).toBe(0)
    expect(edge(600e-9, 150e-9, 20e3).diode).toBeGreaterThan(edge(200e-9, 150e-9, 20e3).diode)
  })
})

describe("the stepper (SY42STH38-1684A)", () => {
  it("stays within a third of the datasheet's pull-out curve at 24 V, 600 r/min being the worst (the lesson says so)", () => {
    for (const [n, measured] of DATASHEET) expect(Math.abs(pullOut(24, n).torque - measured) / measured, `${n} r/min`).toBeLessThan(0.33)
    expect(pullOut(12, 750).torque).toBeLessThan(5)
    expect(pullOut(36, 1500).torque).toBeGreaterThan(pullOut(24, 1500).torque)
  })

  it("gives one microstep sin(90°/N) of the holding torque (MICROMO's table)", () => {
    for (const [n, share] of [[1, 1], [2, 0.7071], [4, 0.3827], [8, 0.1951], [16, 0.098], [32, 0.0491]]) expect(increment(n)).toBeCloseTo(share, 3)
  })

  it("needs three sixteenth-steps to beat 20% friction from rest, and more to turn back", () => {
    const moves = (from: number, dir: number, rotor: number) => {
      for (let k = 1; k < 20; k++) {
        const next = settle(rotor, fieldAngle(from + dir * k), 0.2)
        if (next !== rotor) return { k, rotor: next }
      }
      throw new Error("never moved")
    }
    const out = moves(0, 1, 45)
    expect(out.k).toBe(3)
    expect(moves(3, -1, out.rotor).k).toBe(5)
    // friction above the holding torque: it never moves
    expect(settle(45, fieldAngle(16), 1.05)).toBe(45)
    // no friction: it stands exactly on the field
    expect(settle(45, fieldAngle(16), 0)).toBeCloseTo(135, 6)
  })
})
