import { centsAt, PRESETS, type PianoSettings } from './piano'

// Listening: finds one piano note at a time from microphone samples. Nothing is recorded or kept.

/** YIN pitch detection. Returns the frequency and how clear it is (0 to 1), or null when there is no clear pitch. */
export function yin(buf: Float32Array, sr: number, minHz = 60, maxHz = 1300): { hz: number; clarity: number } | null {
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

/** Size of the slice of sound looked at each time, about 85ms: long enough to tell two low keys apart */
export const FRAME = 4096


/** How strong each frequency is in a frame (a plain FFT with a Hann window). Bin k is k * sr / FRAME Hz. */
export function spectrum(buf: Float32Array): Float32Array {
  const n = buf.length
  const re = new Float32Array(n)
  const im = new Float32Array(n)
  for (let i = 0, j = 0; i < n; i++) {
    re[j] = buf[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n))
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1
    for (let k = 0; k < half; k++) {
      const c = Math.cos((-2 * Math.PI * k) / len)
      const s = Math.sin((-2 * Math.PI * k) / len)
      for (let i = k; i < n; i += len) {
        const r = re[i + half] * c - im[i + half] * s
        const m = re[i + half] * s + im[i + half] * c
        re[i + half] = re[i] - r
        im[i + half] = im[i] - m
        re[i] += r
        im[i] += m
      }
    }
  }
  const out = new Float32Array(n / 2)
  for (let i = 0; i < out.length; i++) out[i] = (4 * Math.hypot(re[i], im[i])) / n
  return out
}

/** How strong one frequency is in a short slice */
function strength(x: Float32Array, sr: number, hz: number): number {
  let re = 0
  let im = 0
  for (let i = 0; i < x.length; i++) {
    const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / x.length)
    re += w * x[i] * Math.cos((2 * Math.PI * hz * i) / sr)
    im += w * x[i] * Math.sin((2 * Math.PI * hz * i) / sr)
  }
  return (4 * Math.hypot(re, im)) / x.length
}

/** How much a slice of sound must gain over the 60ms before it to be a new press */
const SPIKE = 0.2

/** How much of a note must be left just after the press, for it to be a note and not a click */
const LASTS = 0.5

export type Heard = { midi: number; cents: number }

const midiToHz = (m: number) => 440 * 2 ** ((m - 69) / 12)

/**
 * Turns frames, about 21ms apart, into "a new note was played" events. Every event needs a fresh key press.
 * A clear single pitch is named directly. When notes run together (pedal, left hand) there is no single pitch,
 * so it looks for the note the player is meant to play among the sounds that just got louder.
 */
export class NoteDetector {
  /** Pitch class the player is meant to play next */
  expect: number | null = null
  /** The piano it listens to, and any cents to add to its tuning */
  piano: PianoSettings = PRESETS[0]
  tuning = 0
  /** Sounds quieter than this are the room, not the piano. Follows the room as it changes. */
  gate = 0.002
  /** The clearest single pitch in the last frame, for showing what the microphone hears */
  pitch: { hz: number; clarity: number } | null = null
  private floor = 0.0004
  private levels: number[] = []
  /** The last short slices, and frames since one of them gained a lot */
  private slices: Float32Array[] = []
  private sinceSpike = 99
  private specs: Float32Array[] = []
  /** Frames since the last key press, and whether that press still has to be named */
  private since = 99
  private open = false
  private before: Float32Array | null = null
  /** The sound of the press itself, to tell a note that rings on from a click that is over at once */
  private onset: Float32Array | null = null
  private cand = -1
  private run = 0
  private match = 0
  private last = -1
  private struck = false

  feed(buf: Float32Array, sr: number): Heard | null {
    // The newest slice shows a key press sooner than the whole frame does
    const level = rmsOf(buf.subarray(buf.length - 1024))
    // The microphone sends pure silence while it warms up, which says nothing about the room
    if (level > 1e-5) this.floor = Math.min(level, this.floor * 1.002)
    this.gate = Math.min(this.piano.softest, Math.max(0.0005, this.floor * 2.5))
    const low = this.levels.length ? Math.min(...this.levels) : 0
    this.levels = [...this.levels, level].slice(-4)
    // A press is a sudden spike. A note that only swells or beats as it rings has none
    if (this.spikes(spectrum(buf.subarray(buf.length - 1024)), sr)) this.sinceSpike = 0
    else this.sinceSpike++
    const spec = spectrum(buf)
    this.specs = [...this.specs, spec].slice(-7)
    this.since++

    const louder = level > low * 1.25 + this.gate * 0.3
    if (level > this.gate && this.sinceSpike < 3 && ((louder && this.since > 5) || (this.since > 9 && this.brighter(spec, sr)))) {
      this.since = 0
      this.struck = level > low * 1.5 + this.gate * 0.3
      this.open = true
      this.run = this.match = 0
      this.before = this.specs[Math.max(0, this.specs.length - 4)]
    }
    if (this.since === 2) this.onset = buf.slice(-2048)
    // Nearly silent again straight after the press: that was a click or a tap, not a key
    if (this.open && this.since === 4 && rmsOf(buf.subarray(buf.length - 2048)) < 0.3 * rmsOf(this.onset!)) this.open = false
    const p = level < this.gate ? null : yin(this.since < 5 ? buf.subarray(buf.length - 2048) : buf, sr, this.since < 5 ? 120 : 60)
    this.pitch = p
    // Give a press a third of a second to become clear
    if (!this.open || this.since < 2 || this.since > 16 || level < this.gate) return null

    const raw = p ? hzToMidi(p.hz) : 0
    const exact = raw - this.off(Math.round(raw - this.tuning / 100))
    const midi = Math.round(exact)
    const cents = Math.round((exact - midi) * 100)
    const clear = p !== null && Math.abs(cents) <= this.piano.tolerance
    this.run = clear && this.cand === midi ? this.run + 1 : clear ? 1 : 0
    this.cand = clear ? midi : -1
    const right = this.expect === null || midi % 12 === this.expect

    if (this.run >= 3 && right && this.grew(spec, sr, midi) && this.lasts(buf, sr, midi)) return this.name(midi, cents)
    const found = this.expect === null ? null : this.find(spec, sr, clear ? midi : null)
    this.match = found === null ? 0 : this.match + 1
    if (this.match >= 2 && this.since >= 4 && this.lasts(buf, sr, found!)) return this.name(found!, 0)
    // Only call a note wrong once the right one has had its chance
    if (this.run >= 4 && this.since >= 7 && !right && (this.struck || midi !== this.last) && this.grew(spec, sr, midi) && this.lasts(buf, sr, midi)) return this.name(midi, cents)
    return null
  }

  /** What this key is out of tune by, in semitones */
  private off(midi: number): number {
    return (this.tuning + centsAt(this.piano, midi)) / 100
  }

  /** How strong the 3rd, 5th and 6th overtones of a key are right now, next to the key itself */
  overtones(midi: number, sr: number): number[] {
    const spec = this.specs.at(-1)
    if (!spec) return [0, 0, 0]
    const own = this.at(spec, sr, midi) || 1
    return [19, 28, 31].map((h) => this.at(spec, sr, midi + h) / own)
  }

  private name(midi: number, cents: number): Heard {
    this.open = false
    this.last = midi
    return { midi, cents }
  }

  /** Strength of a frequency: the tallest bin within about a third of a semitone */
  private at(spec: Float32Array, sr: number, midi: number): number {
    const k = (midiToHz(midi + this.off(midi)) * FRAME) / sr
    let top = 0
    for (let i = Math.max(1, Math.floor(k * 0.982)); i <= Math.min(spec.length - 1, Math.ceil(k * 1.018)); i++) top = Math.max(top, spec[i])
    return top
  }

  /** True when this short slice holds far more sound, somewhere, than any of the three before it */
  private spikes(slice: Float32Array, sr: number): boolean {
    let up = 0
    let all = 0
    for (let k = Math.round((200 * 1024) / sr); k < (5000 * 1024) / sr; k++) {
      const was = Math.max(0, ...this.slices.map((s) => s[k]))
      up += Math.max(0, slice[k] - was)
      all += was
    }
    this.slices = [...this.slices, slice].slice(-3)
    return up > all * SPIKE
  }

  /** A key press adds sound across many frequencies, even when the total loudness hardly moves */
  private brighter(spec: Float32Array, sr: number): boolean {
    const old = this.specs[this.specs.length - 4]
    if (!old) return false
    let up = 0
    let all = 0
    for (let k = Math.floor((150 * FRAME) / sr); k < (4000 * FRAME) / sr; k++) {
      up += Math.max(0, spec[k] - old[k])
      all += old[k]
    }
    return up > all * this.piano.rise
  }

  /** True when this note is louder than before the press, so it isn't an older note still ringing */
  private grew(spec: Float32Array, sr: number, midi: number): boolean {
    if (this.struck && midi === this.last) return true // the same key again, struck before it had faded
    return [0, 12, 19].some((h) => this.at(spec, sr, midi + h) > 1.3 * this.at(this.before!, sr, midi + h) + this.gate * 0.1)
  }

  /** True when the note still rings after the press. A click, a tap or a knock has gone by then */
  private lasts(buf: Float32Array, sr: number, midi: number): boolean {
    if (this.since < 4) return false
    const tone = (x: Float32Array) => [0, 12, 19].reduce((sum, h) => sum + strength(x, sr, midiToHz(midi + h + this.off(midi + h))), 0)
    return tone(buf.subarray(buf.length - 2048)) > LASTS * tone(this.onset!)
  }

  /** Looks for the expected note among the sounds that grew with this press */
  private find(spec: Float32Array, sr: number, heard: number | null): number | null {
    const up = spec.map((v, k) => Math.max(0, v - 1.15 * this.before![k]))
    let top = 0
    for (let k = Math.floor((100 * FRAME) / sr); k < (2200 * FRAME) / sr; k++) top = Math.max(top, up[k])
    if (top < this.gate * 0.3) return null
    /** Height of the peak that sits on this key, or 0 when the nearest peak belongs to the key next door */
    const peak = (m: number) => {
      const mid = (midiToHz(m + this.off(m)) * FRAME) / sr
      let k = Math.round(mid)
      for (let i = Math.floor(mid * 0.97); i <= Math.ceil(mid * 1.03); i++) if (up[i] > up[k]) k = i
      const [l, c, r] = [up[k - 1], up[k], up[k + 1]]
      if (c < l || c < r || c === 0) return 0
      const exact = k + (l - r) / (2 * (l - 2 * c + r) || 1)
      return Math.abs(12 * Math.log2(exact / mid)) < 0.42 ? c : 0
    }
    for (let m = 48 + this.expect!; m <= 96; m += 12) {
      const own = peak(m)
      if (own < top * 0.2) continue
      // The 3rd, 5th and 6th overtones of a lower key land on other note names
      if ([19, 28, 31].some((h, i) => peak(m - h) * this.piano.overtones[i] > own)) continue
      if (heard !== null && heard % 12 !== this.expect && peak(heard) > own * 0.1 && [19, 28, 31, 34].some((h) => heard + h === m)) continue
      return m
    }
    return null
  }
}
