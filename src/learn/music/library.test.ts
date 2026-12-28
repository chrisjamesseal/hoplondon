import { describe, expect, it } from 'vitest'
import { easter, FAVOURITES, favouritesOn, FILMS, LIBRARY, SEASONS, filmsOn, seasonOn, seasonSongs } from './library'
import { midiToText } from './importFile'
import { FIRST_SONG, isPlayed, parseSong } from './song'

const tune = (text: string) => parseSong(text).song.keyboards.flatMap((k) => k.notes.filter(isPlayed).map((n) => n.tune.midi))

describe('library', () => {
  it.each(LIBRARY.map((s) => [s.title, s] as const))('%s adds up and fits its keyboards', (_, s) => {
    expect(parseSong(s.text).problems.filter((p) => !p.warn)).toEqual([])
  })
  it('has a season for every day, with songs that exist', () => {
    for (let i = 0; i < 366; i++) expect(seasonOn(new Date(2028, 0, 1 + i))).toBeTruthy()
    for (const s of SEASONS) for (const id of s.songs) expect(LIBRARY.some((l) => l.id === id)).toBe(true)
    expect(seasonOn(new Date(2026, 11, 27)).id).toBe('new-year')
  })
  it('follows Easter and Mother’s Day as they move', () => {
    const md = (d: Date) => [d.getMonth() + 1, d.getDate()]
    expect([2025, 2026, 2027, 2028, 2038].map((y) => md(easter(y)))).toEqual([[4, 20], [4, 5], [3, 28], [4, 16], [4, 25]])
    expect(seasonOn(new Date(2027, 2, 28)).id).toBe('spring')
    expect(seasonOn(new Date(2028, 2, 26, 20)).id).toBe('mothers-day')
    expect(seasonOn(new Date(2028, 2, 27)).id).toBe('spring')
    for (let y = 2027; y < 2100; y++) expect(seasonOn(easter(y)).id).toBe('spring')
  })
  it('covers February with Valentine’s, and changes the picks every Monday', () => {
    for (let d = 1; d <= 29; d++) expect(seasonOn(new Date(2028, 1, d)).id).toBe('valentines')
    const picks = (d: number) => seasonSongs(new Date(2027, 1, d))
    expect(picks(1)).toHaveLength(3) // 1 February 2027 is a Monday
    expect(picks(7)).toEqual(picks(1))
    expect(picks(8)).not.toEqual(picks(1))
    expect(seasonSongs(new Date(2027, 1, 1), [picks(1)[0]])).toHaveLength(3)
  })
  it('feeds the favourites through the year, love stories in February', () => {
    expect([...FAVOURITES].sort((a, b) => a.from.localeCompare(b.from))).toEqual(FAVOURITES)
    const ids = (m: number, d: number, linked?: string[]) => favouritesOn(new Date(2027, m - 1, d), linked).map((f) => f.id)
    for (const d of [1, 14, 28]) expect(ids(2, d)).toEqual(['la-la-land', 'past-lives', 'about-time'])
    expect(ids(1, 2)).toEqual(['shawshank', 'incredibles', 'ratatouille'])
    expect(ids(2, 1, ['gladiator', 'about-time'])).toEqual(['about-time', 'gladiator', 'la-la-land', 'past-lives'])
    const seen = new Set(Array.from({ length: 365 }, (_, i) => favouritesOn(new Date(2027, 0, 1 + i))).flat().map((f) => f.id))
    expect(seen.size).toBe(FAVOURITES.length)
  })
  it('shows Star Wars around its release', () => {
    const f = filmsOn(new Date(2027, 5, 1)).find((x) => x.id === 'star-wars-starfighter')
    expect(f?.out).toBe(true)
    const now = new Date(2026, 11, 27)
    const mine = { id: 'm', film: 'Mine', date: '2020-01-01' }
    expect(filmsOn(now, [mine], ['m', 'frozen-3']).map((x) => x.id)).toEqual(['m', 'frozen-3', 'sonic-4', 'zelda', 'star-wars-starfighter'])
    expect(filmsOn(now, [], [], ['zelda']).map((x) => x.id)).toEqual(['sonic-4', 'star-wars-starfighter', 'httyd-2'])
    expect([...FILMS].sort((a, b) => a.date.localeCompare(b.date))).toEqual(FILMS)
  })
})

describe('midi', () => {
  it('gives the first song back', () => {
    const song = parseSong(FIRST_SONG).song
    const b: number[] = [0, 255, 0x51, 3, 0x09, 0x27, 0xc0, 0, 255, 0x58, 4, 3, 2, 24, 8]
    for (const n of song.keyboards.flatMap((k) => k.notes)) {
      const ps = [n.tune!, ...n.extra]
      ps.forEach((p) => b.push(0, 0x90, p.midi, 80))
      const d = n.len * 480 - 10
      ps.forEach((p, i) => b.push(...(i ? [0] : [0x80 | (d >> 7), d & 127]), 0x80, p.midi, 0))
      b.push(10, 0xb0, 64, 0) // a short gap after each note
    }
    b.push(0, 255, 0x2f, 0)
    const len = [b.length >> 24, b.length >> 16, b.length >> 8, b.length].map((x) => x & 255)
    const bytes = new Uint8Array([77, 84, 104, 100, 0, 0, 0, 6, 0, 0, 0, 1, 1, 224, 77, 84, 114, 107, ...len, ...b])
    const text = midiToText(bytes.buffer, 'test')
    const parsed = parseSong(text)
    expect(parsed.problems).toEqual([])
    expect(parsed.song.tempo).toBe(100)
    // The octave pairs come back with the higher note as the tune, so names are compared
    expect(tune(text).map((m) => m % 12)).toEqual(tune(FIRST_SONG).map((m) => m % 12))
  })
})
