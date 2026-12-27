import { describe, expect, it } from 'vitest'
import { FIRST_SONG, isPlayed, parseSong, partsOf, songStats, extractSongText, keyFor, parsePitch, countsFor } from './song'
import { LIBRARY } from './library'

describe('song', () => {
  it('reads the first song', () => {
    const { song, problems } = parseSong(FIRST_SONG)
    expect(problems).toEqual([])
    expect(songStats(song)).toEqual({ keyboards: 17, notes: 113, bars: 30 })
  })
  it('finds the song inside a chatty reply', () => {
    const reply = `Here you go!\n\n\`\`\`\n${FIRST_SONG}\n\`\`\`\nI was unsure about bar 3.`
    expect(parseSong(reply).song.keyboards).toHaveLength(17)
    expect(parseSong(`Sure.\n${FIRST_SONG}\nHope that helps`).song.keyboards).toHaveLength(17)
    expect(extractSongText(reply).startsWith('title:')).toBe(true)
  })
  it('flags a bar that does not add up and a note off the keyboard', () => {
    const { problems } = parseSong('title: x\ntime: 3/4\ntempo: 90\nC4 | C4:1 D4:1 / E4:1 F4:1 G4:1 /\nC4 | C6:1 D4:1 E4:1 /')
    expect(problems.some((p) => p.keyboard === 0 && /bar 1/.test(p.text))).toBe(true)
    expect(problems.some((p) => p.keyboard === 1 && /C6/.test(p.text))).toBe(true)
  })
  it('only needs the tune note of a pair to fit the keyboard', () => {
    expect(parseSong('title: x\ntime: 3/4\ntempo: 90\nC5 | C#5+C#4:3 /').problems).toEqual([])
    expect(parseSong('title: x\ntime: 3/4\ntempo: 90\nC5 | C#4+C#5:3 /').problems).toHaveLength(1)
  })
  it('puts notes on the right keys', () => {
    const c4 = parsePitch('C4')!
    expect(keyFor(parsePitch('E#4')!.midi, c4)).toEqual({ kind: 'white', i: 3 })
    expect(keyFor(parsePitch('C#4')!.midi, c4)).toEqual({ kind: 'black', i: 0 })
    expect(keyFor(parsePitch('Bb4')!.midi, c4)).toEqual({ kind: 'black', i: 5 })
    expect(keyFor(parsePitch('D5')!.midi, c4)).toBeNull()
  })
  it('writes counts', () => {
    const k = parseSong(FIRST_SONG).song.keyboards[0].notes
    expect(k.slice(0, 3).map(countsFor)).toEqual(['1', '&', '2'])
    expect(countsFor(k[6])).toBe('1-2-3')
  })
})

describe('learning in parts', () => {
  it('cuts every library song into parts of about 8 bars that cover all of it', () => {
    for (const l of LIBRARY) {
      const { song } = parseSong(l.text)
      const parts = partsOf(song)
      expect(parts.flatMap((p) => p.kbs), l.title).toEqual(song.keyboards.flatMap((k, i) => (k.notes.some(isPlayed) ? [i] : [])))
      for (const p of parts) expect(p.to - p.from, l.title).toBeLessThan(12)
    }
  })
})
