import type * as React from "react"
import { FourierLab } from "@/widgets/ac-signals/FourierLab"
import { UnoMap } from "@/widgets/boards/uno/Map"
import { ReturnPathLab } from "@/widgets/design/ReturnPathLab"
import { DipolePatternLab } from "@/widgets/rf/DipolePatternLab"
import { EmWaveLab } from "@/widgets/rf/EmWaveLab"
import { TiltLab } from "@/widgets/sensors/TiltLab"

/** Every lab with a 3D view (a 平面 / 立体 switch). Add new ones here: view3d and solid-scenes tests cover them. */
export const SOLID_LABS: [string, React.ComponentType][] = [
  ["DipolePatternLab", DipolePatternLab],
  ["FourierLab", FourierLab],
  ["EmWaveLab", EmWaveLab],
  ["TiltLab", TiltLab],
  ["ReturnPathLab", ReturnPathLab],
  ["UnoMap", UnoMap],
]
