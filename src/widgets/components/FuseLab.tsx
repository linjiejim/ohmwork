import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Battery, Button, ControlField, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Readout, Resistor, Schematic, SliderField, SwitchField, Wire, clamp, fixed, formatSI, percent, trace, useFrame } from "@/lab"

const VS = 12
/** The fuse's rated current: what it carries forever. */
const RATED = 2
/** Below this the element never gets hot enough to melt (a little above the rating, as on real fuses). */
const MIN_FUSING = 1.25 * RATED
/** Thermal time constant of the fuse element, seconds. */
const TAU_FUSE = 3
/** The most this wire can carry continuously before its insulation overheats. */
const WIRE_LIMIT = 5
/** The wire is much heavier than the fuse element, so it warms more slowly. */
const TAU_WIRE = 6

const INITIAL = { heat: 0, wire: 0, blown: false }

const COPY = {
  zh: {
    about: (n: string) => `约 ${n} s`,
    wireBurning: (load: string, limit: number) => `没装保险丝，${load} 超过了这根导线能长期承受的 ${limit} A：导线越来越烫，绝缘皮软化、冒烟，再下去就是起火。保险丝防的就是这个。`,
    noFuse: "没装保险丝。眼下的电流导线还扛得住，可一旦负载短路，就没有任何东西能把电流切断。",
    blownFault: (load: string) => `保险丝熔断，电流归零：它牺牲自己，保住了导线和电源。负载还想要 ${load}，故障没排除就换新的，新保险丝照样会断。`,
    blownFixed: "保险丝已经熔断，电流是 0。负载电流回到额定值以内了，现在可以更换保险丝。",
    withinRating: (load: string, rated: number) => `负载电流 ${load} 没超过额定值 ${rated} A，保险丝一直通着也不会断。`,
    slow: "电流超过了额定值，但还没到熔断点：保险丝发烫，却可能一直不断。它不是精确的限流器，在额定值附近反应很慢。",
    blowing: (ratio: string, blowText: string) => `电流是额定值的 ${ratio} 倍，熔丝正在升温，从冷态算起${blowText} 后熔断。电流越大，断得越快。`,
    title: "保险丝实验台",
    hint: "把负载电流往上拖，超过保险丝的额定值。熔断以后，再试试不装保险丝会怎样。",
    circuit: (fitted: boolean, rated: number) => `12 V 电源经过${fitted ? `一只 ${rated} A 保险丝` : "一段导线"}给负载供电`,
    load: "负载",
    blown: "已熔断",
    fuse: (rated: number) => `保险丝 ${rated} A`,
    noFuseLabel: "没装保险丝",
    wireLimit: (limit: number) => `导线最多长期承受 ${limit} A`,
    loadCurrent: "负载电流",
    fit: "装上保险丝",
    fitHint: "关掉 = 用导线直接短接",
    afterBlow: "熔断以后",
    replace: "更换保险丝",
    current: "实际电流",
    fuseState: "保险丝",
    notFitted: "没装",
    intact: "完好",
    elementHeat: (p: string) => `熔丝温升 ${p}，到 100% 熔断`,
    blowTime: "这个电流下多久熔断",
    never: "不会熔断",
    wireHeat: "导线温升",
    overheated: "超过上限，过热",
    wireMax: "100% 是上限",
  },
  en: {
    about: (n: string) => `about ${n} s`,
    wireBurning: (load: string, limit: number) => `No fuse, and ${load} is more than the ${limit} A this wire can carry continuously: the wire gets hotter and hotter, the insulation softens and smokes, and next comes fire. That's exactly what a fuse prevents.`,
    noFuse: "No fuse. The wire can handle the current for now, but if the load shorts, nothing can cut the current off.",
    blownFault: (load: string) => `The fuse has blown and the current is zero: it sacrificed itself to save the wire and the supply. The load still wants ${load}. Replace the fuse without fixing the fault and the new one will blow too.`,
    blownFixed: "The fuse has blown and the current is 0. The load current is back within the rating, so you can replace the fuse now.",
    withinRating: (load: string, rated: number) => `The load current, ${load}, is within the ${rated} A rating, so the fuse can carry it forever without blowing.`,
    slow: "The current is above the rating but hasn't reached the melting point: the fuse gets hot but may never blow. A fuse isn't a precise current limiter, and near its rating it reacts very slowly.",
    blowing: (ratio: string, blowText: string) => `The current is ${ratio} times the rating and the element is heating up. From cold, it blows after ${blowText}. The more current, the sooner it blows.`,
    title: "Fuse bench",
    hint: "Drag the load current up past the fuse's rating. After it blows, try it again with no fuse fitted.",
    circuit: (fitted: boolean, rated: number) => `A 12 V supply feeding a load through ${fitted ? `a ${rated} A fuse` : "a piece of wire"}`,
    load: "Load",
    blown: "Blown",
    fuse: (rated: number) => `Fuse ${rated} A`,
    noFuseLabel: "No fuse",
    wireLimit: (limit: number) => `Wire rated for ${limit} A continuous`,
    loadCurrent: "Load current",
    fit: "Fit the fuse",
    fitHint: "Off = bridged with a piece of wire",
    afterBlow: "After it blows",
    replace: "Replace the fuse",
    current: "Actual current",
    fuseState: "Fuse",
    notFitted: "Not fitted",
    intact: "Intact",
    elementHeat: (p: string) => `Element heating ${p}; blows at 100%`,
    blowTime: "Time to blow at this current",
    never: "Won't blow",
    wireHeat: "Wire heating",
    overheated: "Over the limit, overheating",
    wireMax: "100% is the limit",
  },
}

/**
 * A fuse between the supply and a load that can be made to draw too much.
 * Model: element and wire are each one thermal mass heated by I²R, so their
 * temperature rise follows dθ/dt = ((I / Ilimit)² − θ) / τ, with θ = 1 the
 * melting point of the element (or the limit of the wire's insulation).
 * From cold the fuse opens after t = −τ·ln(1 − (Imin / I)²): the more current, the sooner.
 */
export function FuseLab() {
  const t = useCopy(COPY)
  const [load, setLoad] = React.useState(1.5)
  const [fitted, setFitted] = React.useState(true)
  const [sim, setSim] = React.useState(INITIAL)

  const open = fitted && sim.blown
  const i = open ? 0 : load
  const heatTarget = fitted ? (i / MIN_FUSING) ** 2 : 0
  const wireTarget = (i / WIRE_LIMIT) ** 2
  const moving = Math.abs(sim.heat - heatTarget) > 1e-3 || Math.abs(sim.wire - wireTarget) > 1e-3
  useFrame((dt) => {
    setSim((s) => {
      const heat = s.heat + (heatTarget - s.heat) * (1 - Math.exp(-dt / TAU_FUSE))
      const wire = s.wire + (wireTarget - s.wire) * (1 - Math.exp(-dt / TAU_WIRE))
      return { heat, wire, blown: s.blown || (fitted && heat >= 1) }
    })
  }, moving)

  const willBlow = load > MIN_FUSING
  const blowTime = willBlow ? -TAU_FUSE * Math.log(1 - (MIN_FUSING / load) ** 2) : Infinity
  const blowText = blowTime < 1 ? t.about(fixed(blowTime, 2)) : t.about(fixed(blowTime, 1))
  const wireHot = sim.wire >= 1
  const glow = clamp(sim.heat, 0, 1)

  let tone: "neutral" | "good" | "warn" | "bad" = "good"
  let note: string
  if (!fitted) {
    if (load > WIRE_LIMIT) {
      tone = "bad"
      note = t.wireBurning(formatSI(load, "A"), WIRE_LIMIT)
    } else {
      tone = "warn"
      note = t.noFuse
    }
  } else if (sim.blown) {
    tone = "warn"
    note =
      load > RATED
        ? t.blownFault(formatSI(load, "A"))
        : t.blownFixed
  } else if (load <= RATED) {
    note = t.withinRating(formatSI(load, "A"), RATED)
  } else if (!willBlow) {
    tone = "warn"
    note = t.slow
  } else {
    tone = "warn"
    note = t.blowing(fixed(load / RATED, 1), blowText)
  }

  return (
    <Lab
      title={t.title}
      hint={t.hint}
      onReset={() => {
        setLoad(1.5)
        setFitted(true)
        setSim(INITIAL)
      }}
    >
      <LabStage>
        {/*
          Battery (40,100) vertical: + (40,70), − (40,130). Fuse centred (130,40): (100,40) – (160,40).
          Load (250,100) vertical: (250,70) – (250,130). Bottom rail y = 160.
        */}
        <Schematic width={300} height={186} label={t.circuit(fitted, RATED)}>
          {/* the wire warming up */}
          <path d="M40 70V40H100M160 40H250V70M250 130V160H40V130" stroke={trace.power} strokeWidth={7} opacity={clamp((sim.wire - 0.25) / 0.75, 0, 1) * 0.55} />
          <Wire points={[[40, 70], [40, 40], [100, 40]]} current={i} scale={5} />
          <Wire points={[[160, 40], [250, 40], [250, 70]]} current={i} scale={5} />
          <Wire points={[[250, 130], [250, 160], [40, 160], [40, 130]]} current={i} scale={5} />
          <Battery x={40} y={100} rot={90} label={`${VS} V`} />
          <Resistor x={250} y={100} rot={90} label={t.load} value={formatSI(VS / load, "Ω")} labelSide="left" />
          {!fitted ? (
            <path d="M100 40H160" />
          ) : open ? (
            <>
              <path d="M100 40H123l2.5 4M160 40H137l-2.5 4" />
              <rect x={114} y={33} width={32} height={14} rx={3} />
              <Label x={130} y={66} color={trace.power}>
                {t.blown}
              </Label>
            </>
          ) : (
            <>
              <path d="M100 40H160" />
              <path d="M116 40H144" stroke={trace.power} strokeWidth={3.5} opacity={glow} />
              <rect x={114} y={33} width={32} height={14} rx={3} />
            </>
          )}
          <Label x={130} y={20}>
            {fitted ? t.fuse(RATED) : t.noFuseLabel}
          </Label>
          <Label x={145} y={150} color={trace.current}>
            I = {formatSI(i, "A")}
          </Label>
          <Label x={145} y={179} muted>
            {t.wireLimit(WIRE_LIMIT)}
          </Label>
        </Schematic>
      </LabStage>
      <LabControls columns={3}>
        <SliderField label={t.loadCurrent} value={load} onChange={setLoad} min={0.5} max={10} step={0.1} unit="A" color={trace.current} />
        <SwitchField
          label={t.fit}
          hint={t.fitHint}
          checked={fitted}
          onChange={(on) => {
            setFitted(on)
            // switching it back on fits a fresh fuse
            if (on) setSim((s) => ({ ...s, heat: 0, blown: false }))
          }}
        />
        <ControlField label={t.afterBlow}>
          <Button disabled={!open} onClick={() => setSim((s) => ({ ...s, heat: 0, blown: false }))}>
            {t.replace}
          </Button>
        </ControlField>
      </LabControls>
      <LabReadouts>
        <Readout label={t.current} value={formatSI(i, "A")} color={trace.current} />
        <Readout label={t.fuseState} value={!fitted ? t.notFitted : sim.blown ? t.blown : t.intact} sub={fitted && !sim.blown ? t.elementHeat(percent(glow)) : undefined} />
        <Readout label={t.blowTime} value={!fitted ? "—" : willBlow ? blowText : t.never} />
        <Readout label={t.wireHeat} value={percent(sim.wire)} color={trace.power} sub={wireHot ? t.overheated : t.wireMax} />
      </LabReadouts>
      <LabNote tone={tone}>{note}</LabNote>
    </Lab>
  )
}
