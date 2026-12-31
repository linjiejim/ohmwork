import type * as React from "react"
import { MDXProvider } from "@mdx-js/react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { mdxComponents } from "jim-learn/kit"
import { TooltipProvider } from "jim-learn/kit/ui"
import ContactorEn from "@/content/components/contactor.en.mdx"
import ContactorZh from "@/content/components/contactor.mdx"
import { LocaleContext } from "@/i18n/react"
import { Contact } from "@/lab"
import { ContactorLab } from "@/widgets/components/ContactorLab"

describe("contactor lesson", () => {
  afterEach(cleanup)

  it.each([
    { locale: "zh", Content: ContactorZh, heading: "同一个 KM，为什么画了好几次", labels: ["KM 线圈", "KM 主触点", "KM 辅助触点"] },
    { locale: "en", Content: ContactorEn, heading: "Why does KM appear in several places?", labels: ["KM coil", "KM main", "KM auxiliary"] },
  ] as const)("shows all three KM symbols before their reference table ($locale)", ({ locale, Content, heading, labels }) => {
    render(
      <LocaleContext.Provider value={locale}>
        <TooltipProvider>
          <MemoryRouter>
            <MDXProvider components={mdxComponents}>
              <Content />
            </MDXProvider>
          </MemoryRouter>
        </TooltipProvider>
      </LocaleContext.Provider>,
    )
    const section = screen.getByRole("heading", { name: heading })
    const [table] = screen.getAllByRole("table")
    const diagram = screen.getAllByRole("img").find((image) =>
      (section.compareDocumentPosition(image) & Node.DOCUMENT_POSITION_FOLLOWING) &&
      (image.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING),
    )
    expect(diagram, "a schematic between the KM heading and table").toBeDefined()
    for (const label of labels) expect(diagram?.textContent).toContain(label)
  })
})

function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }))
}

function mode(name: string) {
  fireEvent.click(screen.getByRole("radio", { name }))
}

function power() {
  fireEvent.click(screen.getByRole("switch", { name: "控制电源" }))
}

function expectPath(path: string) {
  const values = screen.getAllByRole("definition").map((el) => el.textContent)
  expect(values).toEqual(path === "无" ? ["无", "失电", "断电"] : [path, "得电", "通电"])
}

function sealIn() {
  mode("自保持")
  expectPath("无")
  click("按下启动")
  expectPath("启动和辅助")
  click("松开启动")
  expectPath("辅助")
}

describe("contactor control circuit", () => {
  beforeEach(() => {
    render(<TooltipProvider><ContactorLab /></TooltipProvider>)
  })
  afterEach(cleanup)

  it("starts idle with power on and both buttons released, and only jogs while Start is down", () => {
    expect(screen.getByRole("radio", { name: "点动" }).getAttribute("aria-checked")).toBe("true")
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true")
    expect(screen.getByRole("button", { name: "按下停止" })).toBeTruthy()
    expectPath("无")
    click("按下启动")
    expectPath("启动")
    click("松开启动")
    expectPath("无")
  })

  it("drops the seal when Stop opens, even after Stop closes again", () => {
    sealIn()
    click("按下停止")
    expectPath("无")
    click("松开停止")
    expectPath("无")
  })

  it("gives Stop priority while both are down, but releasing Stop first powers the coil", () => {
    mode("自保持")
    click("按下启动")
    click("按下停止")
    expectPath("无")
    click("松开启动")
    click("按下启动")
    expectPath("无")
    click("松开停止")
    expectPath("启动和辅助")
  })

  it("loses the seal on a control outage and restarts on restoration only if Start is held and Stop closed", () => {
    sealIn()
    power()
    expectPath("无")
    power()
    expectPath("无")
    click("按下启动")
    power()
    expectPath("无")
    power()
    expectPath("启动和辅助")
    power()
    click("按下停止")
    power()
    expectPath("无")
  })

  it("does not resurrect the seal after removing the auxiliary branch or resetting", () => {
    sealIn()
    mode("点动")
    expectPath("无")
    sealIn()
    click("恢复初始值")
    expectPath("无")
    mode("自保持")
    power()
    click("按下启动")
    click("按下停止")
    click("恢复初始值")
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true")
    expect(screen.getByRole("radio", { name: "点动" }).getAttribute("aria-checked")).toBe("true")
    expect(screen.getByRole("button", { name: "按下启动" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "按下停止" })).toBeTruthy()
    expectPath("无")
  })
})

describe("control-drawing contacts", () => {
  afterEach(cleanup)

  function drawn(props: React.ComponentProps<typeof Contact>) {
    const { container } = render(<svg><Contact {...props} /></svg>)
    const paths = [...container.querySelectorAll("path")].map((p) => p.getAttribute("d")).join(" ")
    expect(paths).not.toMatch(/NaN|undefined/)
    cleanup()
    return paths
  }

  it("draws NO and NC differently, both at rest and actuated", () => {
    const states = (["no", "nc"] as const).flatMap((type) => [false, true].map((actuated) => drawn({ x: 0, y: 0, type, actuated })))
    expect(new Set(states).size).toBe(4)
  })

  it("marks what moves the contact", () => {
    const marks = ([undefined, "button", "limit", "knife", "main"] as const).map((by) => drawn({ x: 0, y: 0, by }))
    expect(new Set(marks).size).toBe(5)
  })
})
