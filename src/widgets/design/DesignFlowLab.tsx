import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useCopy } from "@/i18n/react"
import { Button, ControlField, Lab, LabControls, LabStage } from "@/lab"

interface Stage {
  name: string
  /** What this stage hands to the next one. */
  output: string
  /** The same stage in the lesson's running project. */
  example: string
  /** The classic way to get it wrong. */
  mistake: string
}

const COPY = {
  zh: {
    stages: [
      {
        name: "需求",
        output: "一页需求表：功能、供电、尺寸、成本、使用环境，每项都有数字。",
        example: "每分钟记录一次温湿度；一颗 CR2032 用满一年；板子不超过 40 × 30 mm；物料 30 元以内；室内使用。",
        mistake: "需求只有一句「做个温湿度计」。画到一半才发现续航和尺寸没定，前面的选型全部作废。",
      },
      {
        name: "框图",
        output: "系统框图：一个方块一个功能，连线上标出接口和电压。",
        example: "电池 → 单片机；单片机和温湿度传感器走 I²C，和 Flash 存储走 SPI；引出下载口和串口。",
        mistake: "跳过框图直接画原理图，画完才发现接口不够用，或者两边的电压对不上。",
      },
      {
        name: "选型",
        output: "关键器件清单：型号、封装、单价、哪里有货。",
        example: "休眠电流 2 μA 级的低功耗单片机；I²C 接口的温湿度传感器（SHT30 这一类）；CR2032 电池座。",
        mistake: "选了买不到或快停产的型号；选了自己焊不了的封装（BGA、0.4 mm 间距的 QFN）。",
      },
      {
        name: "原理图",
        output: "完整的原理图：每个器件都照手册的典型应用电路接好。",
        example: "单片机最小系统、传感器、I²C 的两只 4.7 kΩ 上拉、电池座、下载口。",
        mistake: "凭印象画引脚；抄参考设计时漏掉手册脚注里要求的那只电容。",
      },
      {
        name: "检查",
        output: "一张逐项打勾的检查清单，最好请另一个人再看一遍。",
        example: "每个电源脚旁有 100 nF；I²C 有上拉；没用到的引脚按手册处理；电源和 I²C 留了测试点。",
        mistake: "忘了引出下载口；TX 和 RX 没有交叉；电源正负极、二极管方向画反。",
      },
      {
        name: "PCB",
        output: "布局布线完成、规则检查（DRC）零报错的 PCB 文件。",
        example: "去耦电容紧贴芯片电源脚；传感器放在板边，远离会发热的器件。",
        mistake: "封装和实物不符（引脚顺序、焊盘大小）；DRC 的报错没看完就下单。",
      },
      {
        name: "打样焊接",
        output: "Gerber、钻孔文件和 BOM 交给工厂；拿回几块板子，焊好第一块。",
        example: "打 5 块样板，先只焊 1 块；剩下的留着对比和返工。",
        mistake: "BOM 里的型号和封装对不上；有极性的元件焊反；QFN 底下虚焊。",
      },
      {
        name: "上电调试",
        output: "测试记录：各路电压、工作电流、每项功能是否正常。",
        example: "可调电源限流 50 mA 上电；先量 3 V 电源；再量休眠电流是不是几微安。",
        mistake: "焊完直接装电池；没有限流，哪里一短路就冒烟。",
      },
      {
        name: "迭代",
        output: "问题清单，以及同步改好的原理图和 PCB（下一版）。",
        example: "第一版靠飞线改好了 I²C 接反的问题，把改动画回原理图，再出第二版。",
        mistake: "飞线改好就算完事，没有记下来；第二版把同一个错误原样再做一遍。",
      },
    ] as Stage[],
    title: "设计流程走一遍",
    hint: "点任意一步，看它要交出什么、在温湿度记录器里是什么样、最容易错在哪儿。",
    output: "这一步交出什么",
    example: "在温湿度记录器里",
    mistake: "常见错误",
    step: (n: number, total: number, name: string) => `第 ${n} 步，共 ${total} 步：${name}`,
    prev: "上一步",
    next: "下一步",
  },
  en: {
    stages: [
      {
        name: "Requirements",
        output: "A one-page requirements sheet: function, power, size, cost and environment, each with a number.",
        example: "Log temperature and humidity once a minute; one CR2032 lasts a full year; the board is no bigger than 40 × 30 mm; parts cost under $5; indoor use.",
        mistake: "The only requirement is “make a temperature and humidity meter”. Halfway through the drawing you find battery life and size were never decided, and every part choice so far is wasted.",
      },
      {
        name: "Block diagram",
        output: "A system block diagram: one box per function, with the interfaces and voltages marked on the links.",
        example: "Battery → microcontroller; the microcontroller talks to the temperature and humidity sensor over I²C and to the flash memory over SPI; the programming and serial ports are brought out.",
        mistake: "Skipping the block diagram and going straight to the schematic, then finding there aren't enough interfaces, or the voltages on the two sides don't match.",
      },
      {
        name: "Part selection",
        output: "A list of key parts: part number, package, unit price, where it's in stock.",
        example: "A low-power microcontroller with a sleep current around 2 μA; an I²C temperature and humidity sensor (the SHT30 kind); a CR2032 holder.",
        mistake: "Picking a part you can't buy or that's about to be discontinued; picking a package you can't solder yourself (BGA, 0.4 mm pitch QFN).",
      },
      {
        name: "Schematic",
        output: "A complete schematic, with every part connected as in its datasheet's typical application circuit.",
        example: "The microcontroller's minimal system, the sensor, two 4.7 kΩ I²C pull-ups, the battery holder, the programming port.",
        mistake: "Drawing pins from memory; copying a reference design and missing the capacitor a datasheet footnote calls for.",
      },
      {
        name: "Review",
        output: "A checklist ticked off item by item, ideally looked over by a second person too.",
        example: "100 nF beside every supply pin; pull-ups on I²C; unused pins handled as the datasheet says; test points on the supply and on I²C.",
        mistake: "Forgetting to bring out the programming port; TX and RX not crossed over; the supply polarity or a diode drawn backward.",
      },
      {
        name: "PCB",
        output: "A PCB file with placement and routing done and zero errors from the design rule check (DRC).",
        example: "Decoupling capacitors right at the chip's supply pins; the sensor at the board edge, away from parts that get warm.",
        mistake: "A footprint that doesn't match the real part (pin order, pad size); ordering before reading through all the DRC errors.",
      },
      {
        name: "Fab and assembly",
        output: "Gerbers, drill files and the BOM go to the fab; a few boards come back, and you solder the first one.",
        example: "Order 5 prototype boards and assemble only 1 at first; keep the rest for comparison and rework.",
        mistake: "Part numbers and packages in the BOM that don't match; polarized parts soldered backward; bad joints under a QFN.",
      },
      {
        name: "Bring-up",
        output: "A test log: every supply voltage, the operating current, and whether each function works.",
        example: "Power up from a bench supply limited to 50 mA; measure the 3 V supply first; then check that the sleep current is a few microamps.",
        mistake: "Putting the battery in right after soldering; with no current limit, any short means smoke.",
      },
      {
        name: "Iterate",
        output: "A list of issues, and a schematic and PCB updated to match (the next revision).",
        example: "On revision 1 a bodge wire fixed the swapped I²C lines; the fix goes back into the schematic, then revision 2 is made.",
        mistake: "Calling it done once the bodge wire works, without writing it down; revision 2 repeats the same mistake exactly.",
      },
    ],
    title: "Walk through the design flow",
    hint: "Click any step to see what it produces, what it looks like for the temperature and humidity logger, and where it most often goes wrong.",
    output: "What this step produces",
    example: "In the logger",
    mistake: "Common mistakes",
    step: (n: number, total: number, name: string) => `Step ${n} of ${total}: ${name}`,
    prev: "Back",
    next: "Next",
  },
}

/** Stepper through the design flow: what each stage produces, in the logger project, and how it usually goes wrong. */
export function DesignFlowLab() {
  const t = useCopy(COPY)
  const [step, setStep] = React.useState(0)
  const stages = t.stages
  const s = stages[step]
  return (
    <Lab title={t.title} hint={t.hint} onReset={() => setStep(0)}>
      <LabStage>
        <ol className="flex flex-wrap gap-1.5">
          {stages.map((st, i) => (
            <li key={st.name}>
              <Button size="sm" variant={i === step ? "primary" : "secondary"} aria-pressed={i === step} onClick={() => setStep(i)}>
                <span className="tabular">{i + 1}</span>
                {st.name}
              </Button>
            </li>
          ))}
        </ol>
      </LabStage>
      <dl aria-live="polite" className="grid gap-x-8 gap-y-3 px-4 py-3 text-small @xl:grid-cols-3">
        <div>
          <dt className="text-caption text-faint-foreground">{t.output}</dt>
          <dd className="mt-0.5">{s.output}</dd>
        </div>
        <div>
          <dt className="text-caption text-faint-foreground">{t.example}</dt>
          <dd className="mt-0.5">{s.example}</dd>
        </div>
        <div>
          <dt className="text-caption text-faint-foreground">{t.mistake}</dt>
          <dd className="mt-0.5 text-warning">{s.mistake}</dd>
        </div>
      </dl>
      <LabControls>
        <ControlField label={t.step(step + 1, stages.length, s.name)}>
          <Button size="sm" disabled={step === 0} onClick={() => setStep((v) => Math.max(0, v - 1))}>
            <ChevronLeft aria-hidden />
            {t.prev}
          </Button>
          <Button size="sm" disabled={step === stages.length - 1} onClick={() => setStep((v) => Math.min(stages.length - 1, v + 1))}>
            {t.next}
            <ChevronRight aria-hidden />
          </Button>
        </ControlField>
      </LabControls>
    </Lab>
  )
}
