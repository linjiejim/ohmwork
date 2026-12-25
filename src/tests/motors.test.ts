/** The motor chapter's models against the datasheets they claim to follow. */
import { describe, expect, it } from "vitest"
import { NO_LOAD_RPM, R, STALL_A, STALL_NM, rpm, stallHeating, startUp, steady } from "@/widgets/motors/dc"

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
