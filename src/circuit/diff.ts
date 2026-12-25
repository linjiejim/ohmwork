import type { Circuit, Part } from "./parse.ts"

/** What changed between two versions of a circuit, by designator. */
export interface Changes {
  added: string[]
  changed: string[]
  removed: string[]
}

/** Null when `after` isn't a version of `before` at all: most of what was there has to be there still. */
export function diffCircuits(before: Circuit, after: Circuit): Changes | null {
  const kept = [...after.parts.values()].filter((p) => before.parts.get(p.id)?.kind === p.kind)
  if (!kept.length || kept.length < before.parts.size * 0.6) return null
  const added = [...after.parts.values()].filter((p) => before.parts.get(p.id)?.kind !== p.kind).map((p) => p.id)
  const removed = [...before.parts.keys()].filter((id) => !after.parts.has(id))
  const changed = kept.filter((p) => p.value !== before.parts.get(p.id)!.value || moved(p, before, after)).map((p) => p.id)
  return added.length || removed.length || changed.length ? { added, changed, removed } : null
}

/**
 * Is a pin on another node now? Nodes are told apart by what else is on them, not by name: renaming a net isn't a
 * change, and neither is a new part joining one.
 */
function moved(p: Part, before: Circuit, after: Circuit) {
  const mates = (c: Circuit, net: string | null, others: Circuit) =>
    net === null ? "" : c.nets.get(net)!.kind !== "signal" ? net : c.nets.get(net)!.pins.filter((q) => q.part !== p.id && others.parts.get(q.part)?.kind === c.parts.get(q.part)!.kind).map((q) => `${q.part}.${q.pin}`).sort().join()
  const old = before.parts.get(p.id)!
  return p.pins.some((pin) => {
    const was = old.pins.find((q) => q.name === pin.name)
    return !was || (was.net !== pin.net && mates(before, was.net, after) !== mates(after, pin.net, before))
  })
}
