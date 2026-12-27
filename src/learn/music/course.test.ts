import { describe, expect, it } from 'vitest'
import { courseOf, isClean } from './course'
import { LIBRARY } from './library'
import { FIRST_SONG, isPlayed, parseSong } from './song'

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
  it('forgives one slip, and a few in a long run', () => {
    expect([isClean(1, 5), isClean(2, 5), isClean(2, 24), isClean(3, 24)]).toEqual([true, false, true, false])
  })
})
