// What Leap knows about the piano it listens to. Ready made ones are starting points, a synced one is measured.

export type PianoSettings = {
  /** How far the whole piano is out of tune, in cents */
  tuning: number
  /** What single keys add to that: key and cents, low to high */
  keys: [number, number][]
  /** How far a key may be from its note, in cents */
  tolerance: number
  /** How much brighter the sound must get to count as a key press */
  rise: number
  /** The most the 3rd, 5th and 6th overtones of a key can weigh against the key itself */
  overtones: [number, number, number]
  /** The listening gate never goes above this, so the softest playing still gets through */
  softest: number
}
export type Piano = PianoSettings & { id: string; name: string; hint?: string; synced?: string }

const BASE: PianoSettings = { tuning: 0, keys: [], tolerance: 42, rise: 0.3, overtones: [2, 2, 2], softest: 0.004 }

export const PRESETS: Piano[] = [
  { ...BASE, id: 'upright', name: 'Upright piano', hint: 'A good place to start' },
  { ...BASE, id: 'grand', name: 'Grand piano', hint: 'Notes ring for longer', rise: 0.25 },
  { ...BASE, id: 'digital', name: 'Digital piano', hint: 'Always in tune', tolerance: 38 },
  { ...BASE, id: 'keyboard', name: 'Small keyboard', hint: 'Small speakers, quieter low notes', tolerance: 38, softest: 0.002 },
]

/** Cents to allow for on one key, read off between the keys that were measured */
export function centsAt(p: PianoSettings, midi: number): number {
  const k = p.keys
  if (!k.length) return p.tuning
  if (midi <= k[0][0]) return p.tuning + k[0][1]
  for (let i = 1; i < k.length; i++) {
    if (midi <= k[i][0]) return p.tuning + k[i - 1][1] + ((k[i][1] - k[i - 1][1]) * (midi - k[i - 1][0])) / (k[i][0] - k[i - 1][0])
  }
  return p.tuning + k[k.length - 1][1]
}

export const median = (x: number[]) => [...x].sort((a, b) => a - b)[Math.floor(x.length / 2)] ?? 0
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

/** One key as the microphone heard it during a sync */
export type Reading = { midi: number; cents: number; loud: number; overtones: number[] }
export type SyncResult = { settings: PianoSettings; tuning: number; quiet: boolean; noisy: boolean }

export function learnPiano(readings: Reading[], room: number, soft: number | null): SyncResult {
  const tuning = Math.round(median(readings.map((r) => r.cents)))
  // A key far away from all the others was probably a slip
  const keys = readings
    .filter((r) => Math.abs(r.cents - tuning) <= 30)
    .sort((a, b) => a.midi - b.midi)
    .map((r): [number, number] => [r.midi, Math.round(r.cents - tuning)])
  const loud = median(readings.map((r) => r.loud))
  // Twice the strongest one measured, because a harder press is brighter
  const over = (i: number) => clamp(2 * Math.max(...readings.map((r) => r.overtones[i])), 0.4, 2)
  return {
    settings: { ...BASE, tuning, keys, overtones: [over(0), over(1), over(2)], softest: clamp((soft ?? loud * 0.25) * 0.4, 0.0006, 0.006) },
    tuning,
    quiet: loud < 0.004 || loud < room * 6,
    noisy: room > 0.004,
  }
}
