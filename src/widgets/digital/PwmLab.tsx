import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Capacitor, Ground, Junction, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Led, Plot, Port, Readout, Resistor, Schematic, SliderField, SwitchField, Tex, Wire, fixed, formatSI, prefersReducedMotion, trace, useTime } from "@/lab"

/** High level of the PWM pin. */
const VH = 5
/** The LED branch: 330 Ω in series, about 2 V across a red LED. */
const I_LED = (VH - 2) / 330
/** The filter: 10 kΩ and 1 μF, a 10 ms time constant (cut-off about 16 Hz). */
const TAU_RC = 10e3 * 1e-6
/** Below this the eye sees the LED switching rather than dimming. */
const FLICKER_HZ = 50

const INITIAL = { duty: 30, f: 1000, rc: false }

/** The time window, like a scope's timebase: the next 1-2-5 value that fits at least four periods. */
function timebase(period: number) {
  const want = period * 4
  const decade = 10 ** Math.floor(Math.log10(want))
  const m = want / decade
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * decade
}

/**
 * The LED on the schematic. Fast PWM shows as steady, dimmed light; below the
 * flicker threshold it really blinks, in step with a clock that only this
 * small component re-renders on.
 */
function PwmLed({ duty, f }: { duty: number; f: number }) {
  const blink = f < FLICKER_HZ && duty > 0 && duty < 1 && !prefersReducedMotion()
  const t = useTime(blink)
  const brightness = blink ? ((t * f) % 1 < duty ? 1 : 0) : duty
  return <Led x={180} y={40} color="red" brightness={brightness} label="LED" labelSide="bottom" />
}

const COPY = {
  zh: {
    title: "PWM 示波器",
    hint: "拖占空比，看平均电压和 LED 亮度；把频率降到几十赫兹以下，LED 会真的闪起来。再打开 RC 滤波，看方波被抹成一条带纹波的直流。",
    circuit: "单片机的 PWM 引脚经限流电阻点亮 LED，另一路经过 RC 低通滤波器输出平均电压",
    pin: "PWM 引脚",
    output: "输出",
    time: "时间（自动量程）",
    voltage: "电压 (V)",
    average: "平均电压",
    filtered: "RC 滤波后",
    aria: "PWM 方波、它的平均电压，以及经过 RC 滤波后的电压",
    duty: "占空比",
    f: "PWM 频率",
    rc: "加 RC 低通滤波",
    rcHint: "10 kΩ + 1 μF，时间常数 10 ms",
    period: "周期",
    tOn: "高电平时间",
    ripple: "滤波后的纹波",
    pp: "峰峰值",
    flicker: (f: string, on: string, off: string) => `${f} 太慢了：每次亮 ${on}、灭 ${off}，人眼看得出 LED 在一亮一灭。调光至少要用几百赫兹。`,
    zero: "占空比 0%：引脚一直是低电平，LED 不亮，平均电压 0 V。",
    full: (vh: number) => `占空比 100%：引脚一直是高电平，相当于直接接在 ${vh} V 上。`,
    rippleBig: (period: string, ripple: string) => `滤波器的时间常数是 10 ms，PWM 的周期有 ${period}：电容来不及把方波抹平，纹波还有 ${ripple}。把频率调高试试。`,
    rippleOk: (avg: string, ripple: string) => `滤波之后稳在 ${avg} V 附近，纹波只剩 ${ripple}。频率越高纹波越小：PWM 加 RC，就是一个简易的 DAC。`,
    dimming: (on: string, off: string, duty: number) => `每个周期亮 ${on}、灭 ${off}，切换得足够快，眼睛只看到 ${duty}% 的平均亮度。`,
  },
  en: {
    title: "PWM oscilloscope",
    hint: "Drag the duty cycle and watch the average voltage and the LED's brightness. Lower the frequency below a few tens of hertz and the LED really blinks. Then turn on the RC filter and see the square wave smoothed into DC with some ripple.",
    circuit: "A microcontroller's PWM pin lights an LED through a current-limiting resistor; a second path through an RC low-pass filter outputs the average voltage",
    pin: "PWM pin",
    output: "Output",
    time: "Time (auto range)",
    voltage: "Voltage (V)",
    average: "Average voltage",
    filtered: "After the RC filter",
    aria: "The PWM square wave, its average voltage, and the voltage after the RC filter",
    duty: "Duty cycle",
    f: "PWM frequency",
    rc: "Add an RC low-pass filter",
    rcHint: "10 kΩ + 1 μF, time constant 10 ms",
    period: "Period",
    tOn: "High time",
    ripple: "Ripple after filtering",
    pp: "peak-to-peak",
    flicker: (f: string, on: string, off: string) => `${f} is too slow: on for ${on}, off for ${off} each time, and the eye can see the LED blinking. Dimming needs at least a few hundred hertz.`,
    zero: "Duty cycle 0%: the pin stays low, the LED is off, and the average voltage is 0 V.",
    full: (vh: number) => `Duty cycle 100%: the pin stays high, as if connected straight to ${vh} V.`,
    rippleBig: (period: string, ripple: string) =>
      `The filter's time constant is 10 ms and the PWM period is ${period}: the capacitor can't smooth out the square wave in time, and ${ripple} of ripple is left. Try a higher frequency.`,
    rippleOk: (avg: string, ripple: string) => `After filtering it holds near ${avg} V, with only ${ripple} of ripple left. The higher the frequency, the smaller the ripple: PWM plus RC is a simple DAC.`,
    dimming: (on: string, off: string, duty: number) => `On for ${on} and off for ${off} each period, switching fast enough that the eye sees only the average brightness, ${duty}%.`,
  },
}

/**
 * PWM on a scope: duty cycle sets the average, frequency sets how fast it
 * repeats. An LED shows the average as brightness; an optional RC low-pass
 * turns it into a real (rippling) analog voltage.
 */
export function PwmLab() {
  const t = useCopy(COPY)
  const [dutyPct, setDutyPct] = React.useState(INITIAL.duty)
  const [f, setF] = React.useState(INITIAL.f)
  const [rc, setRc] = React.useState(INITIAL.rc)

  const duty = dutyPct / 100
  const period = 1 / f
  const tOn = duty * period
  const vAvg = duty * VH
  const span = timebase(period)

  // steady state of the RC filter: it climbs towards VH while the pin is high and decays towards 0 while it is low
  const a = tOn / TAU_RC
  const b = (period - tOn) / TAU_RC
  const vMax = duty <= 0 ? 0 : duty >= 1 ? VH : (VH * Math.expm1(-a)) / Math.expm1(-(a + b))
  const vMin = vMax * Math.exp(-b)
  const ripple = vMax - vMin

  const waves = React.useMemo(() => {
    const cycles = Math.ceil(span / period - 1e-9)
    const square: [number, number][] = []
    const filtered: [number, number][] = []
    if (duty <= 0 || duty >= 1) {
      square.push([0, vAvg], [span, vAvg])
      filtered.push([0, vAvg], [span, vAvg])
      return { square, filtered }
    }
    const STEPS = 16
    for (let k = 0; k < cycles; k++) {
      const t0 = k * period
      square.push([t0, VH], [t0 + tOn, 0])
      for (let i = 0; i < STEPS; i++) {
        const dt = (tOn * i) / STEPS
        filtered.push([t0 + dt, VH + (vMin - VH) * Math.exp(-dt / TAU_RC)])
      }
      for (let i = 0; i < STEPS; i++) {
        const dt = ((period - tOn) * i) / STEPS
        filtered.push([t0 + tOn + dt, vMax * Math.exp(-dt / TAU_RC)])
      }
    }
    square.push([cycles * period, VH])
    filtered.push([cycles * period, vMin])
    return { square, filtered }
  }, [span, period, duty, tOn, vAvg, vMin, vMax])

  const flicker = f < FLICKER_HZ && duty > 0 && duty < 1
  const iLed = duty * I_LED

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setDutyPct(INITIAL.duty)
        setF(INITIAL.f)
        setRc(INITIAL.rc)
      }}
    >
      <LabStage>
        <div className="grid items-center gap-x-6 gap-y-4 @xl:grid-cols-[auto_minmax(0,1fr)]">
          {/*
            PWM pin (20, 40) → 330 Ω (70…130, 40) → LED (150…210, 40) → ground at (236, 56).
            Filter branch from (44, 40): down to 10 kΩ (70…130, 110) → output node (160, 110) → 1 μF down to ground at (160, 170).
          */}
          <Schematic width={260} height={192} label={t.circuit}>
            <Label x={12} y={26} anchor="start" muted>
              {t.pin}
            </Label>
            <Wire points={[[20, 40], [70, 40]]} current={iLed} scale={0.01} />
            <Wire points={[[130, 40], [150, 40]]} current={iLed} scale={0.01} />
            <Wire points={[[210, 40], [236, 40], [236, 56]]} current={iLed} scale={0.01} />
            <Resistor x={100} y={40} value="330 Ω" />
            <PwmLed duty={duty} f={f} />
            <Ground x={236} y={56} />
            <g opacity={rc ? 1 : 0.3}>
              <Wire points={[[44, 40], [44, 110], [70, 110]]} />
              <Wire points={[[130, 110], [200, 110]]} />
              <Junction x={44} y={40} />
              <Junction x={160} y={110} />
              <Resistor x={100} y={110} value="10 kΩ" />
              <Capacitor x={160} y={140} rot={90} value="1 μF" />
              <Ground x={160} y={170} />
              <Port x={200} y={110} label={t.output} color={rc ? trace.second : undefined} />
            </g>
            <Port x={20} y={40} color={trace.voltage} />
          </Schematic>
          <Plot
            height={240}
            x={{ min: 0, max: span, label: t.time, format: (v) => formatSI(v, "s") }}
            y={{ min: 0, max: 5.5, label: t.voltage, ticks: [0, 1, 2, 3, 4, 5] }}
            series={[
              { points: waves.square, label: t.pin, color: trace.voltage, step: true },
              {
                points: [
                  [0, vAvg],
                  [span, vAvg],
                ],
                label: t.average,
                color: trace.good,
                dashed: true,
              },
              ...(rc ? [{ points: waves.filtered, label: t.filtered, color: trace.second }] : []),
            ]}
            ariaLabel={t.aria}
          />
        </div>
      </LabStage>
      <LabControls columns={3}>
        <SliderField label={t.duty} value={dutyPct} onChange={setDutyPct} min={0} max={100} step={1} unit="%" color={trace.voltage} />
        <SliderField label={t.f} value={f} onChange={setF} min={1} max={50000} log unit="Hz" />
        <SwitchField label={t.rc} checked={rc} onChange={setRc} hint={t.rcHint} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.average} value={`${fixed(vAvg, 2)} V`} sub={<Tex>{String.raw`${dutyPct}\% \times ${VH}\,\mathrm{V}`}</Tex>} color={trace.good} />
        <Readout label={t.period} value={formatSI(period, "s")} />
        <Readout label={t.tOn} value={formatSI(tOn, "s")} color={trace.voltage} />
        {rc && <Readout label={t.ripple} value={formatSI(ripple, "V")} sub={t.pp} color={trace.second} />}
      </LabReadouts>
      <LabNote tone={flicker || (rc && ripple > 0.5) ? "warn" : rc && duty > 0 && duty < 1 ? "good" : "neutral"}>
        {flicker
          ? t.flicker(formatSI(f, "Hz"), formatSI(tOn, "s"), formatSI(period - tOn, "s"))
          : duty <= 0
            ? t.zero
            : duty >= 1
              ? t.full(VH)
              : rc
                ? ripple > 0.5
                  ? t.rippleBig(formatSI(period, "s"), formatSI(ripple, "V"))
                  : t.rippleOk(fixed(vAvg, 2), formatSI(ripple, "V"))
                : t.dimming(formatSI(tOn, "s"), formatSI(period - tOn, "s"), dutyPct)}
      </LabNote>
    </Lab>
  )
}
