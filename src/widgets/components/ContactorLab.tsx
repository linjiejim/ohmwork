import * as React from "react"
import { useCopy } from "@/i18n/react"
import {
  Button, Coil, Contact, Junction, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Meter,
  Readout, Schematic, Segmented, Source, SwitchField, Wire, trace,
} from "@/lab"

type Mode = "jog" | "seal"
const initial = { mode: "jog" as Mode, power: true, start: false, stop: false, coil: false }

const COPY = {
  zh: {
    title: "电机启停回路",
    hint: "点一下按下按钮，再点一下松开。先试点动，再换自保持，看哪条路还亮着。",
    circuit: "上方是控制回路，停止按钮 SB1 的常闭触点在启动按钮 SB2 的常开触点和 KM 线圈之前。下方是独立的电机回路，由 KM 主触点控制。",
    auxCircuit: "KM 辅助触点和启动按钮 SB2 并联。",
    mode: "控制方式", jog: "点动", seal: "自保持", power: "控制电源",
    pressStart: "按下启动", releaseStart: "松开启动", pressStop: "按下停止", releaseStop: "松开停止",
    control: "控制", load: "负载", stop: "SB1 停止", start: "SB2 启动", coil: "KM 线圈",
    aux: "KM 辅助触点", main: "KM 主触点", motor: "电机 M",
    path: "线圈通路", none: "无", both: "启动和辅助", viaStart: "启动", viaAux: "辅助",
    on: "得电", off: "失电", powered: "通电", unpowered: "断电",
    ready: "停止触点闭合，启动触点断开。按下启动，找出从电源到线圈再回来的路。",
    waiting: "启动和辅助触点都断开了。按下启动，KM 才能吸合。",
    jogging: "启动触点闭合，线圈得电，主触点接通电机。松开启动，线圈唯一的通路就断了。",
    starting: "启动让线圈得电，KM 的辅助触点也跟着闭合。现在有两条路，试着松开启动。",
    held: "启动已断开。电流仍能经过停止和 KM 辅助触点流到线圈，主触点保持闭合。",
    stopped: "停止触点断开，线圈失电，主触点断开。松开停止后，还得再按启动。",
    blocked: "两个按钮都按着。停止切断了公共通路，线圈失电。现在先松开停止，启动仍按着，电机会通电。",
    outage: "控制电源断开，KM 释放。启动已松开，恢复供电也没有通路。",
    heldDuringOutage: "控制电源断开，KM 释放。启动仍按着，若停止触点闭合，恢复供电就会启动。",
  },
  en: {
    title: "Motor control circuit",
    hint: "Tap once to press, again to release. Try Jog, then Seal-in. Which path stays lit?",
    circuit: "Above, the normally closed Stop button SB1 precedes the normally open Start button SB2 and the KM coil in the control loop. Below, the KM main contact controls a separate motor circuit.",
    auxCircuit: "The KM auxiliary contact is in parallel with Start (SB2).",
    mode: "Control mode", jog: "Jog", seal: "Seal-in", power: "Control power",
    pressStart: "Press Start", releaseStart: "Release Start", pressStop: "Press Stop", releaseStop: "Release Stop",
    control: "Control", load: "Load", stop: "SB1 Stop", start: "SB2 Start", coil: "KM coil",
    aux: "KM auxiliary", main: "KM main", motor: "Motor M",
    path: "Coil path", none: "None", both: "Start + aux", viaStart: "Start", viaAux: "Auxiliary",
    on: "On", off: "Off", powered: "Powered", unpowered: "Unpowered",
    ready: "Stop is closed and Start is open. Press Start and trace the loop from the supply to the coil and back.",
    waiting: "Start and the auxiliary contact are both open. Press Start to pull in KM.",
    jogging: "Start closes, powering the coil. The main contact closes and powers the motor. Release Start to break the coil’s only path.",
    starting: "Start powers the coil, closing the KM auxiliary contact too. Now there are two paths. Release Start.",
    held: "Start is open. Stop and the KM auxiliary contact still feed the coil, so the main contact stays closed.",
    stopped: "Stop opens, cutting power to the coil. The main contact opens. After releasing Stop, press Start again to run.",
    blocked: "Both buttons are down. Stop breaks the shared path, so the coil is off. Release Stop first and the motor gets power because Start is still down.",
    outage: "Control power is off and KM has dropped out. With Start released, restoring power won’t complete the circuit.",
    heldDuringOutage: "Control power is off and KM has dropped out. Start is still down. If Stop is closed, restoring power will start the motor.",
  },
}

// Highlight complete paths, including both parallel branches when both are closed.
// Line weight also distinguishes them without color. No current magnitude is modeled.
function pathStyle(active: boolean) {
  return active ? { color: trace.current, strokeWidth: 2.5 } : undefined
}

function ContactorSchematic({ state }: { state: typeof initial }) {
  const t = useCopy(COPY)
  const { mode, power, start, stop, coil } = state
  const seal = mode === "seal"
  return (
    <Schematic width={310} height={250} label={seal ? `${t.circuit} ${t.auxCircuit}` : t.circuit}>
      {/*
        Control loop, y = 52: source (20, 97), SB1 (70), split (110), SB2 (165), rejoin (220), coil (265); return at y = 142.
        The auxiliary branch runs at y = 102. Buttons need the 25 above the line for their actuators.
      */}
      <g style={pathStyle(coil)}>
        <Source kind="dc" x={20} y={97} rot={90} />
        <Wire points={[[20, 67], [20, 52], [40, 52]]} />
        <Contact type="nc" by="button" x={70} y={52} actuated={stop} />
        <Wire points={[[100, 52], [110, 52]]} />
        <Wire points={[[220, 52], [235, 52]]} />
        <Coil x={265} y={52} />
        <Wire points={[[295, 52], [300, 52], [300, 142], [20, 142], [20, 127]]} />
      </g>
      <g style={pathStyle(coil && start)}>
        <Wire points={[[110, 52], [135, 52]]} />
        <Contact by="button" x={165} y={52} actuated={start} />
        <Wire points={[[195, 52], [220, 52]]} />
      </g>
      {seal && (
        <g style={pathStyle(coil)}>
          <Junction x={110} y={52} />
          <Wire points={[[110, 52], [110, 102], [135, 102]]} />
          <Contact x={165} y={102} actuated={coil} />
          <Wire points={[[195, 102], [220, 102], [220, 52]]} />
          <Junction x={220} y={52} />
          <Label x={165} y={123}>{t.aux}</Label>
        </g>
      )}
      <Label x={70} y={17}>{t.stop}</Label>
      <Label x={165} y={17}>{t.start}</Label>
      <Label x={265} y={17}>{t.coil}</Label>
      <Label x={44} y={93} anchor="start" muted>{t.control}</Label>
      <Label x={44} y={111} anchor="start">{power ? "24 V" : "0 V"}</Label>

      {/* Only the mechanical action of KM links the two loops. */}
      <g style={pathStyle(coil)}>
        <Source kind="ac" x={20} y={210} rot={90} />
        <Wire points={[[20, 180], [135, 180]]} />
        <Contact by="main" x={165} y={180} actuated={coil} />
        <Wire points={[[195, 180], [235, 180]]} />
        <Meter x={265} y={180} letter="M" />
        <Wire points={[[295, 180], [300, 180], [300, 240], [20, 240]]} />
      </g>
      <Label x={44} y={206} anchor="start" muted>{t.load}</Label>
      <Label x={44} y={224} anchor="start">12 V</Label>
      <Label x={165} y={203}>{t.main}</Label>
      <Label x={265} y={213}>{t.motor}</Label>
    </Schematic>
  )
}

export function ContactorDiagram() {
  return <ContactorSchematic state={{ ...initial, mode: "seal" }} />
}

export function ContactorLab() {
  const t = useCopy(COPY)
  const [state, setState] = React.useState(initial)
  function change(input: Partial<Omit<typeof initial, "coil">>) {
    setState((prev) => {
      const next = { ...prev, ...input }
      // Before the contacts move, only a previously energized coil can supply the seal-in path.
      next.coil = next.power && !next.stop && (next.start || (next.mode === "seal" && prev.coil))
      return next
    })
  }

  const { mode, power, start, stop, coil } = state
  const seal = mode === "seal"
  const viaStart = coil && start
  const viaAux = coil && seal
  const path = viaAux ? (viaStart ? t.both : t.viaAux) : viaStart ? t.viaStart : t.none
  function note() {
    if (!power) return start ? t.heldDuringOutage : t.outage
    if (stop) return start ? t.blocked : t.stopped
    if (!seal) return start ? t.jogging : t.ready
    if (start) return t.starting
    return coil ? t.held : t.waiting
  }

  return (
    <Lab title={t.title} hint={t.hint} onReset={() => setState(initial)}>
      <LabStage className="py-2">
        <ContactorSchematic state={state} />
      </LabStage>
      {/* Keep spacing constant when the kit docks the controls near the phone's height limit. */}
      <LabControls columns={1} className="gap-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Segmented
            aria-label={t.mode}
            value={mode}
            onValueChange={(mode) => change({ mode })}
            options={[{ value: "jog", label: t.jog }, { value: "seal", label: t.seal }]}
          />
          <SwitchField label={t.power} checked={power} onChange={(power) => change({ power })} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button variant={start ? "primary" : "secondary"} onClick={() => change({ start: !start })}>
            {start ? t.releaseStart : t.pressStart}
          </Button>
          <Button variant={stop ? "primary" : "secondary"} onClick={() => change({ stop: !stop })}>
            {stop ? t.releaseStop : t.pressStop}
          </Button>
        </div>
      </LabControls>
      <LabReadouts className="justify-between gap-x-2">
        <Readout label={t.path} value={path} color={coil ? trace.current : undefined} />
        <Readout label={t.coil} value={coil ? t.on : t.off} />
        <Readout label={t.motor} value={coil ? t.powered : t.unpowered} />
      </LabReadouts>
      <LabNote tone={coil ? "good" : "neutral"}>{note()}</LabNote>
    </Lab>
  )
}
