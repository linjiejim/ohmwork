<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/cover-en-dark.png">
  <img alt="Ohmwork: nudge it, and the circuit makes sense. On the right, the 3D Arduino Uno from the course, which you can turn with a drag" src="docs/images/cover-en-light.png">
</picture>

An interactive electronics course: every idea comes with a small lab you can drag and tune. 64 lessons, from Ohm's law to motors, radio and PCB design, ending with three real open-source boards taken apart. No sign-up, and it works on a phone.

**[Start learning →](https://ohmwork.linjiejim.com/en)** · [中文](README.md)

- **Labs you can drag**: change one value and the formula, the curve and the waveform move together
- **Short quizzes** in every lesson, each answer explained
- **3D views**: antenna patterns, radio waves, whole development boards, turned with a drag
- **Reference**: 12 calculators, a symbol guide and a glossary
- **A circuit bench**: say what circuit you want and the tutor draws the schematic; press a part to see what it joins, and watch the current step by step. 15 common circuits are there without a key
- **An AI tutor**: select a sentence to ask about it, or mark passages and ask about them together later. It runs on your own DeepSeek key, kept encrypted in your browser and sent to DeepSeek only, never through this site

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/demo-en-dark.gif">
    <img alt="Building a square wave from sine waves: the harmonics slider dragged from 1 to 25, the sum closing in on the square wave and the bars lighting up one by one" src="docs/images/demo-en-light.gif" width="600">
  </picture>
</p>

## Course outline

Five stages, 14 chapters, 64 lessons. Each chapter name opens it:

| Stage | What it covers | Chapters |
| --- | --- | --- |
| **Circuit basics** | What electricity is, how to work out a circuit, the parts you meet everywhere | [Electricity basics](https://ohmwork.linjiejim.com/en/learn/basics) · [Basic components](https://ohmwork.linjiejim.com/en/learn/components) · [AC and signals](https://ohmwork.linjiejim.com/en/learn/ac-signals) |
| **Semiconductors and analog** | Switching, amplifying, regulating | [Semiconductor devices](https://ohmwork.linjiejim.com/en/learn/semiconductors) · [Analog circuits](https://ohmwork.linjiejim.com/en/learn/analog) · [Power supplies](https://ohmwork.linjiejim.com/en/learn/power) |
| **Digital, sensors and motors** | From 0 and 1 to a system that senses the world, and moves | [Digital circuits](https://ohmwork.linjiejim.com/en/learn/digital) · [Microcontrollers and buses](https://ohmwork.linjiejim.com/en/learn/mcu) · [Sensors](https://ohmwork.linjiejim.com/en/learn/sensors) · [Motors and drivers](https://ohmwork.linjiejim.com/en/learn/motors) |
| **Wireless and real design** | A first look at RF, then a schematic and a board of your own | [RF and wireless](https://ohmwork.linjiejim.com/en/learn/rf) · [Reading schematics](https://ohmwork.linjiejim.com/en/learn/schematics) · [Circuit and PCB design](https://ohmwork.linjiejim.com/en/learn/design) |
| **Teardowns** | Real open-source boards, read block by block | [Arduino Uno](https://ohmwork.linjiejim.com/en/learn/boards/arduino-uno) · [Raspberry Pi Pico](https://ohmwork.linjiejim.com/en/learn/boards/raspberry-pi-pico) · [ESP32-DevKitC](https://ohmwork.linjiejim.com/en/learn/boards/esp32-devkitc) |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/chapters-en-dark.png">
  <img alt="The contents on the home page: a card per chapter with a drawing and one sentence, the chapter's words drifting over the one being pointed at" src="docs/images/chapters-en-light.png">
</picture>

The home page opens with a question, and one press answers it:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-en-dark.png">
  <img alt="Ohmwork's home page: what if you take this resistor out? A 5 V battery, a 300 Ω resistor and a lit red LED in a loop, 10 mA flowing" src="docs/images/home-en-light.png">
</picture>

## Feedback

Tell us how it's going, what you'd like to learn next, or what we got wrong: [join the discussion](https://github.com/linjiejim/ohmwork/discussions/32). The post is in Chinese; replies in English are welcome.

## More courses

Other interactive courses in the same series:

- **[Turnery](https://turnery.linjiejim.com/en/learn)** · CAD modeling: modeling ideas that work in any software. Every concept comes with a 3D scene to try, and real parts are rebuilt step by step from their feature trees.
- **[Headroom](https://headroom.linjiejim.com)** · System design (Chinese for now): small models you can drag and tune, the numbers really computed, for queues, caches, retries, replication and sharding.
- **[Descent](https://descent.linjiejim.com)** · How AI works (Chinese for now): from gradient descent to large models and agents. Train a small language model yourself, then take it apart.
- **[Whitespace](https://whitespace.linjiejim.com)** · Interface design (Chinese for now): fix ugly screens one step at a time, with every number measured on the spot.

## Run it

```bash
npm install
npm run dev    # http://localhost:5273, English under /en
```

[Developer docs](docs/DEVELOPMENT.md) · [Authoring guide](docs/AUTHORING.md) · [Design](docs/DESIGN.md) (in Chinese)

## License

[MIT](LICENSE). Teardown material adapted from a manufacturer's design keeps its original terms, stated at the end of each lesson.
