import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Lab, LabControls, LabNote, LabReadouts, LabStage, PlayButton, Plot, Readout, SliderField, Solid, ViewToggle, fixed, formatSI, lazySolid, trace, usePlayback, useTime, type LabView } from "@/lab"
import { C, SPAN, wave } from "./em-wave"

/** The two fields at right angles, as a 3D view: its own chunk with three.js, fetched only when asked for. */
const EmWave3D = lazySolid(() => import("./EmWave3D"))

/** Electric field in the voltage colour (it is what pushes charges); magnetic field in the second-signal colour. */
const E_COLOR = trace.voltage
const B_COLOR = trace.second

const COPY = {
  zh: {
    title: "电磁波长什么样",
    hint: "拖动频率，看一米里能装下几个波。电场和磁场同起同落，方向互相垂直。",
    position: "位置 (m)",
    eAxis: "电场 E",
    bAxis: "磁场 B",
    e: "电场 E（竖直方向）",
    b: "磁场 B（水平方向）",
    freq: "频率 f",
    lambda: "波长 λ = c / f",
    perMetre: "一米里的波",
    waves: (n: string) => `${n} 个`,
    speed: "前进速度",
    speedSub: "和频率无关",
    note: (f: string, l: string, n: string) =>
      `${f} 的波长是 ${l}，一米里排得下 ${n} 个波。频率越高，波挤得越密；可不管频率多高，波峰往前跑的速度都一样，都是光速。动画放慢了约十亿倍。`,
  },
  en: {
    title: "What an EM wave looks like",
    hint: "Drag the frequency and see how many waves fit in one metre. The electric and magnetic fields rise and fall together, at right angles to each other.",
    position: "Position (m)",
    eAxis: "Electric field E",
    bAxis: "Magnetic field B",
    e: "Electric field E (vertical)",
    b: "Magnetic field B (horizontal)",
    freq: "Frequency f",
    lambda: "Wavelength λ = c / f",
    perMetre: "Waves per metre",
    waves: (n: string) => n,
    speed: "Speed",
    speedSub: "Same at every frequency",
    note: (f: string, l: string, n: string) =>
      `At ${f} the wavelength is ${l}, so ${n} waves fit in one metre. The higher the frequency, the more tightly the waves pack; but however high it goes, the crests move forward at the same speed, the speed of light. The animation is slowed down about a billion times.`,
  },
}

/** A plane wave crossing one metre of space: the electric and magnetic fields, in step and at right angles. */
export function EmWaveLab() {
  const t = useCopy(COPY)
  const [f, setF] = React.useState(900e6)
  const [view, setView] = React.useState<LabView>("flat")
  const playback = usePlayback()
  const time = useTime(playback.playing)

  const lambda = C / f
  const perMetre = SPAN / lambda
  const wavelength = `${fixed(lambda * 100, 1)} cm`

  const flat = (
    <div className="grid gap-3">
      <Plot
        height={130}
        x={{ min: 0, max: SPAN, label: t.position }}
        y={{ min: -1.3, max: 1.3, ticks: [-1, 0, 1], label: t.eAxis }}
        series={[{ fn: (z) => wave(z, f, time), label: t.e, color: E_COLOR }]}
      />
      <Plot
        height={130}
        x={{ min: 0, max: SPAN, label: t.position }}
        y={{ min: -1.3, max: 1.3, ticks: [-1, 0, 1], label: t.bAxis }}
        series={[{ fn: (z) => wave(z, f, time), label: t.b, color: B_COLOR }]}
      />
    </div>
  )

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => setF(900e6)}
      actions={
        <>
          <ViewToggle value={view} onChange={setView} preload={EmWave3D.preload} />
          <PlayButton playback={playback} />
        </>
      }
    >
      <LabStage>
        {view === "solid" ? (
          <Solid flat={flat}>
            <EmWave3D frequency={f} time={time} />
          </Solid>
        ) : (
          flat
        )}
      </LabStage>
      <LabControls columns={1}>
        <SliderField label={t.freq} value={f} onChange={setF} min={300e6} max={3e9} log unit="Hz" />
      </LabControls>
      <LabReadouts>
        <Readout label={t.freq} value={formatSI(f, "Hz")} />
        <Readout label={t.lambda} value={wavelength} color={E_COLOR} />
        <Readout label={t.perMetre} value={t.waves(fixed(perMetre, 1))} />
        <Readout label={t.speed} value="3 × 10⁸ m/s" sub={t.speedSub} />
      </LabReadouts>
      <LabNote>{t.note(formatSI(f, "Hz"), wavelength, fixed(perMetre, 1))}</LabNote>
    </Lab>
  )
}

