import { isPlayed, keyFor, parsePitch, pitchFrom, toText, type Keyboard, type Note, type Pitch, type Song } from './song'

const MAX_NOTES = 8

/** A first white key that puts every pitch on 8 white keys, or null. C is preferred because it is easy to find. */
function firstKey(ps: Pitch[]): Pitch | null {
  if (!ps.length) return parsePitch('C4')
  const low = Math.min(...ps.map((p) => p.midi))
  const white = [1, 3, 6, 8, 10].includes(low % 12) ? low - 1 : low
  return [60, 72, white].map((m) => pitchFrom(m)).find((f) => ps.every((p) => keyFor(p.midi, f))) ?? null
}

/** Lays bars of notes out on keyboards: one or two whole bars each, split only when a bar can't fit. */
export function layOut(bars: Note[][]): Keyboard[] {
  const out: Keyboard[] = []
  const fit = (ns: Note[]) => (ns.length <= MAX_NOTES ? firstKey(ns.flatMap((n) => (n.tune ? [n.tune] : []))) : null)
  let held: Note[] = []
  let count = 0
  const flush = () => {
    if (held.length) out.push({ first: fit(held)!, notes: held })
    held = []
    count = 0
  }
  for (const b of bars) {
    if (!b.length) continue
    b[b.length - 1].barEnd = true
    if (count < 2 && fit([...held, ...b])) {
      held = [...held, ...b]
      count++
      continue
    }
    flush()
    for (const n of b) {
      if (held.length && !fit([...held, n])) flush()
      held.push(n)
    }
    count = 1
  }
  flush()
  return out
}

const LONGEST = 10

/**
 * The song split where its phrases end, so playing doesn't stop in the middle of one. A phrase tends to end on a long
 * note or before a rest, and to start at the same place in the bar as the song does, which is before the bar line
 * when the song opens with a short bar. Every way of splitting it is weighed up, and the smoothest wins.
 */
export function phrased(song: Song): Song {
  // Rests and tied notes stay with the note before them
  const groups: Note[][] = []
  for (const n of song.keyboards.flatMap((k) => k.notes)) {
    if (isPlayed(n) && groups.some((g) => g.some(isPlayed))) groups.push([n])
    else if (groups.length) groups.at(-1)!.push(n)
    else groups.push([n])
  }
  const played = groups.map((g) => g.find(isPlayed))
  if (played.some((n) => !n)) return song
  const barLen = (song.beats * 4) / song.unit
  const compound = song.unit === 8 && song.beats % 3 === 0
  const opening = groups.flat().filter((n) => n.bar === 0).reduce((t, n) => t + n.len, 0)
  const pickup = opening < barLen - 1e-3 ? opening : 0
  const long = groups.map((g) => g.reduce((t, n) => t + n.len, 0))

  /** How rough it is to stop just before note i */
  const rough = (i: number) => {
    const at = played[i]!.start + pickup
    const onBar = Math.abs(at % barLen) < 1e-3
    const bar = played[i]!.bar + Math.round(at / barLen) - (pickup ? 1 : 0)
    const near = long.slice(Math.max(0, i - 4), i + 3).sort((a, b) => a - b)
    const usual = near[Math.floor(near.length / 2)]
    let cost = 5
    if (onBar) cost -= bar % 2 ? 2 : 3
    else if (compound && played[i]!.start % 1.5 < 1e-3) cost -= 1.5
    if (long[i - 1] >= usual * 1.5) cost -= long[i - 1] >= Math.max(3, usual * 3) ? 3 : 1.5
    if (long[i - 1] > long[i]) cost -= long[i - 1] >= 3 && long[i - 1] >= long[i] * 3 ? 2 : 0.5
    if (groups[i - 1].some((n) => n.rest)) cost -= 1.5
    return Math.max(0, cost)
  }
  const size = (n: number) => (n < 3 ? 4 : n < 4 ? 2 : n < 9 ? 0 : (n - 8) / 2)

  const best: { cost: number; from: number }[] = [{ cost: 0, from: 0 }]
  for (let end = 1; end <= groups.length; end++) {
    best[end] = { cost: Infinity, from: end - 1 }
    for (let from = end - 1; from >= Math.max(0, end - LONGEST); from--) {
      if (!firstKey(played.slice(from, end).map((n) => n!.tune!))) break
      const cost = best[from].cost + size(end - from) + (from ? rough(from) : 0)
      if (cost < best[end].cost) best[end] = { cost, from }
    }
  }
  const keyboards: Keyboard[] = []
  for (let end = groups.length; end > 0; end = best[end].from) {
    const { from } = best[end]
    keyboards.unshift({ first: firstKey(played.slice(from, end).map((n) => n!.tune!))!, notes: groups.slice(from, end).flat() })
  }
  return { ...song, keyboards }
}

/** A song in the saved format, from a plain run of notes: "E4:1 F4:0.5 / G4:2 /" */
export function songText(title: string, time: string, tempo: number, notes: string): string {
  const [beats, unit] = time.split('/').map(Number)
  const bars = notes.split('/').map((b) =>
    b.trim().split(/\s+/).filter(Boolean).map((t): Note => {
      const [name, len] = t.split(':')
      const tied = name.startsWith('~')
      const rest = name === 'R'
      return { rest, tied, len: Number(len ?? 1), tune: rest ? undefined : parsePitch(name.replace('~', ''))!, extra: [], bar: 0, start: 0 }
    }),
  )
  return toText({ title, beats, unit, tempo, keyboards: layOut(bars) })
}
