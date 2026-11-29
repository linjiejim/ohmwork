import { BlockWalk, Concept, Layer } from "../kit"
import { Capacitor, Chip, Diode, Ground, Inductor, Junction, Port, Rail, Resistor, Wire, chipPins, trace, type ChipSpec } from "@/lab"
import { useCopy } from "@/i18n/react"

/*
 * Raspberry Pi Pico Rev3: VBUS → D1 → VSYS → U2 RT6150B buck-boost → 3V3. Canvas 560 × 320.
 *   VSYS row y 110: J1 VBUS port (40) → D1 70…130 → U2 VIN (276); junctions at 160 (C1 down to ground),
 *     195 (up to the VSYS header port at y 80), 240 (R2 down to EN)
 *   U2 box 290…410 × 90…250 (pitch 30, gaps): VIN (276, 110), EN (276, 170), PS (276, 230); LX1 (320, 76),
 *     LX2 (380, 76) straight up to L1, 320…380 at y 50; VOUT (424, 110), level with VIN; GND (350, 264)
 *   EN: R2 (240, 110…170), labels left; (240, 170) → EN, and down to the 3V3_EN port at (240, 196), label left
 *   PS row y 230: GPIO23 port (150) → PS (276); junction 215, R8 215 × 230…290 to ground, labels left
 *   3V3: VOUT → (520, 110) rail; junction 460, C2 460 × 110…170 to ground, labels right
 */
const U2: ChipSpec = { x: 350, y: 170, w: 120, h: 160, left: ["VIN", "", "EN", "", "PS"], top: ["LX1", "", "LX2"], right: ["VOUT", "", "", "", ""], bottom: ["GND"], pitch: 30 }

const COPY = {
  zh: {
    title: "电源：一颗升降压芯片",
    hint: "按「下一步」，从 USB 口一路读到 3V3，再看两个控制脚 EN 和 PS。",
    label:
      "Raspberry Pi Pico 电源电路：USB 的 VBUS 经肖特基二极管 D1 成为 VSYS，C1 滤波；VSYS 进升降压芯片 U2 RT6150B，L1 2.2 µH 接在 LX1、LX2 之间，输出 3V3 由 C2 滤波；EN 由 R2 上拉到 VSYS 并引出为 3V3_EN；PS 由 R8 下拉，接 GPIO23",
    vbus: "VBUS",
    vsys: "VSYS",
    en: "3V3_EN",
    gpio23: "GPIO23",
    steps: [
      {
        name: "全块",
        note: <>Pico 只有一条主电源 3V3：RP2040 和闪存都用 3.3 V，板上没有稳压的 5 V。USB 的 5 V 先过 D1 变成 VSYS，再由 U2 变成 3V3。</>,
      },
      {
        name: "D1 和 VSYS",
        note: (
          <>
            VBUS 先过 D1，一只<Concept to="semiconductors/diodes">肖特基二极管</Concept>，压降比普通硅二极管小。D1 后面这段叫 VSYS，排针 39 脚就是它：不插 USB 时，从这里接 1.8–5.5 V 的电池也能供电，D1 挡着，电不会倒流进 USB 口。C1 47 µF 是输入滤波。
          </>
        ),
      },
      {
        name: "升降压",
        note: (
          <>
            U2 RT6150B 是一颗升降压的<Concept to="power/switching-regulators">开关电源</Concept>芯片，L1 2.2 µH 是它的电感。VSYS 比 3.3 V 高，它降压；比 3.3 V 低，它升压。所以 VSYS 在 1.8–5.5 V 之间，输出都是 3.3 V。换成 <Concept to="power/linear-regulators">LDO</Concept> 做不到：LDO 只会降压，输入还得比输出高出一个压差。
          </>
        ),
      },
      {
        name: "3V3 输出",
        note: (
          <>
            RT6150B-33 是固定 3.3 V 输出的版本，反馈脚 FB 直接接在 VOUT 上（图上省略），C2 47 µF 滤波。这条 3V3 给 RP2040 和闪存，也引到排针 36 脚给外面的电路用，官方建议外接负载不超过 300 mA。别从这个脚往板子里灌电。
          </>
        ),
      },
      {
        name: "EN：整板开关",
        note: (
          <>
            U2 的 EN 由 R2 100 kΩ 上拉到 VSYS，平时一直开着。它也引到排针 37 脚，叫 3V3_EN：把它接地，U2 停下，3V3 没了，RP2040 也就断电了。想用电池时关掉整块板子，拉这一个脚就行。
          </>
        ),
      },
      {
        name: "PS：省电还是安静",
        note: (
          <>
            PS 脚选工作模式。R8 100 kΩ 把它拉低，默认是 PFM：负载轻时少开关几次，效率高，代价是输出的纹波大一点。RP2040 把 GPIO23 拉高，就换成固定频率的 <Concept to="digital/pwm">PWM</Concept>：纹波小，轻载时多耗一点电。负载重时它本来就工作在 PWM。想让 ADC 读数更稳，可以先把 GPIO23 拉高。
          </>
        ),
      },
    ],
  },
  en: {
    title: "Power: one buck-boost chip",
    hint: "Click “Next” to read from the USB port all the way to 3V3, then look at the two control pins, EN and PS.",
    label:
      "Raspberry Pi Pico power circuit: VBUS from USB becomes VSYS through Schottky diode D1, filtered by C1; VSYS goes into the buck-boost chip U2, an RT6150B, with L1 2.2 µH between LX1 and LX2, and the 3V3 output is filtered by C2; EN is pulled up to VSYS by R2 and brought out as 3V3_EN; PS is pulled down by R8 and connects to GPIO23",
    vbus: "VBUS",
    vsys: "VSYS",
    en: "3V3_EN",
    gpio23: "GPIO23",
    steps: [
      {
        name: "Whole block",
        note: <>The Pico has just one main supply, 3V3: the RP2040 and the flash both run on 3.3 V, and the board has no regulated 5 V. USB's 5 V first passes D1 to become VSYS, then U2 turns that into 3V3.</>,
      },
      {
        name: "D1 and VSYS",
        note: (
          <>
            VBUS first passes D1, a <Concept to="semiconductors/diodes">Schottky diode</Concept>, which drops less voltage than an ordinary silicon diode. The stretch after D1 is called VSYS, and it's pin 39 on the header: with USB unplugged, a 1.8–5.5 V battery connected here can power the board, and D1 keeps current from flowing back into the USB port. C1, 47 µF, is the input filter.
          </>
        ),
      },
      {
        name: "Buck-boost",
        note: (
          <>
            U2, an RT6150B, is a buck-boost <Concept to="power/switching-regulators">switching regulator</Concept> chip, and L1, 2.2 µH, is its inductor. When VSYS is above 3.3 V, it steps down; when VSYS is below 3.3 V, it steps up. So for VSYS anywhere in 1.8–5.5 V, the output is 3.3 V. An <Concept to="power/linear-regulators">LDO</Concept> couldn't do this: an LDO only steps down, and its input has to be higher than its output by the dropout voltage.
          </>
        ),
      },
      {
        name: "The 3V3 output",
        note: (
          <>
            The RT6150B-33 is the fixed 3.3 V version: its feedback pin, FB, connects straight to VOUT (left out of the drawing), and C2, 47 µF, filters the output. This 3V3 feeds the RP2040 and the flash, and also goes to pin 36 on the header for outside circuits; the official advice is to keep external loads under 300 mA. Don't feed power into the board through this pin.
          </>
        ),
      },
      {
        name: "EN: the board's on/off switch",
        note: (
          <>
            U2's EN is pulled up to VSYS by R2, 100 kΩ, so normally it's always on. It also goes to pin 37 on the header as 3V3_EN: tie it to ground and U2 stops, 3V3 goes away, and the RP2040 loses power with it. To switch off the whole board while it runs on a battery, pulling this one pin is all it takes.
          </>
        ),
      },
      {
        name: "PS: efficient or quiet",
        note: (
          <>
            The PS pin selects the operating mode. R8, 100 kΩ, pulls it low, so the default is PFM: at light load it switches less often, which is more efficient, at the cost of a little more ripple on the output. When the RP2040 pulls GPIO23 high, U2 changes to fixed-frequency <Concept to="digital/pwm">PWM</Concept>: less ripple, and a little more power used at light load. Under heavy load it runs in PWM anyway. For steadier ADC readings, pull GPIO23 high first.
          </>
        ),
      },
    ],
  },
}

const TAGS: string[][] = [[], ["vsys"], ["buck"], ["buck", "out"], ["en", "buck"], ["ps", "buck"]]

export function PicoPowerWalk() {
  const t = useCopy(COPY)
  const u2 = chipPins(U2)
  const steps = t.steps.map((s, i) => ({ ...s, tags: TAGS[i] }))
  return (
    <BlockWalk board="raspberry-pi-pico" id="power" title={t.title} hint={t.hint} width={560} height={320} label={t.label} steps={steps}>
      {/* ---------- VBUS → D1 → VSYS ---------- */}
      <Layer tags={["vsys"]}>
        <Port x={40} y={110} label={t.vbus} side="top" />
        <Wire points={[[40, 110], [70, 110]]} />
        <Diode x={100} y={110} variant="schottky" label="D1" value="MBR120" />
        <Wire points={[[130, 110], [195, 110]]} />
        <Junction x={160} y={110} />
        <Capacitor x={160} y={140} rot={90} label="C1" value="47 µF" labelSide="left" />
        <Ground x={160} y={170} />
        <Junction x={195} y={110} />
        <Wire points={[[195, 110], [195, 80]]} />
        <Port x={195} y={80} label={t.vsys} side="top" />
      </Layer>

      {/* ---------- VSYS on to U2, R2 hangs from it ---------- */}
      <Layer tags={["vsys", "buck", "en"]}>
        <Wire points={[[195, 110], u2.VIN]} />
        <Junction x={240} y={110} />
      </Layer>

      {/* ---------- U2 RT6150B and L1 ---------- */}
      <Layer tags={["buck"]}>
        <Chip {...U2} label="U2" sub="RT6150B" />
        <Wire points={[u2.LX1, [320, 50]]} />
        <Wire points={[u2.LX2, [380, 50]]} />
        <Inductor x={350} y={50} label="L1" value="2.2 µH" />
        <Ground x={u2.GND[0]} y={u2.GND[1]} />
      </Layer>

      {/* ---------- 3V3 ---------- */}
      <Layer tags={["out"]}>
        <Wire points={[u2.VOUT, [520, 110]]} />
        <Junction x={460} y={110} />
        <Capacitor x={460} y={140} rot={90} label="C2" value="47 µF" />
        <Ground x={460} y={170} />
        <Rail x={520} y={110} label="3V3" color={trace.voltage} />
      </Layer>

      {/* ---------- EN: R2 pull-up, 3V3_EN on the header ---------- */}
      <Layer tags={["en"]}>
        <Resistor x={240} y={140} rot={90} label="R2" value="100 kΩ" labelSide="left" />
        <Wire points={[[240, 170], u2.EN]} />
        <Junction x={240} y={170} />
        <Wire points={[[240, 170], [240, 196]]} />
        <Port x={240} y={196} label={t.en} side="left" />
      </Layer>

      {/* ---------- PS: R8 pull-down, GPIO23 ---------- */}
      <Layer tags={["ps"]}>
        <Port x={150} y={230} label={t.gpio23} side="left" />
        <Wire points={[[150, 230], u2.PS]} />
        <Junction x={215} y={230} />
        <Resistor x={215} y={260} rot={90} label="R8" value="100 kΩ" labelSide="left" />
        <Ground x={215} y={290} />
      </Layer>
    </BlockWalk>
  )
}
