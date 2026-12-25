import * as React from "react"
import { diffCircuits, type Changes } from "./diff"
import { parseCircuit, type Circuit } from "./parse"

/*
 * The circuits the tutor has drawn this visit, oldest first, and which one 电路台 shows. The answer's block and the
 * page are in different trees (the panel and the main area), so they meet here. Nothing is stored: a conversation
 * keeps its own drawings, and opening one again puts it back.
 */

export interface Drawn {
  source: string
  /** What it changed from the drawing before it, when it is a version of that one. */
  changes: Changes | null
}

interface State {
  drawn: Drawn[]
  /** Which of `drawn` the page shows, or null for a built-in circuit. */
  shown: number | null
}

let state: State = { drawn: [], shown: null }
const listeners = new Set<() => void>()
const set = (next: State) => {
  state = next
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export const useBench = () => React.useSyncExternalStore(subscribe, () => state, () => state)

const MAX = 30
const cache = new Map<string, Circuit>()
/** Parsed once per text: an answer re-renders many times while it streams. */
export function circuitOf(source: string): Circuit {
  let c = cache.get(source)
  if (!c) {
    if (cache.size > 60) cache.clear()
    cache.set(source, (c = parseCircuit(source)))
  }
  return c
}

/** Remember a drawing (once), compared with the one before it. Returns its place. */
function remember(source: string, fresh: boolean): number {
  const at = state.drawn.findIndex((d) => d.source === source)
  if (at >= 0) return at
  const last = state.drawn.at(-1)
  // only an answer that has just arrived is a change to the last drawing; an old one opened again is just old
  const changes = fresh && last ? diffCircuits(circuitOf(last.source), circuitOf(source)) : null
  const drawn = [...state.drawn, { source, changes }].slice(-MAX)
  set({ drawn, shown: state.shown === null ? null : Math.max(0, state.shown - (state.drawn.length + 1 - drawn.length)) })
  return drawn.length - 1
}

export const bench = {
  /** A drawing has just arrived in an answer: it takes the page. */
  arrive(source: string) {
    const at = remember(source, true)
    set({ ...state, shown: at })
  },
  /** The reader opens one. */
  show(source: string) {
    const at = remember(source, false)
    set({ ...state, shown: at })
  },
  go(index: number | null) {
    set({ ...state, shown: index })
  },
  changesOf: (source: string) => state.drawn.find((d) => d.source === source)?.changes ?? null,
  /** Tests start from nothing. */
  reset() {
    cache.clear()
    set({ drawn: [], shown: null })
  },
}
