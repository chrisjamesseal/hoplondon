import { afterEach, describe, expect, it, vi } from 'vitest'
import { findPoster, readFilms } from './films'

describe('film search', () => {
  it('keeps films in order, with a clean name, a year and a poster', () => {
    expect(readFilms([
      { index: 2, title: 'Star Wars (film)', description: '1977 film by George Lucas', thumbnail: { source: 'sw.jpg' } },
      { index: 1, title: 'Raiders of the Lost Ark', description: '1981 adventure film by Steven Spielberg' },
      { index: 3, title: 'Raiders of the Lost Ark (soundtrack)', description: 'Film score to the 1981 Steven Spielberg film' },
      { index: 4, title: 'Waikīkī (2020 film)' },
      { index: 5, title: '1917 (2019 film)', description: '2019 war film by Sam Mendes' },
    ])).toEqual([
      { film: 'Raiders of the Lost Ark', date: '1981', poster: undefined },
      { film: 'Star Wars', date: '1977', poster: 'sw.jpg' },
      { film: 'Waikīkī', date: '2020', poster: undefined },
      { film: '1917', date: '2019', poster: undefined },
    ])
  })
})

describe('findPoster', () => {
  afterEach(() => vi.unstubAllGlobals())
  const answer = (pages: unknown[]) => vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ query: { pages } }) }))
  const page = (index: number, title: string, year: number) => ({ index, title, description: `${year} film`, thumbnail: { source: `${title} ${year}` } })

  it('uses the first film for a series', async () => {
    expect(await findPoster('Indiana Jones ', '2026-12-27')).toContain('Raiders_of_the_Lost_Ark')
  })
  it('prefers the same name and year', async () => {
    answer([page(1, 'Dune', 1984), page(2, 'Dune', 2021), page(3, 'Dune: Part Two', 2024)])
    expect(await findPoster('dune', '2021')).toBe('Dune 2021')
  })
  it('fails when the search does, so it can be tried again', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: false }))
    await expect(findPoster('Dune', '')).rejects.toThrow()
  })
})
