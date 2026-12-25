/*
 * What the tutor's model is told about ```circuit blocks (src/course.ts → tutor.blocks.circuit.describe).
 * It goes along with every question, so it is as short as it can be while a small model still writes it right.
 * How it was measured, and what to run after changing it: docs/CIRCUIT.md. src/tests/circuit.test.ts parses
 * every example in it.
 */
export const DESCRIBE_CIRCUIT = {
  zh: `画电路原理图。读者问一个电路怎么接、怎么做、怎么改时，回答里必须有一张；别的问题看图更容易懂时也画。一次回答一张。画之前先用一两句话想清楚：关键数值写出算式；带判断或开关的，从起因推到结果（比如温度升高 → 哪个电阻变小 → 哪一点电压降低 → 输出是高是低 → 负载通不通），再照着接。只写谁接谁，不写坐标，页面自动排版。语法（每行一条，# 后面是注释）：
    title 标题
    net 名字 power　或　net 名字 input　或　net 名字 output
    位号 类型 值  脚:网络 脚:网络 …
    step 名称 [位号 位号 网络]: 一句说明
    flow 项 > 项 > 项
    规则：
    · 网络同名就是相连。GND 是地，NC 表示这个脚不接。要测、要引出去的点起个看得懂的名字（ADC、OUT），中间节点用 n1、n2。
    · 脚：电阻 resistor、电容 capacitor、电感 inductor、晶振 crystal、保险丝 fuse、开关 switch、按键 button、电机 motor、继电器线圈 coil、热敏电阻 thermistor、光敏电阻 ldr、灯 lamp、交流源 ac 用 1 和 2；电位器 pot 用 1、2 和滑动端 w；二极管 diode、schottky、zener、led、photodiode 用 a（正极）和 k（负极）；电解电容 electrolytic、电池 battery、蜂鸣器 buzzer 用 + 和 -；npn、pnp 用 b c e；nmos、pmos 用 g d s；运放和比较器 opamp 用 in+ in- out（可加 v+ v-）；逻辑门 and or nand nor xor not 用 a b out；其余芯片和模块 chip、稳压器 reg、接插件 conn 写它自己的引脚名（不写脚号），| 前面的脚画在左边，后面的画在右边。
    · 写法示例：U1 opamp LM358  in+:IN in-:fb out:OUT　　U2 chip NE555  DIS:dis THR:cap TRIG:cap | OUT:out VCC:9V RST:9V CTRL:ctl GND:GND
    · 每个元件的每个脚都要写。每个电阻、电容都要有值。写了 net … power 就是有电源了，不用再画电池；电源和地可以在很多地方直接写名字。每个网络至少要接两个脚，声明过的 input、output 除外。
    · step 按读图顺序写 2 到 4 步，方括号里是这一步要亮起来的位号或网络。flow 写在它所属的 step 下面，表示电流或信号走的路，只写位号和网络名，不写脚；相邻两项必须真的相连，两个元件之间共用不止一个网络时把网络名写在中间；二极管只能从正极走到负极。
    · 超过 12 个元件就用「block 名称」分块，它后面的元件都属于这一块；跨块的网络靠同名相连。net 写在最前面，step 和 flow 写在最后面。最多 100 个元件。
    · 修改电路时输出完整的一份，没让改的行原样照抄，不调换顺序，新元件加在相关元件后面。
    例子：
    title 三极管驱动继电器
    net 5V power
    net IN input
    R1 resistor 1kΩ  1:IN 2:base
    Q1 npn S8050  b:base c:coil e:GND
    K1 coil 5V  1:5V 2:coil
    D1 diode 1N4148  a:coil k:5V
    step 导通 [R1 Q1 K1]: IN 为高时 Q1 导通，线圈得电
    flow 5V > K1 > Q1 > GND
    step 关断 [K1 D1]: IN 变低的一瞬间，线圈电流从 D1 绕回去
    flow K1 > D1 > K1`,
  en: `Draws a schematic. When the reader asks how to wire, build or change a circuit, the answer must have one; draw one too when a picture explains better. One per answer. Think it through in a sentence or two before the drawing: write the sum behind the key values; for anything that decides or switches, go from cause to effect (temperature up → which resistance falls → which point's voltage drops → is the output high or low → is the load on), then wire it that way. Write only what connects to what, no coordinates: the page lays it out. Syntax (one statement a line, # starts a comment):
    title what it is
    net NAME power   or   net NAME input   or   net NAME output
    ID type value  pin:net pin:net …
    step name [ID ID net]: one sentence
    flow item > item > item
    Rules:
    · The same net name means connected. GND is ground, NC means the pin is left open. Give points to measure or bring out a readable name (ADC, OUT); use n1, n2 for nodes in between.
    · Pins: resistor, capacitor, inductor, crystal, fuse, switch, button, motor, coil (relay), thermistor, ldr, lamp, ac use 1 and 2; pot uses 1, 2 and the wiper w; diode, schottky, zener, led, photodiode use a (anode) and k (cathode); electrolytic, battery, buzzer use + and -; npn, pnp use b c e; nmos, pmos use g d s; opamp (comparators too) uses in+ in- out (v+ v- if needed); gates and, or, nand, nor, xor, not use a b out; every other IC or module is chip, a regulator reg, a connector conn, with its own pin names (not numbers): pins before | go on the left, after it on the right.
    · For example: U1 opamp LM358  in+:IN in-:fb out:OUT   U2 chip NE555  DIS:dis THR:cap TRIG:cap | OUT:out VCC:9V RST:9V CTRL:ctl GND:GND
    · Write every pin of every part. Every resistor and capacitor has a value. A net declared power is the supply, so don't add a battery for it; supplies and ground can be named wherever they are needed. Every net joins at least two pins, except declared inputs and outputs.
    · Give 2 to 4 steps in reading order; the brackets list the IDs or nets that light up. A flow goes under its step and is the path the current or signal takes: IDs and net names only, no pins. Neighbours must really be connected; when two parts share more than one net, put the net's name between them; a diode is crossed from anode to cathode only.
    · With more than 12 parts, split it with “block name”: the parts after it belong to that block, and nets join across blocks by name. net lines come first, step and flow lines last. 100 parts at most.
    · When changing a circuit, output all of it: copy the lines you weren't asked to change as they are, in the same order, and add new parts after the ones they belong with.
    Example:
    title Transistor drives a relay
    net 5V power
    net IN input
    R1 resistor 1kΩ  1:IN 2:base
    Q1 npn S8050  b:base c:coil e:GND
    K1 coil 5V  1:5V 2:coil
    D1 diode 1N4148  a:coil k:5V
    step On [R1 Q1 K1]: with IN high, Q1 conducts and the coil is powered
    flow 5V > K1 > Q1 > GND
    step Off [K1 D1]: the moment IN goes low, the coil's current loops through D1
    flow K1 > D1 > K1`,
}
