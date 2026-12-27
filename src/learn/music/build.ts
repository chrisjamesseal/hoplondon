import { keyFor, parsePitch, pitchFrom, toText, type Keyboard, type Note, type Pitch } from './song'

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
