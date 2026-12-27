import { isPlayed, type Song } from './song'

/** One step on the way to knowing a song: hear it, learn a part with help and then from memory, play it all */
export type CourseStep = { kind: 'listen' | 'learn' | 'song'; kbs: number[]; title: string; goal: number }

/** Builds the course from the song's own keyboards. Each one is a part to learn */
export function courseOf(song: Song): CourseStep[] {
  const all = song.keyboards.flatMap((k, kb) => (k.notes.some(isPlayed) ? [kb] : []))
  const seen = new Set<string>()
  // Tunes repeat themselves, so the same notes are only learned once
  const parts = all.filter((kb) => {
    const same = song.keyboards[kb].notes.filter(isPlayed).map((n) => `${n.tune.midi}:${n.len}`).join()
    return !seen.has(same) && seen.add(same)
  })
  return [
    { kind: 'listen', kbs: all, title: 'Listen to the Song', goal: 1 },
    ...parts.map((kb, i): CourseStep => ({ kind: 'learn', kbs: [kb], title: `Part ${i + 1}`, goal: 3 })),
    ...(all.length > 1 ? [{ kind: 'song', kbs: all, title: 'Play the Full Song', goal: 1 } as const] : []),
  ]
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
    const p = JSON.parse(localStorage.getItem(key(id)) ?? 'null') as (Place & { v?: number }) | null
    // Places saved before version 2 counted different steps
    if (p?.v === 2 && p.step < steps.length) return { step: p.step, clean: p.clean, done: p.done.filter((d) => d < steps.length) }
  } catch {
    // Starts from the first step
  }
  return { step: 0, clean: 0, done: [] }
}

export function savePlace(id: string, p: Place) {
  try {
    localStorage.setItem(key(id), JSON.stringify({ ...p, v: 2 }))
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
