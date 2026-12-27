import { describe, expect, it } from 'vitest'
import { learnPiano, type Piano, PRESETS } from './piano'
import { FRAME, NoteDetector, yin, hzToMidi } from './pitch'

const SR = 48000
const N = FRAME
const HOP = 1024
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)

/** A piano like tone: a few harmonics that fade away. Returns samples for `secs` seconds. */
function tone(midi: number, secs: number, amp = 0.2, detune = 0): Float32Array {
  const out = new Float32Array(Math.round(secs * SR))
  const f = hz(midi + detune / 100)
  for (let i = 0; i < out.length; i++) {
    const t = i / SR
    const env = Math.min(1, t * 400) * Math.exp(-t * 1.2)
    out[i] = amp * env * (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(4 * Math.PI * f * t) + 0.25 * Math.sin(6 * Math.PI * f * t))
  }
  return out
}
const silence = (secs: number) => new Float32Array(Math.round(secs * SR))
const join = (...parts: Float32Array[]) => {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0))
  let o = 0
  for (const p of parts) (out.set(p, o), (o += p.length))
  return out
}
/** Two notes, the second played while the first still rings */
function over(first: number, second: number, amp = 0.2): Float32Array {
  const sig = join(silence(0.2), tone(first, 1.6, amp), silence(0.2))
  const next = tone(second, 1, amp)
  const at = Math.round(0.8 * SR)
  for (let i = 0; i < next.length; i++) sig[at + i] += next[i]
  return sig
}
function run(signal: Float32Array, expect: number[] = []): number[] {
  const det = new NoteDetector()
  det.expect = expect.length ? expect[0] % 12 : null
  const heard: number[] = []
  for (let s = 0; s + N <= signal.length; s += HOP) {
    const h = det.feed(signal.subarray(s, s + N), SR)
    if (h) heard.push(h.midi)
    if (h && expect.length) det.expect = (expect[heard.length] ?? expect.at(-1)!) % 12
  }
  return heard
}

describe('pitch', () => {
  it('names every note from C4 to B5', () => {
    for (let m = 60; m <= 83; m++) {
      const r = yin(tone(m, 0.3).subarray(2000, 2000 + N), SR)
      expect(r, `midi ${m}`).not.toBeNull()
      expect(Math.round(hzToMidi(r!.hz))).toBe(m)
    }
  })
  it('hears a note that is 30 cents flat as the right note', () => {
    expect(run(join(silence(0.2), tone(66, 1, 0.2, -30), silence(0.3)))).toEqual([66])
  })
  it('hears right and wrong notes in order', () => {
    expect(run(join(silence(0.2), tone(62, 0.8), silence(0.3), tone(66, 0.8), silence(0.3), tone(71, 0.8), silence(0.3)))).toEqual([62, 66, 71])
  })
  it('counts a long held note once', () => {
    expect(run(join(silence(0.2), tone(62, 3), silence(0.3)))).toEqual([62])
  })
  it('counts the same note played twice as two', () => {
    expect(run(join(silence(0.2), tone(62, 0.6), silence(0.15), tone(62, 0.6), silence(0.3)))).toEqual([62, 62])
  })
  it('counts the same note repeated with no gap as two, and ignores ringing', () => {
    expect(run(join(silence(0.2), tone(62, 1.2).subarray(0, SR / 2), tone(62, 0.6, 0.3), silence(0.3)))).toEqual([62, 62])
  })
  it('hears a new note over an old one that still rings', () => {
    const old = tone(62, 2, 0.12)
    const sig = join(silence(0.2), old, silence(0.3))
    const next = tone(66, 0.8, 0.25)
    const at = Math.round(0.8 * SR)
    for (let i = 0; i < next.length; i++) sig[at + i] += next[i]
    expect(run(sig)).toEqual([62, 66])
  })
  it('hears the next note while the last one rings at the same loudness', () => {
    // From Chris's piano: A was heard as D, or not at all after F
    for (const [a, b] of [[62, 69], [65, 69], [68, 69], [66, 61], [69, 74]]) expect(run(over(a, b), [a, b]).map((m) => m % 12), `${a} then ${b}`).toEqual([a % 12, b % 12])
  })
  it('does not take a wrong key for the right one', () => {
    for (const wrong of [67, 68, 70, 71, 74, 76, 62]) expect(run(over(65, wrong), [65, 69]).slice(1).map((m) => m % 12), `played ${wrong}`).not.toContain(9)
  })
  it('hears a very quiet piano', () => {
    expect(run(join(silence(0.2), tone(65, 0.8, 0.004), silence(0.3), tone(69, 0.8, 0.004), silence(0.2)))).toEqual([65, 69])
  })
  it('hears low notes', () => {
    expect(run(join(silence(0.2), tone(40, 0.8), silence(0.3), tone(45, 0.8), silence(0.2)))).toEqual([40, 45])
  })
  it('ignores silence and noise that is not a note', () => {
    expect(run(silence(1))).toEqual([])
    const noise = new Float32Array(SR)
    let seed = 1
    for (let i = 0; i < noise.length; i++) (seed = (seed * 16807) % 2147483647, (noise[i] = 0.03 * (seed / 2147483647 - 0.5)))
    expect(run(noise)).toEqual([])
  })
  it('counts one press once, even when the note swells as it rings', () => {
    for (const m of [60, 67, 72, 81]) {
      const note = join(silence(0.3), tone(m, 2.5), silence(0.2)).map((x, i) => x * (1 + 0.25 * Math.sin((2 * Math.PI * 2 * i) / SR)))
      expect(run(note, [m, m]), `${m}`).toEqual([m])
      expect(run(note, [m, m + 12]), `${m} then an octave up`).toEqual([m])
      expect(run(join(note.slice(0, 1.5 * SR), tone(m, 1)), [m, m]), `${m} twice`).toEqual([m, m])
    }
  })
  it('ignores clicks and taps, whatever note it waits for', () => {
    // A short burst with its own pitch, gone after about 15ms
    const click = (f: number) => {
      const out = silence(0.6)
      for (let i = 0; i < 0.1 * SR; i++) out[i] = 0.3 * Math.exp(-i / SR / 0.008) * Math.sin((2 * Math.PI * f * i) / SR)
      return out
    }
    for (let n = 0; n < 12; n++) {
      const f = hz(72 + n)
      expect(run(join(silence(0.3), click(f), click(f * 2)), [60 + n]), `${n}`).toEqual([])
      expect(run(join(silence(0.3), click(f), tone(60 + n, 0.6)), [60 + n]), `${n}`).toEqual([60 + n])
    }
  })
})

describe('synced piano', () => {
  const read = (midi: number, cents: number) => ({ midi, cents, loud: 0.05, overtones: [0.2, 0.05, 0.05] })
  it('allows for a piano that is well below pitch', () => {
    const flat = (m: number) => join(silence(0.2), tone(m, 0.8, 0.2, -46), silence(0.2))
    const det = (piano?: ReturnType<typeof learnPiano>['settings']) => {
      const d = new NoteDetector()
      if (piano) d.piano = piano
      const sig = flat(69)
      const heard: number[] = []
      for (let s = 0; s + N <= sig.length; s += HOP) {
        const h = d.feed(sig.subarray(s, s + N), SR)
        if (h) heard.push(h.midi)
      }
      return heard
    }
    expect(det()).toEqual([])
    expect(det(learnPiano([read(48, -44), read(60, -45), read(72, -47), read(84, -48)], 0.0004, 0.01).settings)).toEqual([69])
  })
  it('leaves out a key that was a slip, and says when the piano is too quiet or the room too loud', () => {
    const r = learnPiano([read(48, -10), read(60, -12), read(64, 45), read(72, -11)], 0.0004, 0.01)
    expect(r.tuning).toBe(-10)
    expect(r.settings.keys.map((k) => k[0])).toEqual([48, 60, 72])
    expect([r.quiet, r.noisy]).toEqual([false, false])
    expect(learnPiano([{ ...read(60, 0), loud: 0.002 }], 0.0004, null).quiet).toBe(true)
    expect(learnPiano([read(60, 0)], 0.01, null).noisy).toBe(true)
  })
  it('hears notes with every ready made piano', () => {
    for (const p of PRESETS as Piano[]) {
      const d = new NoteDetector()
      d.piano = p
      const sig = join(silence(0.2), tone(65, 0.8), silence(0.2))
      const heard: number[] = []
      for (let s = 0; s + N <= sig.length; s += HOP) {
        const h = d.feed(sig.subarray(s, s + N), SR)
        if (h) heard.push(h.midi)
      }
      expect(heard, p.name).toEqual([65])
    }
  })
})
