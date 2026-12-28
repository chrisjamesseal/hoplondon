import { isPlayed, type Song } from './song'

/** One step on the way to knowing a song: hear it, repeat a part with the next key lit, play two parts from memory, play it all */
export type CourseStep = { kind: 'listen' | 'learn' | 'memory' | 'song'; kbs: number[]; title: string; goal: number }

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
    ...parts.flatMap((kb, i): CourseStep[] => {
      const learn: CourseStep = { kind: 'learn', kbs: [kb], title: `Part ${i + 1}`, goal: 3 }
      // Memory comes after every second part, so there is plenty of repeating first
      if (i % 2) return [learn, { kind: 'memory', kbs: [parts[i - 1], kb], title: `Parts ${i} and ${i + 1}`, goal: 2 }]
      return i === parts.length - 1 ? [learn, { kind: 'memory', kbs: [kb], title: `Part ${i + 1}`, goal: 2 }] : [learn]
    }),
    ...(all.length > 1 ? [{ kind: 'song', kbs: all, title: 'Play the Full Song', goal: 1 } as const] : []),
  ]
}

/** One slip still counts, and a long run can have a few, because the microphone isn't perfect */
export const isClean = (slips: number, notes: number) => slips <= Math.max(1, Math.floor(notes / 12))

/** Where the player is in the course, kept on the phone */
export type Place = { step: number; clean: number; done: number[] }
const key = (id: string) => `leap-learn:${id}`

export function savedPlace(id: string, steps: CourseStep[]): Place {
  try {
    const p = JSON.parse(localStorage.getItem(key(id)) ?? 'null') as (Place & { v?: number }) | null
    if (p?.v === 2) {
      // Version 2 had no memory steps
      const now = steps.flatMap((s, i) => (s.kind === 'memory' ? [] : [i]))
      return { step: now[p.step] ?? 0, clean: 0, done: p.done.flatMap((d) => now[d] ?? []) }
    }
    if ((p?.v === 3 || p?.v === 4) && p.step < steps.length) return { step: p.step, clean: p.clean, done: p.done.filter((d) => d < steps.length) }
  } catch {
    // Starts from the first step
  }
  return { step: 0, clean: 0, done: [] }
}

export function savePlace(id: string, p: Place) {
  try {
    localStorage.setItem(key(id), JSON.stringify({ ...p, v: 4 }))
  } catch {
    // Not remembered, still works
  }
}

/** Up to version 3, songs were split by bars and not phrases. Finds the same spot in the new parts, once */
export function movePlace(id: string, was: Song, song: Song) {
  try {
    const v = (JSON.parse(localStorage.getItem(key(id)) ?? 'null') as { v?: number } | null)?.v
    if (!v || v > 3) return
    const old = courseOf(was)
    const now = courseOf(song)
    const p = savedPlace(id, old)
    const count = (s: Song, kbs: number) => s.keyboards.slice(0, kbs).flatMap((k) => k.notes.filter(isPlayed)).length
    const at = count(was, old[p.step].kbs.at(-1)!)
    const kind = old[p.step].kind
    const step = kind === 'listen' ? 0 : kind === 'song' ? now.length - 1 : now.findIndex((s) => s.kind === kind && count(song, s.kbs.at(-1)! + 1) > at)
    const to = step < 0 ? now.length - 1 : step
    const all = p.done.includes(old.length - 1)
    savePlace(id, { step: to, clean: 0, done: now.flatMap((_, i) => (all || (p.done.length && i < to) ? [i] : [])) })
  } catch {
    // Starts from the first step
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
