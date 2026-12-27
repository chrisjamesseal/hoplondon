import { describe, expect, it } from 'vitest'
import { NoteDetector, yin, hzToMidi } from './pitch'

const SR = 48000
const N = 2048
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
function run(signal: Float32Array): number[] {
  const det = new NoteDetector()
  const heard: number[] = []
  for (let s = 0; s + N <= signal.length; s += HOP) {
    const h = det.feed(signal.subarray(s, s + N), SR)
    if (h) heard.push(h.midi)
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
  it('ignores silence and noise that is not a note', () => {
    expect(run(silence(1))).toEqual([])
    const noise = new Float32Array(SR)
    let seed = 1
    for (let i = 0; i < noise.length; i++) (seed = (seed * 16807) % 2147483647, (noise[i] = 0.03 * (seed / 2147483647 - 0.5)))
    expect(run(noise)).toEqual([])
  })
})
