/**
 * Circuits from a description (src/circuit, docs/CIRCUIT.md): what the parser makes of good and bad ones, that the
 * drawing connects exactly what was described, that the current only goes where it can, and the two places a reader
 * meets them: a ```circuit block in the tutor's answer, and 电路台.
 *
 * circuit-samples.json holds circuits a small model (DeepSeek's flash model) wrote for readers' questions, as it
 * wrote them: the layout has to cope with those, not only with the tidy built-in ones.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router"
import { CourseProvider } from "jim-learn/kit"
import { TooltipProvider } from "jim-learn/kit/ui"
import { isDrawing } from "@/circuit/asking"
import { bench, circuitOf } from "@/circuit/bench"
import CircuitBlock from "@/circuit/CircuitBlock"
import { sawArriving } from "@/circuit/arriving"
import { DESCRIBE_CIRCUIT } from "@/circuit/describe"
import { diffCircuits } from "@/circuit/diff"
import { showValue } from "@/circuit/label"
import { layoutCircuit, type Drawing } from "@/circuit/layout"
import { LIBRARY_IDS, libraryCircuits } from "@/circuit/library"
import { MAX_PARTS, parseCircuit, type Circuit } from "@/circuit/parse"
import { traceFlow } from "@/circuit/trace"
import { course } from "@/course"
import { LESSONS } from "@/curriculum/curriculum"
import { BenchPage } from "@/site/BenchPage"
import samples from "./circuit-samples.json"

const codes = (source: string) => parseCircuit(source).problems.map((p) => p.code)
const sheetOf = (c: Circuit) => layoutCircuit(c)
const sum = (c: Circuit, key: keyof Drawing["stats"]) => sheetOf(c).blocks.reduce((n, b) => n + b.drawing.stats[key], 0)

const LED = "net 5V power\nR1 resistor 330Ω  1:5V 2:n1\nD1 led red  a:n1 k:GND"

describe("reading a description", () => {
  it("gets parts, values, nets and blocks", () => {
    const c = parseCircuit(`title 小夜灯\nnet 5V power\nblock 灯\n${LED.split("\n").slice(1).join("\n")}\nblock 芯片\nU1 chip ESP32 "主控"  VDD:3V3 GND:GND IO1:LED | IO2:NC`)
    expect(c.title).toBe("小夜灯")
    expect(c.problems.map((p) => p.code)).toEqual([])
    expect([...c.parts.keys()]).toEqual(["R1", "D1", "U1"])
    expect(c.parts.get("U1")).toMatchObject({ value: "ESP32", note: "主控" })
    expect(c.parts.get("U1")!.pins.map((p) => p.side)).toEqual(["left", "left", "left", "right"])
    expect(c.parts.get("U1")!.pins.at(-1)!.net).toBeNull()
    expect(c.nets.get("5V")!.kind).toBe("power")
    expect(c.nets.get("GND")!.pins).toHaveLength(2)
    expect(c.blocks.map((b) => b.title)).toEqual(["灯", "芯片"])
  })

  it("reads the usual spellings of pins and parts", () => {
    const c = parseCircuit("R1 res 1k  1:VCC 2:A\nD1 diode  anode:A cathode:B\nQ1 npn  base:B collector:VCC emitter:gnd\nK1 relay 5V  c1:VCC c2:B")
    expect(c.problems).toEqual([])
    expect(c.parts.get("D1")!.pins).toMatchObject([{ name: "a", net: "A" }, { name: "k", net: "B" }])
    expect(c.nets.has("GND")).toBe(true)
  })

  it("understands two slips a model often makes", () => {
    const c = parseCircuit("SW1 button  RST:GND\nR1 resistor 10k  1:5V 2:RST\nQ1 nmos  g:RST d:OUT e:GND\nR2 resistor 1k  1:5V 2:OUT")
    expect(c.problems).toEqual([])
    expect(c.nets.get("RST")!.pins.map((p) => `${p.part}.${p.pin}`)).toEqual(["SW1.1", "R1.2", "Q1.g"])
    expect(c.parts.get("Q1")!.pins.at(-1)).toMatchObject({ name: "s", net: "GND" })
  })

  it("says what is wrong, by line, and keeps the rest", () => {
    const c = parseCircuit(`${LED}\nQ1 nmos AO3400  g:n1 d:5V x:GND\nZ1 flux 1:5V 2:GND\nR1 resistor 1k  1:5V 2:GND\nR3 resistor 1k  1:GND 2:GND\n???`)
    expect(c.problems.map((p) => [p.code, p.line])).toEqual([["pin", 4], ["open", 4], ["kind", 5], ["twice", 6], ["short", 7], ["line", 8]])
    expect(c.parts.size).toBe(4)
  })

  it("notices an LED with nothing to limit it, and a node nothing else is on", () => {
    expect(codes("D1 led red  a:5V k:GND")).toEqual(["noled"])
    expect(codes("D1 led 12V灯带  a:12V k:GND")).toEqual([])
    expect(codes("R1 resistor 1k  1:5V 2:n1\nR2 resistor 1k  1:n2 2:GND")).toEqual(["alone", "alone"])
  })

  it("tells nets apart by case, but forgives a slip", () => {
    expect(parseCircuit("R1 resistor 1k  1:5V 2:btn\nR2 resistor 1k  1:btn 2:BTN\nC1 capacitor 1uF  1:BTN 2:GND").nets.size).toBe(4)
    expect(parseCircuit("R1 resistor 1k  1:5V 2:Out\nR2 resistor 1k  1:OUT 2:GND\nC1 capacitor 1uF  1:OUT 2:GND").nets.get("OUT")!.pins).toHaveLength(3)
  })

  it("stops at a hundred parts", () => {
    const many = Array.from({ length: MAX_PARTS + 5 }, (_, i) => `R${i + 1} resistor 1k  1:5V 2:GND`).join("\n")
    const c = parseCircuit(many)
    expect(c.parts.size).toBe(MAX_PARTS)
    expect(c.problems.map((p) => p.code)).toEqual(["many"])
  })

  it("survives anything", () => {
    for (const junk of ["", "```", "net", "step", "flow a > b", "title\nblock\nstep x [", "R1 resistor", "R1 resistor 1:1:1", "U1 chip", "\u0000|:|:|", "Q1 npn b:Q1 c:Q1 e:Q1", "a".repeat(5000)]) {
      const c = parseCircuit(junk)
      if (c.parts.size) expect(() => layoutCircuit(c), junk).not.toThrow()
    }
  })

  it("writes values the way the lessons do", () => {
    const value = (kind: "resistor" | "capacitor" | "chip", text: string) => showValue({ kind, value: text })
    expect([value("resistor", "10kΩ"), value("resistor", "4.7k"), value("capacitor", "100nF"), value("capacitor", "10uF"), value("chip", "AMS1117-3.3")]).toEqual(["10 kΩ", "4.7 kΩ", "100 nF", "10 µF", "AMS1117-3.3"])
  })
})

describe("where the current goes", () => {
  const relay = parseCircuit(libraryCircuits("zh").find((c) => c.id === "relay")!.source)
  const flow = (path: string) => parseCircuit(`${relay.source}\nstep x: y\nflow ${path}`).steps.at(-1)!.flows[0]

  it("finds each part's way in and out", () => {
    expect(flow("5V > K1 > Q1 > GND").hops).toEqual([{ part: "K1", from: "1", to: "2" }, { part: "Q1", from: "c", to: "e" }])
    expect(flow("IN > R1 > Q1 > GND").hops.at(-1)).toEqual({ part: "Q1", from: "b", to: "e" })
    expect(flow("K1 > D1 > K1")).toMatchObject({ loop: true, hops: [{ to: "2" }, { from: "a", to: "k" }, { from: "1" }] })
  })

  it("forgives pins written into it", () => {
    expect(flow("5V > K1 > Q1.c > Q1.e > GND").hops).toHaveLength(2)
  })

  it("refuses what can't happen: a diode backwards, parts that don't touch", () => {
    for (const path of ["5V > D1 > Q1 > GND", "R1 > K1", "GND > Q1 > K1 > 5V", "IN > XX"]) expect(flow(path), path).toBeUndefined()
  })

  it("is drawn along the wires, from end to end", () => {
    const sheet = sheetOf(relay)
    const lines = traceFlow(sheet, relay.steps[0].flows[1])
    expect(lines).toHaveLength(1)
    const rail = sheet.blocks[0].drawing.rails
    const ends = [lines[0][0], lines[0].at(-1)!]
    expect(rail.some((r) => r.net === "5V" && r.x === ends[0][0] && r.y === ends[0][1])).toBe(true)
    expect(rail.some((r) => r.ground && r.x === ends[1][0] && r.y === ends[1][1])).toBe(true)
    // the loop goes through the coil too
    const loop = traceFlow(sheet, relay.steps[1].flows[0]).flat()
    const coil = sheet.blocks[0].drawing.parts.find((p) => p.part.id === "K1")!
    for (const pin of coil.pins) expect(loop.some(([x, y]) => x === pin.x && y === pin.y)).toBe(true)
  })
})

describe("the built-in circuits", () => {
  for (const locale of ["zh", "en"] as const)
    it(`have nothing wrong with them (${locale})`, () => {
      for (const { id, source, lesson } of libraryCircuits(locale)) {
        const c = parseCircuit(source)
        expect(c.problems, id).toEqual([])
        expect(c.steps.length, id).toBeGreaterThan(0)
        expect([sum(c, "faults"), sum(c, "overlaps")], id).toEqual([0, 0])
        expect(LESSONS.some((l) => l.key === lesson), `${id}: ${lesson}`).toBe(true)
        if (locale === "en") expect(source, id).not.toMatch(/[\u4e00-\u9fff]/)
      }
    })

  it("say the same in both languages", () => {
    const [zh, en] = [libraryCircuits("zh"), libraryCircuits("en")].map((l) => l.map((c) => parseCircuit(c.source)))
    zh.forEach((c, i) => {
      expect([...en[i].parts.keys()]).toEqual([...c.parts.keys()])
      expect(en[i].steps.map((s) => s.flows.map((f) => f.items))).toEqual(c.steps.map((s) => s.flows.map((f) => f.items)))
    })
  })
})

describe("the drawing", () => {
  it("connects exactly what the description does, for circuits a model wrote", () => {
    const wrong: string[] = []
    let clean = 0
    for (const source of samples) {
      const c = parseCircuit(source)
      const drawings = sheetOf(c).blocks.map((b) => b.drawing)
      const drawn = drawings.reduce((n, d) => n + d.parts.length, 0)
      if (drawings.some((d) => d.stats.faults) || drawn !== c.parts.size) wrong.push(c.title)
      if (!drawings.some((d) => d.stats.overlaps)) clean++
    }
    expect(wrong).toEqual([])
    // words over wires or parts: a few big sheets still have one
    expect(clean / samples.length).toBeGreaterThan(0.95)
  }, 30_000)

  it("comes out the same every time", () => {
    for (const source of samples.slice(0, 6)) expect(JSON.stringify(sheetOf(parseCircuit(source)))).toBe(JSON.stringify(sheetOf(parseCircuit(source))))
  })

  it("puts supplies above and ground below", () => {
    const d = sheetOf(parseCircuit(LED)).blocks[0].drawing
    const [r1, d1] = d.parts
    expect(r1.y).toBeLessThan(d1.y)
    expect(d.rails.find((r) => !r.ground)!.y).toBeLessThan(d.rails.find((r) => r.ground)!.y)
  })

  it("draws a hundred parts in blocks", () => {
    const parts = Array.from({ length: 10 }, (_, b) => [`block ${b + 1}`, ...Array.from({ length: 10 }, (_, i) => (i % 2 ? `C${b * 10 + i} capacitor 100nF  1:S${b}_${i - 1} 2:GND` : `R${b * 10 + i} resistor 1k  1:3V3 2:S${b}_${i}`))].join("\n")).join("\n")
    const c = parseCircuit(parts)
    expect(c.parts.size).toBe(100)
    const sheet = sheetOf(c)
    expect(sheet.blocks).toHaveLength(10)
    expect(sum(c, "faults")).toBe(0)
    // frames don't overlap
    const frames = sheet.blocks.map((b) => b.frame!)
    for (const [i, a] of frames.entries()) for (const b of frames.slice(i + 1)) expect(a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]).toBe(false)
  })
})

describe("a crowd of parts nobody split", () => {
  // a chain of transistor stages: a hundred parts, one block
  const stage = (i: number) => [`R${i}a resistor 1k  1:S${i} 2:B${i}`, `Q${i} npn  b:B${i} c:S${i + 1} e:GND`, `R${i}b resistor 10k  1:5V 2:S${i + 1}`, `C${i} capacitor 100nF  1:S${i + 1} 2:GND`]
  const c = parseCircuit(Array.from({ length: 25 }, (_, i) => stage(i + 1).join("\n")).join("\n"))

  it("is split where it is loosely tied, and stays quick to draw", () => {
    expect(c.parts.size).toBe(100)
    const start = performance.now()
    const sheet = sheetOf(c)
    // tens of milliseconds a block; a page that hangs for a minute is what this guards against
    expect(performance.now() - start).toBeLessThan(15_000)
    expect(sheet.blocks.length).toBeGreaterThan(5)
    const drawn = sheet.blocks.flatMap((b) => b.drawing.parts.map((p) => p.part.id))
    expect(new Set(drawn).size).toBe(100)
    expect(sheet.blocks.every((b) => b.drawing.parts.length <= 14 && !b.drawing.stats.faults)).toBe(true)
    // a net cut in two carries its name on both sides
    const [first, second] = sheet.blocks.map((b) => new Set(b.drawing.tags.map((t) => t.net)))
    expect([...first].some((n) => second.has(n))).toBe(true)
  }, 20_000)
})

describe("two versions of a circuit", () => {
  const before = parseCircuit("net 12V power\nnet PWM input\nR1 resistor 100Ω  1:PWM 2:g\nR2 resistor 10k  1:g 2:GND\nQ1 nmos  g:g d:d s:GND\nM1 motor  1:12V 2:d")
  const edit = (source: string) => diffCircuits(before, parseCircuit(source))

  it("differ by the part that was added, not by the net it joined", () => {
    expect(edit(`${before.source}\nD1 diode  a:d k:12V`)).toEqual({ added: ["D1"], changed: [], removed: [] })
  })
  it("differ by a value, a part gone, a pin moved", () => {
    expect(edit(before.source.replace("10k", "100k"))).toEqual({ added: [], changed: ["R2"], removed: [] })
    expect(edit(before.source.split("\n").slice(0, 5).join("\n"))!.removed).toEqual(["M1"])
    expect(edit(before.source.replace("R2 resistor 10k  1:g", "R2 resistor 10k  1:PWM"))!.changed).toContain("R2")
  })
  it("are the same when only a net is renamed", () => {
    expect(edit(before.source.replaceAll("g:g", "g:gate").replace("2:g", "2:gate").replace("1:g", "1:gate"))).toBeNull()
  })
  it("aren't versions at all when most of it is new", () => {
    expect(edit(LED)).toBeNull()
  })
})

describe("what the model is told", () => {
  for (const locale of ["zh", "en"] as const)
    it(`has an example that is right (${locale})`, () => {
      const text = DESCRIBE_CIRCUIT[locale]
      const example = text.slice(text.lastIndexOf(locale === "zh" ? "例子：" : "Example:")).split("\n").slice(1).map((l) => l.trim()).join("\n")
      const c = parseCircuit(example)
      expect(c.parts.size).toBe(4)
      expect(c.steps).toHaveLength(2)
      expect(c.problems).toEqual([])
      for (const line of text.matchAll(/U\d (?:opamp|chip) \S+ {2}[^\n\u3000]+?(?= {3}|\u3000|\n)/g)) expect(parseCircuit(line[0]).problems.filter((p) => p.level === "error"), line[0]).toEqual([])
    })

  it("reaches the tutor", () => {
    expect(course.tutor!.options.blocks!.circuit.describe).toBe(DESCRIBE_CIRCUIT)
  })
})

describe("深入思考", () => {
  const drawing = (text: string, more: { path?: string; previous?: string } = {}) => isDrawing({ text, path: "/learn/basics/ohms-law", ...more })

  it("is for questions that get a circuit drawn", () => {
    for (const text of ["单片机怎么控制继电器，画出来", "蓝色 LED 怎么接？", "设计一个 5V 转 3.3V 的电源", "做一个声控灯", "画一张原理图", "How do I wire a relay?", "Draw a divider", "Design a small ESP32 board"]) expect(drawing(text), text).toBe(true)
    for (const text of ["", "为什么斜率是 1/R？", "这段动画讲了什么", "画面里那个箭头是什么", "考考我", "总结这一课", "What does the slope mean?", "加分布电容是什么"]) expect(drawing(text), text).toBe(false)
  })

  it("is for changing the one just drawn, and for anything typed on 电路台", () => {
    expect(drawing("再加一个续流二极管")).toBe(false)
    expect(drawing("再加一个续流二极管", { previous: "好：\n```circuit\ntitle x\n```" })).toBe(true)
    expect(drawing("", { path: "/circuits" })).toBe(true)
  })

  it("is wired into the tutor, with a line saying why, and circuits to ask for on 电路台", () => {
    const { think, suggest } = course.tutor!.options
    expect(think!.when({ text: "画一张", path: "/" })).toBe(true)
    for (const locale of ["zh", "en"] as const) {
      expect(think!.note[locale]).toBeTruthy()
      expect(suggest!({ path: "/circuits", title: "" }, locale)).toHaveLength(3)
      expect(suggest!({ path: "/tools", title: "" }, locale)).toBeUndefined()
    }
  })
})

function at(url: string, element: React.ReactNode, path = "*") {
  return render(
    <TooltipProvider>
      <CourseProvider course={course}>
        <MemoryRouter initialEntries={[url]}>
          <Routes>
            <Route path={path} element={element} />
          </Routes>
        </MemoryRouter>
      </CourseProvider>
    </TooltipProvider>,
  )
}

beforeEach(() => bench.reset())
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe("a circuit in the tutor's answer", () => {
  it("waits for the end of the block, then draws it with its steps", () => {
    const source = libraryCircuits("zh").find((c) => c.id === "relay")!.source
    const view = at("/learn/basics/ohms-law", <CircuitBlock code={source.slice(0, 60)} done={false} />)
    expect(screen.getByText("正在画图")).toBeTruthy()
    view.unmount()
    at("/learn/basics/ohms-law", <CircuitBlock code={source} done />)
    expect(screen.getAllByText("三极管驱动继电器").length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole("button", { name: "下一步" }))
    expect(screen.getByText("第 1 / 3 步：导通")).toBeTruthy()
    expect(document.querySelector("[data-flow] path")).toBeTruthy()
    // on a lesson it opens over the page
    fireEvent.click(screen.getByRole("button", { name: "放大看" }))
    expect(within(screen.getByRole("dialog")).getByRole("button", { name: "适应窗口" })).toBeTruthy()
  })

  it("shows what it can't draw as text", () => {
    at("/learn/basics/ohms-law", <CircuitBlock code="这不是电路" done />)
    expect(screen.getByText("这份电路画不出来")).toBeTruthy()
    expect(screen.getByText("这不是电路")).toBeTruthy()
  })

  it("lists what is wrong and offers to have it fixed", () => {
    const ask = vi.spyOn(course.tutor!, "ask").mockImplementation(() => {})
    at("/learn/basics/ohms-law", <CircuitBlock code={`${LED}\nQ1 nmos  g:n1 d:5V x:GND`} done />)
    fireEvent.click(screen.getByText("有 2 处不对"))
    fireEvent.click(screen.getByRole("button", { name: "让助教改" }))
    expect(ask.mock.calls[0][0]).toContain("第 4 行: Q1 没有 x 这个脚，它的脚是 g d s")
    // redrawing is worth thinking about; a question about one part isn't (below)
    expect(ask.mock.calls[0][2]).toEqual({ think: true })
    expect(screen.getByRole("link", { name: "怎么核对" }).getAttribute("href")).toBe("/learn/design/review-ai-circuit")
  })

  it("takes the bench when it has just arrived, and not when an old answer is opened", () => {
    const [a, b] = [LED, LED.replace("330", "470")]
    at("/circuits", <CircuitBlock code={a} done />)
    act(() => bench.go(null))
    sawArriving()
    at("/circuits", <CircuitBlock code={b} done />)
    expect(bench.changesOf(b)).toBeNull()
    expect(circuitOf(b).parts.get("R1")!.value).toBe("470Ω")
  })
})

describe("电路台", () => {
  it("opens on a built-in circuit, whose description is on the page for the tutor to read", () => {
    at("/circuits", <BenchPage />)
    expect(screen.getByRole("heading", { name: "三极管驱动继电器" })).toBeTruthy()
    expect(document.querySelector("pre")!.textContent).toContain("D1 diode 1N4148  a:coil k:5V")
  })

  it("opens the one the address names, in English too", () => {
    at("/en/circuits?c=timer", <BenchPage />, "en/circuits")
    // the language comes from the shell; without it the page speaks Chinese, but the circuit is the one asked for
    expect(screen.getByRole("heading", { level: 2 }).textContent).toMatch(/555/)
  })

  it("answers the keyboard: a part's card, its pins, a question", () => {
    const ask = vi.spyOn(course.tutor!, "ask").mockImplementation(() => {})
    at("/circuits", <BenchPage />)
    const d1 = screen.getByRole("button", { name: /^D1 1N4148 二极管/ })
    fireEvent.keyDown(d1, { key: "Enter" })
    const info = () => document.querySelector<HTMLElement>("[data-circuit-info]")!
    expect(info().textContent).toContain("k → 5V")
    fireEvent.click(within(info()).getByRole("button", { name: "拿掉会怎样" }))
    expect(ask).toHaveBeenCalledWith(expect.stringContaining("《三极管驱动继电器》里，把 D1 1N4148 拿掉会怎样"), [], { think: false })
    // from a pin to its net: every pin on it
    fireEvent.click(within(info()).getByRole("button", { name: "k → 5V" }))
    expect(info().textContent).toContain("连着 2 个脚")
    expect(info().textContent).toContain("K1.1")
    fireEvent.keyDown(screen.getByRole("group", { name: /原理图/ }), { key: "Escape" })
    expect(info()).toBeNull()
  })

  it("shows the tutor's new drawing, says what changed, and goes back", () => {
    at("/circuits", <BenchPage />)
    act(() => bench.arrive(`title 灯\n${LED}`))
    expect(screen.getByRole("heading", { name: "灯" })).toBeTruthy()
    act(() => bench.arrive(`title 灯\n${LED}\nC1 capacitor 100nF  1:5V 2:GND`))
    expect(screen.getByText("新增")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "上一张" }))
    expect(screen.queryByText("新增")).toBeNull()
    // choosing a built-in one puts the drawings aside, not away
    fireEvent.click(screen.getByRole("button", { name: "常用电路" }))
    fireEvent.click(screen.getByRole("button", { name: "LED 限流" }))
    expect(screen.getByRole("heading", { name: "LED 限流" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "上一张" })).toBeTruthy()
  })

  it("lists every built-in circuit", () => {
    at("/circuits", <BenchPage />)
    fireEvent.click(screen.getByRole("button", { name: "常用电路" }))
    for (const c of libraryCircuits("zh")) expect(screen.getByRole("button", { name: c.title })).toBeTruthy()
    expect(LIBRARY_IDS).toHaveLength(15)
  })
})
