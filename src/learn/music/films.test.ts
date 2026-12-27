import { describe, expect, it } from 'vitest'
import { readFilms } from './films'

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
