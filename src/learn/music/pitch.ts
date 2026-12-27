// Listening: finds one piano note at a time from microphone samples. Nothing is recorded or kept.

/** YIN pitch detection. Returns the frequency and how clear it is (0 to 1), or null when there is no clear pitch. */
export function yin(buf: Float32Array, sr: number, minHz = 120, maxHz = 1300): { hz: number; clarity: number } | null {
  const half = Math.floor(buf.length / 2)
  const minTau = Math.max(2, Math.floor(sr / maxHz))
  const maxTau = Math.min(half - 1, Math.ceil(sr / minHz))
  const d = new Float32Array(maxTau + 1)
  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0
    for (let i = 0; i < half; i++) {
      const x = buf[i] - buf[i + tau]
      sum += x * x
    }
    d[tau] = sum
  }
  let run = 0
  const cm = new Float32Array(maxTau + 1)
  cm[0] = 1
  for (let tau = 1; tau <= maxTau; tau++) {
    run += d[tau]
    cm[tau] = run === 0 ? 1 : (d[tau] * tau) / run
  }
  let tau = -1
  for (let t = minTau; t <= maxTau; t++) {
    if (cm[t] < 0.15) {
      while (t + 1 <= maxTau && cm[t + 1] < cm[t]) t++
      tau = t
      break
    }
  }
  if (tau < 0) return null
  // Parabolic fit for a finer answer
  let better = tau
  if (tau > 1 && tau < maxTau) {
    const a = cm[tau - 1], b = cm[tau], c = cm[tau + 1]
    const den = a - 2 * b + c
    if (den !== 0) better = tau + (a - c) / (2 * den)
  }
  return { hz: sr / better, clarity: 1 - cm[tau] }
}

export const rmsOf = (buf: Float32Array) => {
  let s = 0
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]
  return Math.sqrt(s / buf.length)
}

export const hzToMidi = (hz: number) => 69 + 12 * Math.log2(hz / 440)

export type Heard = { midi: number; cents: number }

/**
 * Turns frames, about 21ms apart, into "a new note was played" events. It wants a fresh key press and a
 * steady pitch, so one long note, or an older note still ringing, is not counted again.
 */
export class NoteDetector {
  minRms = 0.006
  /** Pitch class the player is meant to play next. It gets the benefit of the doubt when the notes run together. */
  expect: number | null = null
  /** How far the whole piano is out of tune, in cents */
  tuning = 0
  private cand = -1
  private run = 0
  private heard: number[] = []
  private recent: number[] = []
  private onset = true
  private settle = 0
  private cooldown = 0
  private quiet = 0

  feed(buf: Float32Array, sr: number): Heard | null {
    // The newest slice shows a key press sooner than the whole frame does
    const level = rmsOf(buf.subarray(buf.length - 1024))
    const low = this.recent.length ? Math.min(...this.recent) : 0
    if (this.cooldown > 0) this.cooldown--
    else if (level > this.minRms && level > low * 1.4 + 0.002) {
      this.onset = true
      this.cooldown = 5
      // Wait until the frame no longer holds the sound from before the press
      this.settle = 3
      this.run = 0
    }
    this.recent.push(level)
    if (this.recent.length > 4) this.recent.shift()
    if (level < this.minRms) {
      this.run = 0
      if (++this.quiet > 2) this.heard = []
      return null
    }
    this.quiet = 0
    if (this.settle > 0) {
      this.settle--
      return null
    }
    const p = yin(buf, sr)
    if (!p) {
      this.run = 0
      return null
    }
    const exact = hzToMidi(p.hz) - this.tuning / 100
    const midi = Math.round(exact)
    const cents = Math.round((exact - midi) * 100)
    // Between two keys: could be either, so it is not a note yet
    if (Math.abs(cents) > 42) {
      this.run = 0
      return null
    }
    this.run = this.cand === midi ? this.run + 1 : 1
    this.cand = midi
    if (this.run < 3) return null
    if (!this.onset) {
      const wanted = this.expect !== null && midi % 12 === this.expect && midi !== this.heard.at(-1)
      if (!wanted && this.heard.includes(midi)) return null
    }
    this.onset = false
    this.heard = [...this.heard, midi].slice(-3)
    return { midi, cents }
  }
}
