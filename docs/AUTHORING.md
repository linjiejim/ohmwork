# 课程编写规范

一节课 = 一个 MDX 文件 + 它用到的交互组件。读者是中文读者：零基础的人要能跟上，有经验的人回来温习时要能快速扫到重点。

先读两节示范课，照着它们的结构和语气写：

- `src/content/basics/voltage-current-resistance.mdx` + `src/widgets/basics/WaterCircuitLab.tsx`
- `src/content/basics/ohms-law.mdx` + `src/widgets/basics/OhmsLawLab.tsx`

## 文件放哪

| 内容 | 位置 |
| --- | --- |
| 课程正文 | `src/content/<章 id>/<课 slug>.mdx` |
| 这一章的交互组件 | `src/widgets/<章 id>/<组件名>.tsx`，一个组件一个文件，具名导出 |
| 课程目录（标题、摘要、难度） | `src/curriculum/curriculum.ts`，标题和 slug 已定，不要改 |
| 交互工具包 | `src/lab/`，从 `@/lab` 统一导入 |
| 章节页的示意图 | `src/art/<章 id>.tsx`，一章一个文件，见下文「示意图」 |

标题、难度、时长由页面从 `curriculum.ts` 读出来显示，**MDX 里不要再写一级标题和 frontmatter**。

站点外壳、课程页、实验外框和图表（`Lab`、`Plot`、`Timing`）、设计系统组件都在 [jim-learn/kit](https://github.com/linjiejim/jim-learn/blob/main/docs/kit.md) 里，各门课共用，不在本仓库；`src/lab/` 里是本课自己的电路图、立体视图和颜色。写课程时不要改公共的部分；缺什么零件，先在自己章节的 `widgets` 目录里做一个；要改公共部分，到 jim-learn 改，各门课一起升级。

## 一节课的结构

```mdx
import { SomethingLab } from "@/widgets/<章 id>/SomethingLab"

开头一段：这节课解决什么问题，为什么值得学。不寒暄。

## 第一个概念

正文。先给画面和直觉，再给公式。

<SomethingLab />

实验之后用两三句话点破「刚才看到了什么」。

<Quiz question="…" options={["…", "…", "…"]} answer={1} explain="…" />

## 实际电路里怎么用

真实的器件型号、典型数值、常见的坑。

## 小结

- 三到五条，每条一句话。
```

要求：

- 每节课至少 **1 个 `<Lab>` 交互组件**（核心概念必须能动手调），至少 **2 个 `<Quiz>`**，最后一节是 `## 小结`。
- 正文 700–1300 个汉字。时长对得上 `curriculum.ts` 里的 `minutes`。
- 先直觉后公式；每个公式后面跟一个带真实数字的算例。
- 有经验的读者要能只看小标题、表格、公式和小结就完成复习，所以关键结论放进表格和小结里，不要埋在长段落中间。
- 讲实际：给常见型号（如 AMS1117、S8050、MPU6050）、典型取值（上拉 4.7 kΩ、去耦 100 nF）、常见错误。
- 涉及安全的地方（市电、锂电池、大电流、电容储能）用 `<Warn>` 明说。
- 内容必须准确。拿不准的数值不要写；公式、单位、器件参数写之前自己核一遍。

### 语气和格式

- 直接、口语化、短句。不用「让我们」「首先……其次……」「值得注意的是」这类套话，不用感叹号。
- 术语第一次出现时加粗并给一句解释，之后保持同一个叫法。
- 中文和英文、数字之间加空格；物理量的数字和单位之间加空格：`4.7 kΩ`、`100 nF`、`3.3 V`；百分号和度不加：`50%`、`90°`。
- 用全角中文标点，引号用「」。
- 不用 emoji。

### MDX 里能直接用的组件

| 组件 | 用途 |
| --- | --- |
| `<Note title="…">` | 补充知识、类比、为什么是这样 |
| `<Tip title="…">` | 经验值、口算窍门、选型建议 |
| `<Warn title="…">` | 常见错误、安全问题 |
| `<Figure caption="…">` | 静态插图（里面放一个 `<Schematic>`） |
| `<Quiz question options answer explain />` | 单选题，`answer` 是正确选项的下标（从 0 起） |

公式用 KaTeX：行内 `$I = V / R$`，独立成行用 `$$ … $$`（`$$` 各占一行）。表格用 GFM 语法。

MDX 的坑：

- 正文里的 `{`、`}`、`<` 会被当成代码。要写这些字符时用行内代码或公式，或者写成 `{"<"}`。「小于 5 V」比「< 5 V」安全。
- 公式里的花括号没问题（`$V_{out}$` 可以）。
- 组件标签的开闭要各占一行，中间的 markdown 和标签之间不需要空行，但标签不要缩进。
- 表格单元格里不要用竖线。

## 交互组件怎么写

组件是普通的 React 函数组件（TypeScript），状态用 `useState`，全部零件从 `@/lab` 导入。

```tsx
import * as React from "react"
import { Battery, Lab, LabControls, LabNote, LabReadouts, LabStage, Plot, Readout, Resistor, Schematic, SliderField, Wire, formatSI, trace } from "@/lab"

export function OhmsLawLab() {
  const [v, setV] = React.useState(6)
  const [r, setR] = React.useState(330)
  const i = v / r
  return (
    <Lab title="欧姆定律实验台" hint="拖动滑块，看电流怎么变。" onReset={() => { setV(6); setR(330) }}>
      <LabStage>{/* 图：Schematic、Plot，或两者并排 */}</LabStage>
      <LabControls>
        <SliderField label="电压 V" value={v} onChange={setV} min={0} max={12} step={0.1} unit="V" color={trace.voltage} />
        <SliderField label="电阻 R" value={r} onChange={setR} min={100} max={10000} log snap="E12" unit="Ω" />
      </LabControls>
      <LabReadouts>
        <Readout label="电流" value={formatSI(i, "A")} color={trace.current} />
      </LabReadouts>
      <LabNote>一句随状态变化的大白话。</LabNote>
    </Lab>
  )
}
```

好的交互组件：

- **一个组件讲一件事。** 两三个滑块，学习者一拖就能看到这节课的核心规律。
- **模型是真的。** 数值由公式或数值积分算出来，不是摆拍的动画。读数要和正文里的公式对得上。
- **初始值就有看头**，而且是现实里常见的取值。范围覆盖「太小、合适、太大」，让人能拖到出问题的地方。
- **用 `<LabNote>` 把当前状态说成人话**，超限时换 `tone="warn"` 或 `"bad"`（「电流 80 mA，超过 LED 的 20 mA 上限，会烧毁」）。
- 任何滑块拖到两端、任何开关拨到任何位置，都不能出现 `NaN`、`undefined`、除以零或图形飞出画面。自己把边界值代进去算一遍。

### 外框

| 零件 | 说明 |
| --- | --- |
| `<Lab title hint? onReset? actions?>` | 外框。`title` 是名词短语；`hint` 一句话告诉人拖什么、看什么；给了 `onReset` 就有「恢复初始值」按钮 |
| `<LabStage>` | 放图的区域（下沉底色）。`plain` 去掉底色 |
| `<LabControls columns={1\|2\|3}>` | 控件网格 |
| `<LabReadouts>` + `<Readout label value color? sub?>` | 一排实时读数。`value` 传格式化好的字符串 |
| `<LabNote tone="neutral\|good\|warn\|bad">` | 一句随状态变化的解释 |

`<Lab>` 的各部分之间自动有分隔线。不要在里面再套带边框的卡片。

### 控件

| 零件 | 说明 |
| --- | --- |
| `<SliderField label value onChange min max step? unit? log? snap? color? format?>` | 主力控件。`log` 用于跨数量级的量（电阻、频率、电容）；`snap="E12"` 吸附到标准阻值；`unit` 是 V、A、Ω、F、H、W、Hz、s 时自动加 SI 前缀；`format` 自定义显示 |
| `<SwitchField label checked onChange hint?>` | 开关 |
| `<ControlField label>` 里放 `<Segmented value onValueChange options={[{value, label}]} />` | 2–4 个互斥模式（半波 / 全波 / 桥式） |
| `<ControlField label>` 里放 `<Select options value onValueChange />` | 5–8 个选项 |
| `<ControlField label>` 里放 `<Button onClick>` | 触发一次动作（「按下按键」「发送一帧」）。按钮文字是动词加对象 |
| `<ControlField label>` 里放 `<Input value onChange aria-label>` | 输入一小段文字（要发送的字符、十六进制字节）。要校验输入，非法时给出默认值，不能让模型算出 `NaN` |
| `<PlayButton playback={playback} />` | 放进 `<Lab actions>`，配合 `usePlayback()` |

### 画图：`<Plot>`

```tsx
<Plot
  height={220}
  x={{ min: 10, max: 1e6, log: true, label: "频率 (Hz)" }}
  y={{ min: -60, max: 5, label: "增益 (dB)" }}
  series={[
    { fn: (f) => gainDb(f), label: "输出", color: trace.voltage },
    { points: samples, label: "输入", color: trace.ref, dashed: true },
  ]}
  markers={[{ x: fc, y: -3, label: "−3 dB", color: trace.voltage }]}
  lines={[{ x: fc, label: "截止频率" }, { y: 0 }]}
/>
```

- 一条曲线用 `fn`（自动采样）或 `points`（`[x, y][]`，x 递增）给出；`step: true` 画成阶梯（数字信号）；`area: true` 填充到 0。
- 每条曲线都要有 `label`（图例），颜色不能是唯一的区分方式。
- 坐标轴标题写成「量 (单位)」。范围自己定死，不要随数据自动缩放——轴不动，曲线变化才看得出来。
- 宽度自动撑满容器，鼠标悬停会显示各曲线的值。
- 时域波形：把时间窗口内的数据算成 `points` 传进去；要动起来就用 `useTime()` 让窗口随时间移动。

### 画时序图：`<Timing>`

数字信号（串口帧、I²C、SPI、时钟和触发器）用它，不要用 `<Plot>` 硬拼。时间轴切成等宽的「格」，每路信号给出每一格的电平。

```tsx
<Timing
  signals={[
    { label: "SCL", values: [1, 1, 0, 1, 0, 1, 0, 1] },
    { label: "SDA", values: [1, 0, 0, 1, 1, 0, 0, "z"], color: trace.second },
  ]}
  spans={[{ from: 0, to: 2, label: "起始" }, { from: 2, to: 4, label: "A6", highlight: true }]}
  marks={[{ at: 3.5, label: "采样" }]}
  cursor={t * 4}
/>
```

- 电平：`0`、`1`、`"z"`（释放 / 高阻，画虚线）、`"x"`（不确定）。所有信号的 `values` 长度相同。
- `spans` 在上方给一段格子起名字（起始位、D0、ACK），`highlight` 给这一段上底色。名字要短。
- `marks` 是竖虚线（采样点、时钟沿），位置可以是小数（`2.5` 是第 2 格正中）。
- `cursor` 是「现在」的位置：之前的部分实线，之后的变淡。配合 `useTime()` 就是一帧数据逐位发出去的动画。
- 需要更细的时间分辨率（时钟半周期）就把一位拆成两格。格子太多会自动横向滚动。

### 画电路：`<Schematic>`

坐标系：1 单位 = 1 px，原点在左上，按 20 的网格摆放。宽度尽量不超过 340（手机一屏放得下），最大 520。

两端元件长 60。`rot={0}` 时端子 A 在 `(x−30, y)`、B 在 `(x+30, y)`；`rot={90}` 顺时针转，A 在 `(x, y−30)`、B 在 `(x, y+30)`。有极性的元件，正极 / 阳极在 A。

```tsx
<Schematic width={250} height={180} label="电池接电阻的回路">
  <Wire points={[[40, 60], [40, 30], [210, 30], [210, 60]]} current={i} scale={0.05} />
  <Wire points={[[210, 120], [210, 150], [40, 150], [40, 120]]} current={i} scale={0.05} />
  <Battery x={40} y={90} rot={90} label="电池" value="6 V" />
  <Resistor x={210} y={90} rot={90} label="R1" value="330 Ω" labelSide="left" />
</Schematic>
```

| 零件 | 说明 |
| --- | --- |
| `Resistor`（`variant="iec"`、`variable`）、`Potentiometer`、`Capacitor`（`polarized`）、`Inductor`（`core`）、`Crystal`、`Fuse` | 无源元件 |
| `Battery`、`Source kind="dc\|ac\|current"` | 电源 |
| `Diode variant="diode\|zener\|schottky\|photo"`、`Led color brightness={0–1}`、`Lamp brightness` | 二极管和会亮的东西 |
| `Bjt type="npn\|pnp"`、`Mosfet type="n\|p"` | 基极 / 栅极在 `(x−30, y)`，集电极 / 漏极在 `(x+14, y−30)`，发射极 / 源极在 `(x+14, y+30)`；`flip` 上下对调 |
| `OpAmp` | 上输入 `(x−40, y−14)`、下输入 `(x−40, y+14)`、输出 `(x+44, y)`；默认反相端（−）在上，`plusOnTop` 对调 |
| `Gate type="and\|or\|not\|nand\|nor\|xor\|xnor\|buf" a b out` | 输入 `(x−30, y∓8)`（单输入在 `(x−30, y)`），输出 `(x+30, y)`；`a / b / out` 为真时该引线高亮 |
| `Switch closed onClick?`、`Meter letter="V"` | 开关、表头、电机（`letter="M"`） |
| `Contact type="no\|nc" by="button\|limit\|knife\|main" actuated`、`Coil` | 电气控制图（电机启停这类）的触点和线圈，国标和 IEC 的画法。`actuated` 是按下或线圈得电后的样子。电子电路图里照旧用 `Switch` 和 `Inductor` |
| `Chip` + `chipPins(spec)` | 芯片方框；`chipPins` 返回每个引脚末端的坐标，用来接线 |
| `Ground x y`、`Rail x y label`、`Junction x y`、`Port x y label side`、`Antenna x y` | 地（从 `(x, y)` 向下挂）、电源轨（在 `(x, y)` 上方）、连接点、端口、天线 |
| `Wire points current? scale? color? dashed?` | 导线。给了 `current`（安培，沿点的顺序为正）就有蓝点流动；`scale` 取这个组件里会出现的较大电流 |
| `Label x y anchor? color? muted?`、`Arrow from to label?` | 文字标注和箭头 |

所有元件都有 `label`（位号 / 名称）、`value`（数值）、`labelSide`、`color`、`dim`（未导通的支路变淡）。

摆放时自己核对坐标：导线的端点必须正好落在元件的端子上，文字不要压住导线或别的文字。画之前先在纸上（或注释里）列出每个元件的中心和端子坐标。

工具包里没有的图形，直接在 `<Schematic>` 里写 SVG（`<path>`、`<circle>`、`<rect>`），默认就是前景色描边、无填充。

### 动画

- `const t = useTime(running)`：秒表，只在组件出现在屏幕上时走。配合 `const playback = usePlayback()` 和 `<PlayButton>` 让人能暂停（系统开了「减少动态效果」时默认暂停）。
- `useFrame((dt) => …, active)`：需要逐帧推进状态的仿真用它。
- 先用 `React.useMemo` 把整段波形算出来再画，比逐帧积分更稳。
- 动画只用来表现物理过程（电流、波形、充放电），不做装饰。

### 数值工具

`formatSI(0.0047, "A")` → `4.7 mA`；`sig(x, 3)`、`fixed(x, 2)`、`percent(0.25)`；`clamp`、`lerp`、`linspace`、`logspace`、`parallel(r1, r2)`、`dbV(ratio)`、`dbP(ratio)`、`nearestE(value, "E12")`、`rk4(f, t, y, h)`、`diodeCurrent(v)`、`solveDiodeLoop(vs, r)`、`TAU`。

### 公式：`<Tex>`

组件里的公式和正文一样用 KaTeX 排，不写成「I = V ÷ R」这样的纯文本：

```tsx
<LabNote>
  <Tex>{`I = \\frac{V}{R} = \\frac{${tex.si(v, "V")}}{${tex.si(r, "Ω")}} = ${tex.si(i, "A")}`}</Tex>
</LabNote>
<Readout label={<>电流 <Tex>{"I = V/R"}</Tex></>} value={formatSI(i, "A")} />
```

- `tex.si(value, unit)` 把实时数值变成公式里的「4.17 mA」，μ、Ω、° 都处理好了。
- `LabNote` 里用 `\frac`；`Readout` 的标签和小字地方小，用斜杠 `V/R`。
- 中文留在公式外面。只有文字没有符号的（「续航 = 容量 ÷ 电流」）照写纯文本。
- SVG 里（`Plot`、`Schematic` 的标签）不能用，KaTeX 是 HTML。
- 课程冒烟测试会检查每节课没有 `.katex-error`。

### 颜色

颜色有固定含义，全站一致：

| 含义 | 取值 |
| --- | --- |
| 电压、高电平 | `trace.voltage`（橙） |
| 电流 | `trace.current`（蓝） |
| 功率、发热、损耗 | `trace.power`（红） |
| 第二、三、四路信号 | `trace.second`、`trace.third`、`trace.fourth` |
| 在允许范围内、目标值 | `trace.good`（绿） |
| 参考线、理想曲线 | `trace.ref`（灰） |
| LED 发光色 | `<Led color="red\|green\|blue\|amber\|orange\|white">` |

需要别的数据颜色时用 `catVar("teal")`（`@/lib/categorical`，九种：gray red orange amber green teal blue purple pink）。

### 立体视图（试点）

少数实验在标题栏有「平面 / 立体」切换。只在第三维本身就是要教的东西时才做，不做装饰；拖滑块看曲线、时序、原理图都用平面。现在有这些：

| 实验 | 立体图 | 课 |
| --- | --- | --- |
| `DipolePatternLab` | 切掉四分之一的方向图实体，切面就是平面极坐标图 | 天线 |
| `<BoardMap solid>` | 拆板子：照厂家设计文件搭的真板子，见下面「拆板子」里的「立体板子」 | 拆板子三课 |
| `FourierLab` | 各次谐波沿频率轴排开，正面看是时域，侧面看是频谱 | 频谱与分贝 |
| `EmWaveLab` | 电场、磁场两组箭头互相垂直，沿前进方向传播 | 电磁波与无线电频谱 |
| `TiltLab` | 绕 Y 轴倾斜的板子，重力分到 X、Z 轴 | 运动与位置传感器 |
| `ReturnPathLab` | 顶层和地平面拉开，回流贴在信号线正下方、绕开槽 | 布局、接地与 EMC |

- **平面图永远是默认，课程的加载不变。** 立体图是单独的模块，用 `lazySolid(() => import("./XxxSolid"))` 包一层，读者指向切换或选「立体」时才下载。three.js 和下面的工具包是所有立体图共用的一块（压缩后约 146 KB），每个场景自己再有 2–3 KB。
- 实验里这样接：`<Lab actions={<ViewToggle value={view} onChange={setView} preload={Xxx.preload} />}>`，舞台里 `view === "solid" ? <Solid flat={平面图}><Xxx … /></Solid> : 平面图`。没有 WebGL 2 的浏览器不显示切换；画不出来时 `<Solid>` 换回平面图并说一句。
- **立体模块**（默认导出一个组件）用 `src/lab/three/` 的工具包，照 `src/widgets/rf/DipolePattern3D.tsx` 写：
  - `useSolid({ orbit, from, distance })`：画布、相机、拖动、失败时交给 `<Solid>`。`from` 是开场的视角，选和平面图一样的那个（正面、俯视），停半秒再转到 `orbit`；「减少动态效果」时直接停在 `orbit`。要没有透视的平行投影（正面看就是平面图表）给 `ortho`。
  - `useScene(solid.stage, (kit) => build(kit, …))`：物体放进 `kit.root`，颜色写在 `kit.onTheme` 里（`themeColor("var(--…)")`、`mix(a, b, k)`，跟着浅色、深色走），标注用 `kit.pin`。`build` 返回更新函数，再用 `useEffect` 跟着 props 调，改完调 `stage.requestRender()`：有变化才画一帧，闲着不耗电。
  - `<SolidView solid label>` 里放 `<SolidLabel ref>`：文字是 HTML，叠在画布上，不画进 3D。`stage.beyond(a, b, el)` 把标注放在线段末端的外侧，不压线。
  - `parts.ts`：`tube`（看得清的粗线，WebGL 的线永远只有一个像素）、`Arrows`（一组箭头，每帧能动）、`shaded` + `paint`（有明暗的材质）。
  - 鼠标拖动、方向键都能转；手指只横向转，上下滑照样滚动页面。
  - 只从 `@/lab/three/*` 和 `@/lab/colors` 这类具体文件导入，不从 `@/lab` 索引导入、不引设计系统组件：按钮、说明文字放在实验里（见 `FourierLab` 的三个视角按钮），立体模块只管画布。
- 模型（数学）放在不依赖 three.js 的文件里（如 `src/widgets/rf/dipole.ts`、`em-wave.ts`、`design/return-path.ts`），平面图和立体图共用，测试直接测它。
- 读数照旧放在 `LabReadouts`，两种视图共用。
- 测试：jsdom 没有 WebGL，课程冒烟测试看不到切换。新的立体实验登记到 `src/tests/solid-labs.ts`，`view3d.test.tsx`（画不出来时回到平面图）和 `solid-scenes.test.tsx`（换上假的渲染器，把每个滑块拖到两端、每个按钮点一遍，检查顶点里没有 NaN）就会覆盖它。

## 课前动画讲解

课文开头可以放一段一分钟左右的配音动画，把这节课的要点先讲一遍。它是网页动画，不是视频文件：画面实时绘制，跟着声音走；声音只在点播放时才下载（一分钟约 470 KB）。示例是 `src/films/basics/ohms-law/`。

一段动画是一个目录 `src/films/<章 id>/<课 slug>/`，放进去课程页就会自动显示：

| 文件 | 谁写 | 内容 |
| --- | --- | --- |
| `film.json` | 人 | 配音的嗓音和语速、每句旁白、句子里要对齐画面的词（beats）、音效 |
| `audio.mp3`、`timing.json` | 脚本生成 | 配音加音效；每句、每个 beat、每条字幕的时间 |
| `Film.tsx` | 人 | 画面：`Stage` 组件，按时间 `t` 画出这一刻 |

改了 `film.json` 就重新生成（已生成过的句子有缓存，不重复计费）：

```bash
export MINIMAX_API_KEY=…   # 只从环境变量读，不写进仓库
npx jim-learn-films build src/films/basics/ohms-law   # 管线在 jim-learn/kit 里，各门课共用
```

还没配音就先做画面：`python3 scripts/silent-film.py src/films/<章>/<课>` 按这门课旁白的平均语速估出时间轴，写一份静音的 `audio.mp3` 和带 `"silent": true` 的 `timing.json`，不联网、不花钱。以后跑上面的 `build` 会把两个文件换成真的，画面跟着 beat 走，不用改。还有哪几段没配音：`grep -l '"silent": true' src/films/*/*/timing.json`。

- 旁白用口语写。数字写成要念的汉字（「五伏」「一八二七年」），屏幕上要显示成 5 V、1827 年的句子另写 `caption`。
- `beats` 用句子里的词给画面定时：`"lawR": "电阻"` 就是念到「电阻」的那一刻（同一个词出现两次，按顺序往后找）。画面里写 `b.lawR`，音效也挂在 `"at": "lawR"` 上，改了旁白两边一起跟着动。
- 画面只能是 `t` 的函数，不用 state、不用定时器，这样拖进度条、暂停、重播都对。工具在 `jim-learn/kit/films`（片子里照旧 `import … from "../../kit"`）：`enter` / `span` / `glide` 管时间，`spring` 给落点一点回弹，`pulse` 闪一下，`camera` + `World` 是镜头，`T` 放文字，`Svg` + `Draw` 画线，`V` / `M` / `Frac` 拼公式（和课文的 KaTeX 用同一套字体）。坐标是舞台宽度的百分比（100 × 56.25）。
- 颜色和课文一致：电压橙、电流蓝。一屏只讲一件事，旧的退场再上新的。
- 音效只标记少数时刻，不给每个词配音：开场一下（`glass`；`thump` 和它叠在一起会超出响度范围，自检报错），真正换场景时一口气（`air`，挂在句首、`offset` 为负，落在句间停顿里，两次至少隔 8 秒），一个结果落定时一声（`glass`，一句最多一个）。元素逐个出现不配音，画面自己会说。`knock` 留着备用，一般不用。一分钟 5–8 个。
- 音量不写在 `film.json` 里：管线按响度把每个音效放在人声以下 18 dB，人声说话时再压低 6 dB，加软起音和低通，整段 −16 LUFS，最后用 ebur128 自检，有音效不在范围内就报错。规则和理由见 jim-learn 的 docs/kit.md「配音动画管线」。
- **现有的 57 段**是换到 kit 之前用本仓库旧管线生成的（#8 的混音：音效按比人声低多少分档、写在每个音效的 `gain` 里）。`audio.mp3` 和 `timing.json` 原样保留，不重新生成；`film.json` 里的 `gain` 已经删掉（kit 的管线按响度定电平，不认这个字段）。**以后改到哪段，就用 `npx jim-learn-films build` 重建哪段**：人声有缓存的句子不重复计费；重建后响度自检如果报某个音效越界，按上面「一分钟 5–8 个、别叠在一起」减掉或挪开。没改的片子不用动。
- 电路符号用课程里的 `src/lab/schematic.tsx`（`Resistor`、`Battery`、`Led`……），套在 `<Sym x y scale>` 里放到舞台上，线宽自动和舞台一致；符号不带 `label` / `value`，文字用 `<T>` 另放。
- `src/tests/films.test.tsx` 会检查 `timing.json` 是否已按最新的 `film.json` 生成、每一帧有没有 `NaN`、画面有没有用到没定义的 beat。

### 看画面

开着 `npm run dev`，把一段动画的画面拍成一张联系表（每 2 秒一帧），并检查文字有没有出舞台、有没有压在别的文字上：

```bash
npx jim-learn-films frames basics/ohms-law                 # .cache/films/frames/basics-ohms-law.png
npx jim-learn-films frames basics/ohms-law --t 21,22.5 --w 960 --cols 2   # 放大看几帧
npx jim-learn-films frames basics/ohms-law --dark
```

逐帧看一遍，过关的标准：

- 旁白在讲的时候，画面不能空着超过 1.5 秒：讲到什么，画面上就要有它。
- 每一帧和下面那行字幕说的是同一件事；画面跟着词出现，不提前也不落后。
- 文字不压文字、不压线，不出舞台；底部留 3 个单位的边。
- 一屏一个重点，元素不超过 6～8 个；舞台左右都用上，不挤在中间一小块。
- 浅色和深色都看一遍（`--dark`）。

## 示意图

每节课在章节页上是一张卡片，配一张图，画在 `src/art/<章 id>.tsx`，按课的 slug 登记。漏画了 `src/tests/art.test.ts` 会报。

放哪、怎么画、用哪些零件，各门课一样，见 jim-learn 的[示意图](https://github.com/linjiejim/jim-learn/blob/main/docs/kit.md#示意图)。零件从 `jim-learn/kit/art` 引；这门课自己的在 `src/art/parts/`。这门课另外几条：

- 电路用 `src/lab/schematic.tsx` 的真实符号，放在 `<Circuit>` 里，线头要接上端子；电流用 `<Flow>` 画成蓝点，越密越大。
- 电压橙、电流蓝、功率红，和正文一样（`src/lab/colors.ts`）。极性、引脚、时序沿、数值对着正文核一遍。
- 要写字就用 `<Say zh en>`，英文页不能出现中文；符号、数字和单位不用配对。
- 从具体文件引零件（`@/lab/schematic`），不从 `@/lab` 引，不然章节页会把整个实验工具包一起下载。

## 拆板子

「拆板子」一栏的每节课拆一块真实的开源开发板，课文在 `src/content/boards/`，组件在 `src/widgets/boards/<板子>/`，共用的零件在 `src/widgets/boards/kit.tsx`：

| 组件 | 用途 |
| --- | --- |
| `<BoardMap>` | 开头的整板框图。每块是一个按钮，点了跳到那一节；读完的块打勾（存在本机） |
| `<BlockWalk>` + `<Layer tags>` | 一块的简化原理图，按「下一步」逐步讲。每一步列出要点亮的 `tags`，其余部分变淡；走到最后一步，框图上这一块打勾。手机上图会自动平移到亮的部分 |
| `<Predict>` | 读这一块之前先回答的问题（一个标着「先猜一猜」的 `<Quiz>`） |
| `<Concept to="课程 key">` | 说明文字里的概念，点开是那一课的小卡片（标题、一句话、链接），不离开这一页 |
| `<SourceRef href>` | 到官方原理图上的哪一区、哪几个位号找到同一块 |

每一块按同样的顺序写：`<Predict>` → `<BlockWalk>` → 有的话再放一个能动手的实验 → `<SourceRef>`。

- 电路图自己按功能块重画、简化，不裁原图。事实（连接、取值）以官方原理图为准，写进组件开头的坐标注释。
- 原图有署名或相同方式共享要求的（如 Arduino 的 CC BY-SA 4.0），在课末用 `<Note title="图从哪来">` 写明出处和许可。
- 一块的图尽量不超过 560 宽；`BlockWalk` 在手机上会平移，自带实验的图最好 380 宽以内（`minScale` 可到 0.82），整张能放进手机屏幕。

### 立体板子

`<BoardMap>` 可以带一块立体的真板子（`solid` 属性），标题栏多一个「平面 / 立体」切换。立体图里：点下面一块，相机飞过去，这一块之外的元件变成半透明，相关的走线亮起来，光点从电的入口沿着真实的铜线往外跑；点元件，下面说它是干什么的。Uno 的 ON 灯常亮、L 灯照 Blink 亮一秒灭一秒，看串口那一块时 TX、RX 跟着闪。

一块板子由这几样拼起来（照 `src/widgets/boards/uno/` 写）：

| 文件 | 内容 |
| --- | --- |
| `board3d.json` | 板子的数据：外形、安装孔、每个元件的位号、封装、坐标、角度，焊盘、走线、过孔、铺铜、丝印，毫米，板子坐标。由 `scripts/boards/` 里的脚本从厂家的设计文件生成，不手写 |
| `Solid.tsx` | 懒加载的一整块：`BoardLook`（板子的颜色 `FINISH`、每种封装长什么样 `PartLook`、哪几颗灯怎么亮），默认导出渲染 `<BoardTour>`（场景、下面的按钮和说明） |
| `solid-copy.ts` | 只被 `Solid.tsx` 引用，跟着它一起按需下载：每一块要显示的元件、要点亮的网络（以及电从哪个元件进来）、标注；每一块的说明、每个元件的名字和作用，中英文 |
| `Map.tsx` | `lazySolid(() => import("./Solid"))` 作为 `solid` 交给 `<BoardMap>`：课程本身只多一个切换，导览的文字也不跟着课程下载 |

- 鼠标停在元件上会显示位号和名字，点了下面说它的作用；LED 的光晕点不中，点到的是灯本身或它下面的东西。
- 封装的样子（`src/widgets/boards/three/parts.ts`）按数据手册的尺寸搭：芯片、阻容、LED、电解电容、排针排母、USB、DC 插座、按键、晶振……不够用就在自己板子的目录里写 `custom` 零件，用同一个文件导出的 `plastic`、`metal`、`box`、`marked`。
- 有网络名的板图（EAGLE、KiCad）用 `nets` 点亮真实铜线，`from` 写这条网络由哪个元件供电或驱动；拿不到铜线的板子用 `links`，画成板子上方的弧线，一看就不是铜线本身。
- 板子和元件用实物的颜色（`palette.ts`，每行带 `design-allow`），这是被教的内容本身；高亮的铜线、标注照旧用主题色。
- 文字只写查得到的事实：元件的作用以原理图、数据手册和这一课的正文为准，查不到的元件就不写卡片，点了只显示位号。
- 原始设计文件放在不进仓库的 `.cache/board-sources/`，只把提取出来的数据提交；许可写进课末的「图从哪来」。

## 多语言

中文在根路径（`/learn/basics/ohms-law`），英文在 `/en/` 下（`/en/learn/basics/ohms-law`），已发布的链接永远不变。语言的清单和前缀是 jim-learn/kit 的（`src/i18n/locale.ts` 转出），「是否发布」在 `src/site/site.config.ts` 的 `published`：没发布的语言在开发服务器上照样能打开 `/en/…`，但打包不生成它的页面、sitemap 不列、侧栏不出现语言切换，线上的 `/en/…` 落到 404。

文字分四处放，每处都是「中文为主，英文按同样的键对上」，缺了英文就显示中文：

| 什么 | 放在哪 |
| --- | --- |
| 课文 | `src/content/<章>/<课>.mdx` 旁边的 `<课>.en.mdx`：同样的 import、组件和小节，只译文字 |
| 课名、章名、阶段名、摘要 | `src/curriculum/curriculum.en.ts`，按 id 对上 `curriculum.ts` |
| 外壳、课程页、实验外框、动画播放器、账号的话 | jim-learn/kit 自带中英文；本课和它不同的几处（搜索框、术语表的例子、页面描述）在 `src/site/text.ts` |
| 本课自己的话（工具箱、符号速查、首页、电路图和立体视图） | `src/i18n/site.ts`，`en` 的类型从 `zh` 推出，少一个键就编译不过 |
| 交互组件里的话 | 组件文件里的 `COPY = { zh: {…}, en: {…} }`，用 `useCopy(COPY)` 读 |

写组件时，界面上看得见的字都从 `COPY` 里取，不在 JSX 里直接写中文：

```tsx
const COPY = {
  zh: { title: "欧姆定律实验台", series: (r: string) => `这只 ${r} 电阻的伏安特性` },
  en: { title: "Ohm's law bench", series: (r: string) => `I–V line of this ${r} resistor` },
}

export function OhmsLawLab() {
  const t = useCopy(COPY)
  return <Lab title={t.title}>…</Lab>
}
```

- 带数值的句子写成函数；句子里夹着公式或别的组件，写成返回 React 节点的函数。
- 还没译的组件可以先只写 `zh`（`en` 可省），英文页上显示中文。一节课有了 `.en.mdx`，`lessons.test.tsx` 就会用英文渲染它，滑块拉到两头、按钮都点一遍，页面上出现任何汉字都会失败：这一课用到的组件都得先有英文。
- 课文里的站内链接照写 `/learn/…`，英文页会自动加上 `/en`。
- 动画讲解目前只有中文配音，英文页不显示。
- 英文用美式拼写，句子短而具体，和中文的语气一致；术语用 `src/site/glossary-data.ts` 里的 `en`。

## 设计守则（有自动检查）

本站用 jim-uiux 设计系统，见 `docs/DESIGN.md`。写组件时：

- 不写色值：不用 hex、`rgb()`、`bg-white`、`text-gray-500` 这类。只用语义类名（`text-foreground`、`text-muted-foreground`、`text-faint-foreground`、`bg-background`、`bg-sunken`、`bg-muted`、`border`）和上面的颜色变量。
- 字号只用 `text-caption`（12）、`text-small`（13）、`text-body`（14）、`text-heading`（16）。不写 `text-[11px]`、`text-xs`。SVG 里的文字用 `<Label>`（最小 12）。
- 字重只用 400、500、600（`font-medium`、`font-semibold`）。
- 不用阴影，不在 `<Lab>` 里套卡片，不用 emoji（图标用 `lucide-react`）。
- 组件内部要并排布局时，用容器查询而不是窗口断点：`@xl:grid-cols-2`、`@md:flex-row`（`<Lab>` 本身是容器）。手机上（约 310 px 宽）必须自动堆叠成一列。
- 数字加 `tabular` 类。

## 提交前检查

```bash
npx tsc --noEmit
npx vitest run src/tests/lessons.test.tsx -t "<章 id>/"
npx vitest run src/tests/art.test.ts
npx vitest run src/tests/design
```

第二条会渲染这一章的每节课，把每个滑块拖到两端、每个开关和按钮点一遍，检查有没有报错和 `NaN`。第三条检查每节课都有示意图。四条都要通过。
