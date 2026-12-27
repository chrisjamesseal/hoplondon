import { describe, expect, it } from 'vitest'
import { courseOf, isClean, trickyBit } from './course'
import { LIBRARY } from './library'
import { FIRST_SONG, isPlayed, parseSong } from './song'

describe('course', () => {
  it('starts by listening, covers every keyboard and ends with everything', () => {
    for (const text of [FIRST_SONG, ...LIBRARY.map((l) => l.text)]) {
      const { song } = parseSong(text)
      const { steps, parts } = courseOf(song)
      const played = song.keyboards.flatMap((k, i) => (k.notes.some(isPlayed) ? [i] : []))
      expect(steps[0].kind).toBe('listen')
      expect(new Set(steps.filter((s) => s.kind !== 'listen').flatMap((s) => s.kbs)).size).toBe(played.length)
      if (played.length > 1) expect(steps.at(-1)!.kbs).toEqual(played)
      expect(steps.filter((s) => s.kind === 'listen')).toHaveLength(parts.length)
    }
  })
  it('learns a repeated phrase once', () => {
    const { song } = parseSong(LIBRARY.find((l) => l.id === 'mountain-king')!.text)
    expect(courseOf(song).steps.filter((s) => s.kind === 'learn').length).toBeLessThan(song.keyboards.length)
  })
  it('forgives one slip in a long run only', () => {
    expect([isClean(0, 5), isClean(1, 5), isClean(1, 14), isClean(2, 14)]).toEqual([true, false, true, false])
  })
  it('picks the note missed most, with its neighbours', () => {
    expect(trickyBit(new Map([[2, 1], [5, 3]]), 8)).toEqual([4, 7])
    expect(trickyBit(new Map([[0, 1]]), 8)).toEqual([0, 2])
    expect(trickyBit(new Map([[7, 1]]), 8)).toEqual([6, 8])
    expect(trickyBit(new Map([[1, 1]]), 4)).toBeNull()
    expect(trickyBit(new Map(), 8)).toBeNull()
  })
})
