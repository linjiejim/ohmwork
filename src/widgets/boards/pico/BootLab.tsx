import * as React from "react"
import { useCopy } from "@/i18n/react"
import { Ground, Lab, LabControls, LabNote, LabReadouts, LabStage, Label, Readout, Schematic, Switch, SwitchField, Wire, trace } from "@/lab"

/*
 * What the bootrom does when the Pico powers up. Canvas 380 × 250, drawn to fit a phone (minScale 0.82).
 *   flow, left column x 20…200: start 12…44, "SS low?" 66…102, "program in flash?" 130…166, "run it" 194…230
 *   arrows down the middle (x 110) with 是 / 否 at x 118; right column: USB boot 250…365 × 60…156
 *   B → USB at y 84 ("是" above), C → USB at y 148 ("否" above, "0.5 s" below)
 *   BOOTSEL sketch 230…360 × 176…236: SS (256, 214) → SW1 280…340 at y 210 → ground at 350; U3 state at y 240
 * The path the bootrom takes is drawn in green; the rest fades.
 */
const COPY = {
  zh: {
    title: "上电时 bootrom 走哪条路",
    hint: "拨两个开关：按没按 BOOTSEL，闪存里有没有程序。看 bootrom 怎么选，电脑又看到什么。",
    label: "RP2040 bootrom 的启动流程：先看 SS 是否被 BOOTSEL 拉低，是就进 USB 启动；否则看闪存里有没有校验通过的程序，有就运行，0.5 秒内没有就进 USB 启动",
    held: "按住 BOOTSEL 再插 USB",
    programmed: "闪存里有程序",
    start: "上电，bootrom 先跑",
    ssLow: "SS 被拉低了吗？",
    hasProgram: "闪存里有能用的程序？",
    run: "跑闪存里的程序",
    usbBoot: "USB 启动",
    usbSee: ["电脑上出现", "一个 U 盘"],
    yes: "是",
    no: "否",
    wait: "0.5 s",
    bootsel: "BOOTSEL",
    flashFull: "U3 里有程序",
    flashEmpty: "U3 是空的",
    path: "bootrom 走",
    pc: "电脑看到",
    pcDrive: "一个 U 盘",
    pcProgram: "看你的程序",
    notes: {
      held: "按住 BOOTSEL，SW1 经 R11 把 SS 拉低。bootrom 一看，干脆不碰闪存，直接进 USB 启动：电脑上出现一个 U 盘，把 .uf2 文件拖进去，就写进了闪存。闪存里原来有没有程序都一样。",
      run: "没按键，bootrom 去闪存开头找引导程序，校验通过，就从闪存跑你的程序。电脑看到什么全看程序：可能是一个串口，也可能什么都没有。",
      blank: "闪存是空的：bootrom 等了 0.5 s 也没找到校验通过的引导程序，就自己进 USB 启动。所以一块全新的 Pico，不按键插上也是一个 U 盘。",
    },
  },
  en: {
    title: "Where the bootrom goes at power-up",
    hint: "Flip two switches: whether BOOTSEL is pressed, and whether the flash holds a program. Watch what the bootrom chooses and what the computer sees.",
    label: "The RP2040 bootrom's boot flow: first it checks whether BOOTSEL has pulled SS low, and if so it enters USB boot; otherwise it checks whether the flash holds a program that passes the check, runs it if so, and enters USB boot if there's none within 0.5 seconds",
    held: "Hold BOOTSEL while plugging in USB",
    programmed: "Program in the flash",
    start: "Power on, bootrom runs",
    ssLow: "Is SS pulled low?",
    hasProgram: "Valid program in flash?",
    run: "Run the program in flash",
    usbBoot: "USB boot",
    usbSee: ["Shows up as", "a USB drive"],
    yes: "yes",
    no: "no",
    wait: "0.5 s",
    bootsel: "BOOTSEL",
    flashFull: "U3 has a program",
    flashEmpty: "U3 is blank",
    path: "Bootrom path",
    pc: "Computer sees",
    pcDrive: "A USB drive",
    pcProgram: "Up to your program",
    notes: {
      held: "With BOOTSEL held, SW1 pulls SS low through R11. The bootrom sees that, leaves the flash alone and goes straight into USB boot: a USB drive appears on the computer, and dragging a .uf2 file onto it writes it into the flash. Whether the flash already had a program makes no difference.",
      run: "No button pressed, so the bootrom looks at the start of the flash for a boot program; it passes the check, and your program runs from the flash. What the computer sees is up to the program: maybe a serial port, maybe nothing at all.",
      blank: "The flash is empty: after 0.5 s the bootrom still hasn't found a boot program that passes the check, so it goes into USB boot on its own. That's why a brand-new Pico shows up as a USB drive even when you plug it in without pressing the button.",
    },
  },
}

function Box({ x, y, w, h, on, children }: { x: number; y: number; w: number; h: number; on: boolean; children: React.ReactNode }) {
  return (
    <g opacity={on ? 1 : 0.35}>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="var(--background)" stroke={on ? trace.good : undefined} strokeWidth={on ? 2 : undefined} />
      {children}
    </g>
  )
}

/** A flow arrow, green when the bootrom takes it. */
function Flow({ d, on }: { d: string; on: boolean }) {
  return <path d={d} stroke={on ? trace.good : "var(--muted-foreground)"} strokeWidth={on ? 2 : 1.4} opacity={on ? 1 : 0.5} />
}

export function PicoBootLab() {
  const t = useCopy(COPY)
  const [held, setHeld] = React.useState(false)
  const [programmed, setProgrammed] = React.useState(true)
  const reset = () => {
    setHeld(false)
    setProgrammed(true)
  }

  const path = held ? "held" : programmed ? "run" : "blank"
  const toUsb = path !== "run"
  const askFlash = !held

  return (
    <Lab title={t.title} hint={t.hint} onReset={reset}>
      <LabStage>
        <Schematic width={380} height={250} minScale={0.82} label={t.label}>
          {/* start → SS low? */}
          <Box x={20} y={12} w={180} h={32} on>
            <Label x={110} y={32.5}>
              {t.start}
            </Label>
          </Box>
          <Flow d="M110 44V64M106 58L110 64L114 58" on />
          <Box x={20} y={66} w={180} h={36} on>
            <Label x={110} y={88.5} weight={500}>
              {t.ssLow}
            </Label>
          </Box>

          {/* yes → USB boot */}
          <Flow d="M200 84H248M242 80L248 84L242 88" on={held} />
          <Label x={225} y={77} size={12} muted>
            {t.yes}
          </Label>

          {/* no → program in flash? */}
          <Flow d="M110 102V128M106 122L110 128L114 122" on={askFlash} />
          <Label x={118} y={120} anchor="start" size={12} muted>
            {t.no}
          </Label>
          <Box x={20} y={130} w={180} h={36} on={askFlash}>
            <Label x={110} y={152.5} weight={500}>
              {t.hasProgram}
            </Label>
          </Box>

          {/* no (after 0.5 s) → USB boot */}
          <Flow d="M200 148H248M242 144L248 148L242 152" on={path === "blank"} />
          <Label x={225} y={141} size={12} muted>
            {t.no}
          </Label>
          <Label x={225} y={164} size={12} color={path === "blank" ? trace.good : "var(--muted-foreground)"}>
            {t.wait}
          </Label>

          {/* yes → run */}
          <Flow d="M110 166V192M106 186L110 192L114 186" on={path === "run"} />
          <Label x={118} y={184} anchor="start" size={12} muted>
            {t.yes}
          </Label>
          <Box x={20} y={194} w={180} h={36} on={path === "run"}>
            <Label x={110} y={216.5} weight={500}>
              {t.run}
            </Label>
          </Box>

          {/* USB boot */}
          <Box x={250} y={60} w={115} h={96} on={toUsb}>
            <Label x={307.5} y={94} weight={600}>
              {t.usbBoot}
            </Label>
            <Label x={307.5} y={116} size={12} muted>
              {t.usbSee[0]}
            </Label>
            <Label x={307.5} y={132} size={12} muted>
              {t.usbSee[1]}
            </Label>
          </Box>

          {/* the button on SS, and what is in the flash */}
          <Label x={310} y={190} size={12} muted>
            {t.bootsel}
          </Label>
          <Label x={262} y={214} anchor="end" size={12}>
            SS
          </Label>
          <Wire points={[[266, 210], [280, 210]]} color={held ? trace.good : undefined} />
          <Switch x={310} y={210} closed={held} color={held ? trace.good : undefined} />
          <Wire points={[[340, 210], [350, 210]]} />
          <Ground x={350} y={210} />
          <Label x={300} y={244} size={12} muted>
            {programmed ? t.flashFull : t.flashEmpty}
          </Label>
        </Schematic>
      </LabStage>
      <LabControls>
        <SwitchField label={t.held} checked={held} onChange={setHeld} />
        <SwitchField label={t.programmed} checked={programmed} onChange={setProgrammed} />
      </LabControls>
      <LabReadouts>
        <Readout label={t.path} value={toUsb ? t.usbBoot : t.run} color={trace.good} />
        <Readout label={t.pc} value={toUsb ? t.pcDrive : t.pcProgram} />
      </LabReadouts>
      <LabNote tone={path === "run" ? "neutral" : "good"}>{t.notes[path]}</LabNote>
    </Lab>
  )
}
