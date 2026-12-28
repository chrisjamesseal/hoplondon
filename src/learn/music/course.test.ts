import { afterEach, describe, expect, it, vi } from 'vitest'
import { phrased } from './build'
import { courseOf, isClean, movePlace, savedPlace } from './course'
import { LIBRARY } from './library'
import { FIRST_SONG, isPlayed, keyFor, parseSong } from './song'

afterEach(() => vi.unstubAllGlobals())

describe('course', () => {
  it('starts by listening, covers every keyboard and ends with everything', () => {
    for (const text of [FIRST_SONG, ...LIBRARY.map((l) => l.text)]) {
      const { song } = parseSong(text)
      const steps = courseOf(song)
      const played = song.keyboards.flatMap((k, i) => (k.notes.some(isPlayed) ? [i] : []))
      expect(steps[0].kind).toBe('listen')
      expect(steps[0].kbs).toEqual(played)
      expect(steps.filter((s) => s.kind === 'listen')).toHaveLength(1)
      expect(steps.at(-1)!.kbs).toEqual(played)
    }
  })
  it('learns a repeated phrase once', () => {
    const { song } = parseSong(LIBRARY.find((l) => l.id === 'mountain-king')!.text)
    expect(courseOf(song).filter((s) => s.kind === 'learn').length).toBeLessThan(song.keyboards.length)
  })
  it('repeats two parts with help before asking for them from memory', () => {
    const steps = courseOf(parseSong(LIBRARY.find((l) => l.id === 'fur-elise')!.text).song)
    expect(steps.map((s) => s.kind).join(' ')).toBe('listen learn learn memory learn learn memory learn learn memory song')
    for (const l of LIBRARY) expect(courseOf(parseSong(l.text).song).findIndex((s) => s.kind === 'memory'), l.id).toBeGreaterThanOrEqual(2)
  })
  it('splits songs where phrases end, and loses nothing', () => {
    const names = (text: string) => phrased(parseSong(text).song).keyboards.map((k) => k.notes.filter(isPlayed).map((n) => n.tune.name.replace(/\d/, '')).join(''))
    const by = (id: string) => LIBRARY.find((l) => l.id === id)!.text
    // Should auld acquaintance be forgot, | and never brought to mind?
    expect(names(by('auld-lang-syne')).slice(0, 2)).toEqual(['CFFFAGFG', 'AFFACD'])
    expect(names(by('happy-birthday'))).toEqual(['CCDCFE', 'CCDCGF', 'CCCAFED', 'BbBbAFGF'])
    for (const text of [FIRST_SONG, ...LIBRARY.map((l) => l.text)]) {
      const was = parseSong(text).song
      const now = phrased(was)
      expect(now.keyboards.flatMap((k) => k.notes)).toEqual(was.keyboards.flatMap((k) => k.notes))
      for (const k of now.keyboards) {
        expect(k.notes.filter(isPlayed).length).toBeLessThanOrEqual(10)
        for (const n of k.notes.filter(isPlayed)) expect(keyFor(n.tune.midi, k.first)).not.toBeNull()
      }
    }
  })
  it('keeps your place when the parts change', () => {
    const kept = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) })
    const was = parseSong(LIBRARY.find((l) => l.id === 'auld-lang-syne')!.text).song
    const now = phrased(was)
    const move = (p: object | null) => {
      kept.clear()
      if (p) kept.set('leap-learn:x', JSON.stringify(p))
      movePlace('x', was, now)
      return savedPlace('x', courseOf(now))
    }
    const old = courseOf(was)
    const steps = courseOf(now)
    expect(move(null)).toEqual({ step: 0, clean: 0, done: [] })
    expect(move({ step: 0, clean: 0, done: old.map((_, i) => i), v: 3 }).done).toHaveLength(steps.length)
    const mid = move({ step: 4, clean: 1, done: [0, 1, 2, 3], v: 3 })
    expect(steps[mid.step].kind).toBe(old[4].kind)
    expect(mid.done).toEqual(steps.slice(0, mid.step).map((_, i) => i))
    movePlace('x', was, now)
    expect(savedPlace('x', steps)).toEqual(mid)
  })
  it('forgives one slip, and a few in a long run', () => {
    expect([isClean(1, 5), isClean(2, 5), isClean(2, 24), isClean(3, 24)]).toEqual([true, false, true, false])
  })
})
