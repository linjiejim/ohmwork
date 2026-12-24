import * as React from "react"
import { Button } from "jim-learn/kit/ui"
import { useSiteText } from "@/i18n/react"
import { trace } from "@/lab/colors"
import { Battery, Led, Resistor, Wire, type Pt } from "@/lab/schematic"

/*
 * The home page's one experiment: a red LED on 5 V through 300 Ω, the example the LED lesson works out (10 mA). Take
 * the resistor away and only the battery's and the LED's own few ohms are left to hold the current: hundreds of
 * milliamps through a part rated for 20. It flares, and it is gone.
 */

const SUPPLY = 5
const VF = 2
const LIMIT = 300
/** What is left in the loop without the resistor: the battery's and the LED's own resistance, about. */
const OWN = 8
const amps = (limit: number) => (SUPPLY - VF) / (limit + OWN)

/** How long the LED lasts, drawn out enough to see. */
const LASTS = 1100

type State = "lit" | "flare" | "gone"

/* The loop. The resistor and the LED are the story, so they are drawn half as large again: 90 between terminals. */
const BIG = 1.5
const TOP: Pt[] = [
  [70, 100],
  [70, 50],
  [165, 50],
]
const REST: Pt[] = [
  [255, 50],
  [370, 50],
  [370, 85],
]
const BRIDGE: Pt[] = [
  [165, 50],
  [255, 50],
]
const BACK: Pt[] = [
  [370, 175],
  [370, 210],
  [70, 210],
  [70, 160],
]

export default function Opening() {
  const t = useSiteText().opening
  const [state, setState] = React.useState<State>("lit")
  React.useEffect(() => {
    if (state !== "flare") return
    const timer = setTimeout(() => setState("gone"), LASTS)
    return () => clearTimeout(timer)
  }, [state])

  const out = state !== "lit"
  const current = state === "gone" ? 0 : amps(out ? 0 : LIMIT)
  const wire = { current, scale: 0.03 }
  const pull = () => setState("flare")
  return (
    <div className="text-center">
      <div className="text-small text-muted-foreground">{t.current}</div>
      <div className="tabular mt-1 text-display font-semibold sm:text-hero" style={{ color: state === "flare" ? trace.power : state === "lit" ? trace.current : undefined }}>
        {state === "flare" ? t.hundreds : `${Math.round(current * 1000)} mA`}
      </div>
      <div className="mt-6 rounded-lg border bg-sunken px-4 py-5">
        {/* lab/schematic's canvas stops at its natural size; here the picture fills the stage. A group, not an image: the resistor in it can be pressed */}
        <svg viewBox="20 10 420 220" role="group" aria-label={t.picture[state]} className="mx-auto block w-full max-w-2xl select-none text-foreground" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
          <Wire points={TOP} {...wire} />
          <Wire points={REST} {...wire} />
          <Wire points={BACK} {...wire} />
          {out && <Wire points={BRIDGE} {...wire} />}
          <Battery x={70} y={130} rot={90} value="5 V" labelSide="left" />
          <g className="transition-[opacity,translate] duration-(--duration-slow) ease-out" style={{ opacity: out ? 0 : 1, translate: out ? "0 40px" : "0 0" }} aria-hidden={out}>
            <g transform={`translate(210 50) scale(${BIG})`}>
              <Resistor x={0} y={0} value="300 Ω" labelSide="bottom" onClick={out ? undefined : pull} ariaLabel={t.pull} />
            </g>
          </g>
          <g transform={`translate(370 130) scale(${BIG})`}>
            {state === "flare" && <circle r={32} fill={trace.power} stroke="none" opacity={0.25} className="motion-safe:animate-ping" />}
            <Led x={0} y={0} rot={90} brightness={state === "flare" ? 1 : state === "lit" ? 0.5 : 0} dim={state === "gone"} />
            {state === "gone" && <path d="M-13 -13L13 13M13 -13L-13 13" stroke={trace.power} strokeWidth={2.2} />}
          </g>
        </svg>
      </div>
      <p aria-live="polite" className="mt-6 min-h-7 text-balance text-reading">
        {t.says[state]}
      </p>
      <Button size="lg" className="mt-4 min-w-32" disabled={state === "flare"} onClick={() => (state === "gone" ? setState("lit") : pull())}>
        {state === "gone" ? t.again : t.pull}
      </Button>
    </div>
  )
}
