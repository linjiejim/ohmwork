<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/cover-zh-dark.png">
  <img alt="Ohmwork：动手拨一拨，电路就看懂了。右边是课里能拖着转的立体 Arduino Uno" src="docs/images/cover-zh-light.png">
</picture>

交互式电子电路课：每个概念配一个能拖、能调的小实验。64 节课，从欧姆定律讲到电机、射频和 PCB 设计，最后拆三块真实的开源开发板。不用注册，手机上也能学。

**[开始学 →](https://ohmwork.linjiejim.com)** · [English](README.en.md)

- **能拖的实验**：改一个参数，算式、曲线、波形一起变
- **一分钟动画讲解**，每节课配几道小题
- **立体视图**：天线方向图、电磁波、整块开发板，拖着转
- **随手查**：12 个计算器、符号速查、术语表
- **电路台**：说一句想要什么电路，助教画出原理图；点元件看它连着谁，一步步看电流怎么走。不用 key 也有 15 张常用电路可看
- **AI 助教**：选中一句话就能问，也可以先划线记下、之后一起问。用你自己的 DeepSeek key：它加密存在你的浏览器里，提问直接发给 DeepSeek，不经过本站

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/demo-zh-dark.gif">
    <img alt="用正弦波拼出方波：谐波滑块从 1 拖到 25，合成波形一步步逼近方波，频谱里的柱子一根根亮起来" src="docs/images/demo-zh-light.gif" width="600">
  </picture>
</p>

## 课程大纲

五个阶段、14 章、64 节课，点章节名直接打开：

| 阶段 | 讲什么 | 章节 |
| --- | --- | --- |
| **电路基础** | 电是什么，电路怎么算，常见元件怎么用 | [电的基础](https://ohmwork.linjiejim.com/learn/basics) · [基本元件](https://ohmwork.linjiejim.com/learn/components) · [交流与信号](https://ohmwork.linjiejim.com/learn/ac-signals) |
| **半导体与模拟电路** | 开关、放大、稳压 | [半导体器件](https://ohmwork.linjiejim.com/learn/semiconductors) · [模拟电路](https://ohmwork.linjiejim.com/learn/analog) · [电源](https://ohmwork.linjiejim.com/learn/power) |
| **数字、传感器与电机** | 从 0 和 1 到一个能感知、也能动起来的系统 | [数字电路](https://ohmwork.linjiejim.com/learn/digital) · [单片机与通信接口](https://ohmwork.linjiejim.com/learn/mcu) · [传感器](https://ohmwork.linjiejim.com/learn/sensors) · [电机与驱动](https://ohmwork.linjiejim.com/learn/motors) |
| **无线与设计实战** | 射频入门，再画原理图、做板子 | [射频与无线](https://ohmwork.linjiejim.com/learn/rf) · [读懂原理图](https://ohmwork.linjiejim.com/learn/schematics) · [电路与 PCB 设计](https://ohmwork.linjiejim.com/learn/design) |
| **拆板子** | 真实的开源开发板，按功能一块一块读 | [Arduino Uno](https://ohmwork.linjiejim.com/learn/boards/arduino-uno) · [Raspberry Pi Pico](https://ohmwork.linjiejim.com/learn/boards/raspberry-pi-pico) · [ESP32-DevKitC](https://ohmwork.linjiejim.com/learn/boards/esp32-devkitc) |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/chapters-zh-dark.png">
  <img alt="首页的目录：每章一张卡片，一张示意图加一句话，鼠标指着的那张飘出这一章的关键词" src="docs/images/chapters-zh-light.png">
</picture>

首页先问一个问题，点一下就看到答案：

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-zh-dark.png">
  <img alt="Ohmwork 首页：这个小电阻，拿掉会怎样？5 V 电池、300 Ω 电阻和一颗亮着的红色 LED 连成一圈，电流 10 mA" src="docs/images/home-zh-light.png">
</picture>

## 反馈与讨论

学得怎么样、还想学什么、哪里讲错了，[来这里聊聊](https://github.com/linjiejim/ohmwork/discussions/32)，一句话也行。

## 更多课程

同一系列的其他交互式课程：

- **[Turnery](https://turnery.linjiejim.com/learn)** · 工业建模：讲概念、不绑定软件的 3D 工业建模课，每个概念配一个能亲手操作的 3D 场景，真实零件按特征树一步步重建。
- **[Headroom](https://headroom.linjiejim.com)** · 系统设计：用能拖、能调、数值真算的小模型，讲排队、缓存、重试、复制、分片。
- **[Descent](https://descent.linjiejim.com)** · AI 原理：从梯度下降讲到大模型和 Agent，亲手训练一个小语言模型，再把它拆开看。
- **[Whitespace](https://whitespace.linjiejim.com)** · 界面设计：把难看的界面一步步改好，间距、对齐、字号、颜色、交互和设计系统，每一步都能自己动手，读数当场量。

## 本地运行

```bash
npm install
npm run dev    # http://localhost:5273
```

[开发文档](docs/DEVELOPMENT.md) · [课程编写规范](docs/AUTHORING.md) · [设计](docs/DESIGN.md)

## 许可

[MIT](LICENSE)。拆板子里改绘自厂家设计的部分沿用原来的许可，写在各课末尾的「图从哪来」。
