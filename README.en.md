# Ohmwork

An interactive electronics course. Every idea comes with a small experiment you can drag, tune and watch move. It runs from voltage and current to sensors, radio and PCB design. Beginners can go in order; people who already build things can jump back to a chapter.

![The Ohmwork home page: drag the voltage slider and the current, Ohm's law and the I–V line change together](docs/images/home-desktop-en.png)

**Try it: <https://ohmwork.linjiejim.com/en>** · [Releases](https://github.com/linjiejim/ohmwork/releases) · [中文说明](README.md)

## Why

Learning circuits usually means one of two kinds of material:

- **Textbooks**: the pictures are static. "Voltage is like water pressure, current like the flow" reads fine, but it doesn't tell you what the other two quantities do when you change one.
- **Simulators**: accurate, but you have to learn netlists, models and waveform viewers before you learn circuits.

The gap between them is where you want to nudge something and see what happens, without first becoming an engineer. Ohmwork tries to fill it. Every concept has a model you can play with: drag the voltage and the current, the formula and the I–V curve move together; RC filters come with a response curve you can retune; timing comes with waveforms you can line up. The schematics are drawn in SVG and the math is set with KaTeX, so everything stays sharp at any size.

## What a lesson looks like

- **Live simulations**: sliders, switches and waveforms update the whole lesson at once. No screenshots, no embedded videos.
- **Computed, not drawn**: every number on a picture comes from the formula in the component.
- **About ten minutes each**: level and reading time are in the table of contents.
- **Teardowns**: real open-source boards (Arduino Uno, Raspberry Pi Pico, ESP32-DevKitC) read block by block: predict first, then walk the schematic step by step, try the circuit, and find the same block on the official schematic.
- **Works on a phone**: the controls dock under the picture so you can drag and watch on one screen.
- Each lesson also opens with a short narrated animation. The narration is in Chinese for now, so it's hidden on the English pages.

No account needed: progress stays in your browser. Signing in is optional and syncs it across devices, through the account center shared by Jim's courses ([jim-learn](https://github.com/linjiejim/jim-learn)).

## Contents

Five parts, 13 chapters and 57 lessons, listed in `src/curriculum/curriculum.ts`:

1. **Circuit basics**: electricity basics, basic components, AC and signals
2. **Semiconductors and analog**: semiconductor devices, analog circuits, power supplies
3. **Digital, microcontrollers and sensors**: digital circuits, microcontrollers and buses, sensors
4. **Wireless and real design**: RF and wireless, reading schematics, circuit and PCB design
5. **Teardowns**: open-source development boards

Plus three reference pages: a toolbox of everyday calculators, a schematic symbol guide and a glossary. ⌘K searches everything, in either language.

## Run it

```bash
npm install
npm run dev           # http://localhost:5273 (English under /en), local only
npm run dev:account   # the same, plus a local account center to try sign-in and progress sync
```

`dev:account` runs `jim-learn-account` from [jim-learn](https://github.com/linjiejim/jim-learn) on Node 22's built-in SQLite; its data lives in `.account.sqlite`.

```bash
npm run build      # type check + bundle to dist/
npm test           # lesson smoke tests (both languages), design guards, account and sync tests
```

How lessons and widgets are written, including translations: [`docs/AUTHORING.md`](docs/AUTHORING.md) (in Chinese).

Built with Vite, React 19, TypeScript, Tailwind CSS v4, MDX and KaTeX.

## License

[MIT](LICENSE), including the lesson text and drawings. The exception is teardown drawings adapted from someone else's schematic: they keep that schematic's license, stated at the end of each lesson (the Arduino Uno lesson is CC BY-SA 4.0).
