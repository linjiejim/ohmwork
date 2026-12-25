import type { CourseOptions } from "jim-learn/kit"

/*
 * Which questions are about drawing a circuit, and what to offer on 电路台 (src/course.ts → tutor.think, tutor.suggest).
 *
 * A small model gets about one circuit in six wrong when it answers at once, and one in twenty-five when it thinks
 * first (docs/CIRCUIT.md), so 深入思考 is on for these. Everything else stays quick.
 */
type Tutor = NonNullable<CourseOptions["tutor"]>
type Asking = Parameters<NonNullable<Tutor["think"]>["when"]>[0]

/** Where 电路台 lives. */
export const BENCH_PATH = "/circuits"

const DRAW = /(^|[^动漫])画(?!面)|原理图|电路图|怎么接|如何接|接线|接法|怎么连|设计.{0,16}(电路|电源|板)|(做|搭)(一)?个.{0,16}(电路|电源|灯|开关|放大)|schematic|circuit diagram|\bdraw\b|\bwir(e|ing)\b|hook(ed)? up|design.{0,40}(circuit|board|supply)/i
const EDIT = /加|换|改|去掉|删|并联|串联|\b(add|change|replace|remove|swap|use)\b|instead/i

export const isDrawing = ({ text, path, previous }: Pick<Asking, "text" | "path" | "previous">) => path === BENCH_PATH || DRAW.test(text) || (EDIT.test(text) && previous?.includes("```circuit") === true)

export const thinkToDraw: Tutor["think"] = {
  when: isDrawing,
  note: { zh: "画电路建议开着，更准，要多等一会儿", en: "Better for circuits, a bit slower" },
}

const BENCH = {
  zh: [
    { label: "单片机控制继电器", prompt: "单片机怎么控制一个 5 V 继电器？" },
    { label: "温度高了就响", prompt: "做一个温度高了蜂鸣器就响的电路，5 V 供电，不用单片机。" },
    { label: "讲讲打开的这张", prompt: "把我现在打开的这张电路，按电流的走向讲一遍。" },
  ],
  en: [
    { label: "A pin drives a relay", prompt: "How does a microcontroller pin control a 5 V relay?" },
    { label: "Buzz when it's hot", prompt: "Make a circuit that sounds a buzzer when it gets hot, from 5 V, without a microcontroller." },
    { label: "Explain the open one", prompt: "Explain the circuit I have open, following the current." },
  ],
}
export const suggestCircuits: Tutor["suggest"] = (page, locale) => (page.path === BENCH_PATH ? BENCH[locale] : undefined)
