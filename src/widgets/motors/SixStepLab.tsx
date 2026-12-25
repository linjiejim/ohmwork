import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Lab, LabControls, LabNote, LabReadouts, LabStage, Label, PlayButton, Plot, Readout, Schematic, SliderField, Timing, percent, trace, useFrame, usePlayback } from "@/lab"
import { PHASES, STEPS, averageTorque, halls, sector, torque } from "./brushless"

const INITIAL = { deg: 60, late: 0 }
const PHASE_COLOR = [trace.current, trace.good, trace.fourth]

const COPY = {
  zh: {
    title: "六步换相",
    hint: "拖动转子，看三只霍尔怎么变、哪两相通电。再把换相时机推迟或提前，看转矩丢多少。",
    circuit: "无刷电机示意图：三相线圈在外，磁铁转子在内。亮着的两相在通电，第三相悬空",
    angle: "转子角度",
    late: "换相时机",
    onTime: "正好",
    behind: (d: string) => `晚 ${d}°`,
    ahead: (d: string) => `早 ${d}°`,
    hall: "霍尔",
    code: "霍尔码",
    path: "电流路径",
    float: "悬空",
    now: "此刻转矩",
    average: "平均转矩",
    aria: "一圈里的转矩，虚线是换相正好时的转矩",
    x: "转子角度 (°)",
    y: "转矩 (%)",
    torque: "转矩",
    good: (path: string, off: string) => `电流走 ${path}，${off} 相悬空。这两相正处在反电动势的平顶上，转矩最足。再转 60° 以内，霍尔就会变一位，换成下一种接法。`,
    off: (avg: string) => `换相的时机不对，通电的那一相已经离开了平顶，每 60° 塌下去一块。平均转矩只剩 ${avg}，电流却没少，多出来的变成热。转起来会抖、会叫。`,
    wrong: "时机差了 90°，拉力有一半时间在往回拽，平均下来是零：电机原地哆嗦，转不起来。",
  },
  en: {
    title: "Six-step commutation",
    hint: "Turn the rotor and watch the three Hall sensors change and which two phases are on. Then switch late or early and see how much torque is lost.",
    circuit: "A brushless motor in outline: three phase coils outside, a magnet rotor inside. The two lit phases carry current, the third floats",
    angle: "Rotor angle",
    late: "Commutation",
    onTime: "On time",
    behind: (d: string) => `${d}° late`,
    ahead: (d: string) => `${d}° early`,
    hall: "Hall",
    code: "Hall code",
    path: "Current path",
    float: "Floating",
    now: "Torque now",
    average: "Average torque",
    aria: "Torque over one turn; the dashed line is the torque with commutation on time",
    x: "Rotor angle (°)",
    y: "Torque (%)",
    torque: "Torque",
    good: (path: string, off: string) => `Current runs ${path} and phase ${off} floats. The two driven phases are on the flat tops of their back-EMF, so the torque is full. Within the next 60° one Hall bit changes and the next pattern takes over.`,
    off: (avg: string) => `The switching comes at the wrong moment: one driven phase has left its flat top, and the torque caves in every 60°. The average is down to ${avg} while the current is just as high; the rest is heat. The motor runs rough and noisy.`,
    wrong: "A quarter turn off, it pulls backward half the time and the average is zero: the motor shivers on the spot and never starts.",
  },
}

/** The rotor's position decides which two of three phases carry current; get the moment wrong and the torque goes. */
export function SixStepLab() {
  const t = useCopy(COPY)
  const [deg, setDeg] = React.useState(INITIAL.deg)
  const [late, setLate] = React.useState(INITIAL.late)
  const playback = usePlayback(false)
  useFrame((dt) => setDeg((d) => (d + 50 * dt) % 360), playback.playing)

  const k = sector(deg - late)
  const legs = STEPS[k]
  const plus = PHASES[legs.indexOf(1)]
  const minus = PHASES[legs.indexOf(-1)]
  const idle = PHASES[legs.indexOf(0)]
  const code = halls(deg)
  const avg = averageTorque(late)
  const path = `${plus} → ${minus}`

  // one column per 60°, starting where the first pattern does (30°)
  const columns = [0, 1, 2, 3, 4, 5]
  const level = (v: number) => (v === 1 ? 1 : v === -1 ? 0 : ("z" as const))
  const at = (angle: number, r: number) => [130 + r * Math.sin((angle * Math.PI) / 180), 130 - r * Math.cos((angle * Math.PI) / 180)] as const

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      actions={<PlayButton playback={playback} />}
      onReset={() => {
        setDeg(INITIAL.deg)
        setLate(INITIAL.late)
        playback.setPlaying(false)
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          {/* Centre (130, 130); coils of A, B, C at 0°, 120°, 240° clockwise from the top, a Hall sensor between each pair. */}
          <Schematic width={260} height={250} label={t.circuit}>
            <circle cx={130} cy={130} r={98} stroke="var(--border)" />
            {PHASES.map((p, i) => {
              const [x, y] = at(i * 120, 84)
              const on = legs[i]
              return (
                <g key={p}>
                  <g transform={`translate(${x} ${y}) rotate(${i * 120})`} color={on ? PHASE_COLOR[i] : "var(--muted-foreground)"}>
                    <rect x={-22} y={-11} width={44} height={22} rx={4} fill={on ? PHASE_COLOR[i] : "var(--background)"} fillOpacity={on ? 0.3 : 1} stroke="currentColor" strokeDasharray={on ? undefined : "4 4"} />
                  </g>
                  <Label x={x} y={y + 4.5} weight={600}>
                    {`${p}${on === 1 ? " +" : on === -1 ? " −" : ""}`}
                  </Label>
                </g>
              )
            })}
            {code.map((on, i) => {
              const [x, y] = at(60 + i * 120, 84)
              return (
                <g key={i}>
                  <circle cx={x} cy={y} r={9} fill={on ? trace.voltage : "var(--background)"} stroke={trace.voltage} />
                  <Label x={x} y={y + 4.5} size={12} color={on ? "var(--background)" : undefined}>
                    {String(on)}
                  </Label>
                </g>
              )
            })}
            <g transform={`rotate(${deg} 130 130)`}>
              <rect x={117} y={76} width={26} height={54} rx={4} fill={trace.second} fillOpacity={0.8} stroke={trace.second} />
              <rect x={117} y={130} width={26} height={54} rx={4} fill="var(--background)" stroke={trace.second} />
            </g>
            <Label x={at(deg, 38)[0]} y={at(deg, 38)[1] + 4.5} color="var(--background)" weight={600}>
              N
            </Label>
            <circle cx={130} cy={130} r={4} fill="var(--foreground)" stroke="none" />
          </Schematic>
          <div className="min-w-0 space-y-3">
            <Timing
              signals={[
                ...[0, 1, 2].map((h) => ({ label: `${t.hall} ${h + 1}`, values: columns.map((c) => halls(60 + c * 60)[h] as 0 | 1), color: trace.voltage })),
                ...PHASES.map((p, i) => ({ label: p, values: STEPS.map((s) => level(s[i])), color: PHASE_COLOR[i] })),
              ]}
              spans={columns.map((c) => ({ from: c, to: c + 1, label: String(c + 1), highlight: c === sector(deg) }))}
            />
            <Plot
              height={150}
              ariaLabel={t.aria}
              x={{ min: 0, max: 360, label: t.x, ticks: [0, 60, 120, 180, 240, 300, 360] }}
              y={{ min: -110, max: 120, label: t.y, ticks: [-100, 0, 100] }}
              samples={721}
              series={[{ fn: (d) => 100 * torque(d + 0.01, late), label: t.torque, color: trace.second, area: true }]}
              lines={[{ x: deg }, { y: 100 }]}
            />
          </div>
        </div>
      </LabStage>
      <LabControls>
        <SliderField label={t.angle} value={Math.round(deg)} onChange={(v) => {
          playback.setPlaying(false)
          setDeg(v)
        }} min={0} max={359} step={1} format={(v) => `${v}°`} color={trace.second} />
        <SliderField label={t.late} value={late} onChange={setLate} min={-90} max={90} step={5} format={(v) => (v === 0 ? t.onTime : v > 0 ? t.behind(String(v)) : t.ahead(String(-v)))} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.code} value={code.join("")} color={trace.voltage} />
        <Readout label={t.path} value={path} color={trace.current} sub={`${t.float}: ${idle}`} />
        <Readout label={t.now} value={percent(torque(deg, late), 0)} color={trace.second} />
        <Readout label={t.average} value={percent(avg, 0)} />
      </LabReadouts>
      <LabNote tone={avg > 0.99 ? "good" : avg < 0.05 ? "bad" : "warn"}>{avg > 0.99 ? t.good(path, idle) : avg < 0.05 ? t.wrong : t.off(percent(avg, 0))}</LabNote>
    </Lab>
  )
}
