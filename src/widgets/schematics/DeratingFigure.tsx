import { useCopy } from "@/i18n/react"
import { Plot, trace } from "@/lab"

/*
 * Static figure: how much heat the teaching LDO (OW1117-3.3, θJA = 90 °C/W) may dissipate
 * at each ambient temperature, P = (TJ − TA) / θJA, for TJ = 125 °C (recommended) and 150 °C (absolute maximum).
 */
const THETA = 90
const allowed = (tjMax: number) => (ta: number) => Math.max(0, (tjMax - ta) / THETA)

const COPY = {
  zh: {
    x: "环境温度 TA (°C)",
    y: "允许的发热 (W)",
    rec: "结温不超过 125 °C（推荐）",
    abs: "结温不超过 150 °C（极限）",
    marker: "40 °C 时约 0.94 W",
    aria: "降额曲线：环境温度越高，稳压器允许的发热越小，按推荐结温 125 °C 计，25 °C 时约 1.1 W，125 °C 时降到 0",
  },
  en: {
    x: "Ambient temperature TA (°C)",
    y: "Allowed dissipation (W)",
    rec: "Junction at most 125 °C (recommended)",
    abs: "Junction at most 150 °C (absolute max)",
    marker: "0.94 W at 40 °C",
    aria: "Derating curve: the hotter the ambient, the less heat the regulator may dissipate. For the recommended 125 °C junction limit, about 1.1 W at 25 °C, falling to 0 at 125 °C",
  },
}

export function DeratingFigure() {
  const t = useCopy(COPY)
  return (
    <Plot
      height={220}
      x={{ min: -40, max: 150, label: t.x }}
      y={{ min: 0, max: 2.2, label: t.y }}
      series={[
        { fn: allowed(125), label: t.rec, color: trace.power },
        { fn: allowed(150), label: t.abs, color: trace.ref, dashed: true },
      ]}
      markers={[{ x: 40, y: allowed(125)(40), label: t.marker, color: trace.power }]}
      ariaLabel={t.aria}
    />
  )
}
