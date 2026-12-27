import type { Film } from './library'

/** A film to link a song to. Only one the player already has carries an id. `date` is a full date, a year, or empty */
export type FilmChoice = Pick<Film, 'film' | 'date' | 'poster'> & { id?: string }

type Page = { index: number; title: string; description?: string; thumbnail?: { source: string } }

/** Reads Wikipedia's answer: films only, best match first, with "(1994 film)" taken off the name */
export function readFilms(pages: Page[]): FilmChoice[] {
  return [...pages]
    .sort((a, b) => a.index - b.index)
    .filter((p) => !/\b(score|soundtrack|series|franchise|porn\w*|erotic)\b/i.test(p.description ?? '') && !/^list of/i.test(p.title))
    .map((p) => ({
      film: p.title.replace(/ \((\d{4} )?([\w-]+ )?film\)$/, ''),
      date: (/\b(18|19|20)\d\d\b/.exec(p.description ?? '') ?? / \((\d{4}) .*film\)$/.exec(p.title)?.slice(1))?.[0] ?? '',
      poster: p.thumbnail?.source,
    }))
}

async function ask(params: Record<string, string>, signal?: AbortSignal): Promise<Page[]> {
  const q = new URLSearchParams({ action: 'query', format: 'json', origin: '*', prop: 'pageimages|description', piprop: 'thumbnail', pithumbsize: '300', pilicense: 'any', pilimit: '20', ...params })
  const r = await fetch(`https://en.wikipedia.org/w/api.php?${q}`, { signal, referrerPolicy: 'no-referrer' })
  if (!r.ok) throw new Error('Film search failed')
  return Object.values(((await r.json()) as { query?: { pages?: Record<string, Page> } }).query?.pages ?? {})
}

/** Looks a film up on Wikipedia, which needs no account. Only the words typed are sent */
export async function searchFilms(text: string, signal?: AbortSignal): Promise<FilmChoice[]> {
  // Quotes and colons mean something to the search
  const words = text.replace(/[":~*?\\]/g, ' ').trim()
  const found = readFilms(await ask({ generator: 'search', gsrsearch: `${words} hastemplate:"Infobox film"`, gsrlimit: '8' }, signal))
  if (found.length > 2) return found.slice(0, 6)
  // The last word may be half typed, which only the title search understands
  const titles = await ask({ generator: 'prefixsearch', gpssearch: words, gpslimit: '20' }, signal)
  const more = readFilms(titles.filter((p) => /^(upcoming|\d{4}) .*\bfilm\b/i.test(p.description ?? '')))
  return [...more, ...found].filter((f, i, all) => all.findIndex((x) => x.film === f.film && x.date === f.date) === i).slice(0, 6)
}

/** A series is not a film, so it has no poster to find. It takes the one from its first film */
const SERIES: Record<string, string> = { 'indiana jones': 'https://upload.wikimedia.org/wikipedia/en/4/4c/Raiders_of_the_Lost_Ark.jpg' }

/** The best poster for a film the player named: the same name and year, then the same name, then the closest match */
export async function findPoster(film: string, date: string): Promise<string | undefined> {
  const name = film.trim().toLowerCase()
  if (SERIES[name]) return SERIES[name]
  const found = (await searchFilms(film)).filter((f) => f.poster)
  const same = found.filter((f) => f.film.toLowerCase() === name)
  // Only a date that is just a year came from a search. Full ones were typed in by hand and can be wrong
  return ((date.length === 4 && same.find((f) => f.date === date)) || same[0] || found[0])?.poster
}
