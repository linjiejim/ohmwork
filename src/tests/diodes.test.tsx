import { afterEach, describe, expect, it } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { TooltipProvider } from "jim-learn/kit/ui"
import { DiodeCurveLab } from "@/widgets/semiconductors/DiodeCurveLab"
import { DiodeClampLab } from "@/widgets/semiconductors/DiodeClampLab"

afterEach(cleanup)

function slide(name: string, value: number) {
  fireEvent.change(screen.getByRole("slider", { name }), { target: { value } })
}

function reading(label: string) {
  return screen.getByText(label, { selector: "dt" }).nextElementSibling?.textContent
}

describe("diode I–V bench", () => {
  it("moves the operating point down the curve as series resistance increases at 5 V", () => {
    render(<TooltipProvider><DiodeCurveLab /></TooltipProvider>)
    expect(reading("电流")).toBe("13 mA")
    expect(reading("二极管两端电压")).toBe("0.70 V")
    const resistor = screen.getByRole("slider", { name: "串联电阻 R" }) as HTMLInputElement
    slide("串联电阻 R", Number(resistor.max))
    expect(reading("电流")).toBe("446 μA")
    expect(reading("二极管两端电压")).toBe("0.54 V")
  })

  it("distinguishes weak forward bias, zero bias and model-specific reverse leakage", () => {
    render(<TooltipProvider><DiodeCurveLab /></TooltipProvider>)
    slide("电源电压", 0.1)
    expect(reading("状态")).toBe("正偏小电流")
    slide("电源电压", 0)
    expect(reading("电流")).toBe("0 A")
    expect(reading("状态")).toBe("零偏")
    slide("电源电压", -5)
    expect(reading("电流")).toBe("−2.5 nA")
    fireEvent.click(screen.getByRole("radio", { name: "肖特基" }))
    expect(reading("电流")).toBe("−500 nA")
    expect(screen.getByText(/硅管的 200 倍/)).toBeTruthy()
  })
})

describe("3.3 V input clamp", () => {
  it.each([
    [-0.7, "−0.7 V"], [0, "0.0 V"], [1.5, "1.5 V"], [3.3, "3.3 V"], [4, "4.0 V"],
  ] as const)("passes %s V unchanged, including the exact silicon thresholds", (input, output) => {
    render(<TooltipProvider><DiodeClampLab /></TooltipProvider>)
    slide("输入电压", input)
    expect(reading("输出")).toBe(output)
    expect(reading("电阻里的电流")).toBe("0 A")
    expect(screen.getByRole("img", { name: /两管截止/ })).toBeTruthy()
  })

  it.each([
    [4.1, "4.0 V", "100 μA", /上管导通.*输入 → R → 上管 → VCC/],
    [-0.8, "−0.7 V", "−100 μA", /下管导通.*GND → 下管 → R → 输入/],
  ] as const)("routes current through only the correct branch at %s V", (input, output, current, path) => {
    render(<TooltipProvider><DiodeClampLab /></TooltipProvider>)
    slide("输入电压", input)
    expect(reading("输出")).toBe(output)
    expect(reading("电阻里的电流")).toBe(current)
    const diagram = screen.getByRole("img", { name: path })
    expect(diagram.textContent).toContain(input > 0 ? "上管 导通" : "上管 截止")
    expect(diagram.textContent).toContain(input > 0 ? "下管 截止" : "下管 导通")
    slide("限流电阻 R", 2000)
    expect(reading("输出")).toBe(output)
    expect(reading("电阻里的电流")).toBe(input > 0 ? "50 μA" : "−50 μA")
  })

  it("recalculates both limits at the same input when the diode changes", () => {
    render(<TooltipProvider><DiodeClampLab /></TooltipProvider>)
    slide("输入电压", 3.7)
    expect(reading("电阻里的电流")).toBe("0 A")
    fireEvent.click(screen.getByRole("radio", { name: /肖特基/ }))
    expect(reading("输出")).toBe("3.6 V")
    expect(reading("电阻里的电流")).toBe("100 μA")
    for (const v of [3.6, -0.3]) {
      slide("输入电压", v)
      expect(reading("电阻里的电流")).toBe("0 A")
      expect(screen.getByRole("img", { name: /两管截止/ })).toBeTruthy()
    }
    slide("输入电压", -0.4)
    expect(reading("输出")).toBe("−0.3 V")
    expect(reading("电阻里的电流")).toBe("−100 μA")
    fireEvent.click(screen.getByRole("radio", { name: /硅/ }))
    expect(reading("输出")).toBe("−0.4 V")
    expect(reading("电阻里的电流")).toBe("0 A")
  })
})
