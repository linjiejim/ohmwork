/** The sums behind 「审一份 AI 给的电路」: each figure its text quotes. */
import { describe, expect, it } from "vitest"
import { HOLDS, PROPOSED, blueLed, daily, divider, lasts, pullUpMax, pumpAt, pumpStart, rail, redLed, riseTime, sag, trace } from "@/widgets/design/review"

describe("the reviewed circuit", () => {
  it("runs out of dropout on an AMS1117 even with a full cell, not with a modern LDO", () => {
    expect(rail(4.2, "ams1117")).toBeCloseTo(3.1, 6)
    expect(rail(3.7, "ams1117")).toBeCloseTo(2.6, 6)
    expect(rail(3.7, "modern")).toBe(3.3)
  })

  it("lasts the promised four months only without the regulator's own current", () => {
    const naive = lasts({ ...PROPOSED, reg: "modern" }).days
    expect(naive).toBeGreaterThan(110)
    expect(naive).toBeLessThan(130)
    expect(lasts(PROPOSED).days).toBeLessThan(21)
    expect(daily(PROPOSED).regulator).toBeCloseTo(120, 6)
  })

  it("starts the pump at 1.25 A, and leaves the standard MOSFET to luck", () => {
    expect(pumpStart).toBe(1.25)
    expect(pumpAt(2)).toBeGreaterThan(1.2)
    expect(pumpAt(4)).toBe(0)
  })

  it("lights the blue LED at a fraction of the claimed 10 mA, and the red one properly", () => {
    expect(blueLed).toBeLessThan(2e-3)
    expect(redLed).toBeGreaterThan(3e-3)
  })

  it("is far too slow with 100 kΩ pull-ups at 400 kHz, and within reach below 3.6 kΩ", () => {
    expect(riseTime(100e3) / 300e-9).toBeGreaterThan(25)
    expect(pullUpMax).toBeCloseTo(3541, -1)
  })

  it("divides, decouples and routes as the text says", () => {
    expect(divider.out).toBeLessThan(divider.adcMax)
    expect(sag(10e-6)).toBeCloseTo(0.024, 4)
    expect(sag(100e-9)).toBeCloseTo(2.4, 4)
    expect(trace.need).toBeCloseTo(0.4, 1)
    expect(trace.rise).toBeGreaterThan(25)
  })

  it("has three claims that stand", () => {
    expect(HOLDS.filter(Boolean)).toHaveLength(3)
  })
})
