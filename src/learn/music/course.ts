import { isPlayed, partsOf, type Song } from './song'

/**
 * One step on the way to knowing a song.
 * listen: hear a part. learn: one keyboard, with help and then from memory. join: two keyboards in a row.
 * part: a whole part. song: all of it.
 */
export type CourseStep = { kind: 'listen' | 'learn' | 'join' | 'part' | 'song'; kbs: number[]; part: number; title: string; goal: number; note?: string }

/** Builds the course from the song's own keyboards, part by part (a part is about 8 bars) */
export function courseOf(song: Song): { parts: ReturnType<typeof partsOf>; steps: CourseStep[] } {
  const parts = partsOf(song)
  const all = parts.flatMap((p) => p.kbs)
  const num = (kb: number) => all.indexOf(kb) + 1
  const seen = new Map<string, number>()
  const steps = parts.flatMap(({ kbs, from, to }, part): CourseStep[] => {
    const bars = `bars ${from} to ${to}`
    const out: CourseStep[] = [{ kind: 'listen', kbs, part, title: `Listen to ${bars}`, goal: 1 }]
    kbs.forEach((kb, i) => {
      // Tunes repeat themselves, so the same notes are only learned once
      const same = song.keyboards[kb].notes.filter(isPlayed).map((n) => `${n.tune.midi}:${n.len}`).join()
      const twin = seen.get(same)
      if (twin === undefined) out.push({ kind: 'learn', kbs: [kb], part, title: `Keyboard ${num(kb)}`, goal: 3 })
      if (twin === undefined) seen.set(same, num(kb))
      if (i > 0 && kbs.length > 2) out.push({ kind: 'join', kbs: [kbs[i - 1], kb], part, title: `Keyboards ${num(kbs[i - 1])} and ${num(kb)}`, goal: 1, note: twin === undefined ? undefined : `${num(kb)} is the same as ${twin}` })
    })
    if (kbs.length > 1) out.push({ kind: 'part', kbs, part, title: parts.length > 1 ? `All of ${bars}` : 'The whole song', goal: 2 })
    return out
  })
  if (parts.length > 1) steps.push({ kind: 'song', kbs: all, part: parts.length - 1, title: 'The whole song', goal: 1 })
  return { parts, steps }
}

/** A long run can have the odd slip and still count, because the microphone isn't perfect */
export const isClean = (slips: number, notes: number) => slips <= Math.floor(notes / 12)

/** The note that went wrong most, with the one before and after it, to practise on its own */
export function trickyBit(misses: Map<number, number>, notes: number): [number, number] | null {
  const worst = [...misses].filter(([i]) => i < notes).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]
  // A handful of notes is as quick to play again in full
  if (!worst || notes < 5) return null
  return [Math.max(0, worst[0] - 1), Math.min(notes, worst[0] + 2)]
}

/** Where the player is in the course, kept on the phone */
export type Place = { step: number; clean: number; done: number[] }
const key = (id: string) => `leap-learn:${id}`

export function savedPlace(id: string, steps: CourseStep[]): Place {
  try {
    const p = JSON.parse(localStorage.getItem(key(id)) ?? 'null') as Place | null
    if (p && Number.isInteger(p.step) && p.step < steps.length && Array.isArray(p.done)) return { step: p.step, clean: p.clean || 0, done: p.done.filter((d) => d < steps.length) }
    // The older 8 bars at a time mode only knew which part it was on
    const old = JSON.parse(localStorage.getItem(`leap-parts:${id}`) ?? 'null') as { part: number } | null
    const step = Math.max(0, steps.findIndex((s) => s.part === (old?.part ?? 0)))
    return { step, clean: 0, done: Array.from({ length: step }, (_, i) => i) }
  } catch {
    return { step: 0, clean: 0, done: [] }
  }
}

export function savePlace(id: string, p: Place) {
  try {
    localStorage.setItem(key(id), JSON.stringify(p))
  } catch {
    // Not remembered, still works
  }
}

/** A song gets a new id when it is added to the library, and its progress goes with it */
export function copyPlace(from: string, to: string) {
  try {
    const p = localStorage.getItem(key(from))
    if (p) localStorage.setItem(key(to), p)
  } catch {
    // Not remembered
  }
}

export const AUTO = 'leap-auto-listen'
export const autoListen = () => {
  try {
    return localStorage.getItem(AUTO) !== 'off'
  } catch {
    return true
  }
}
