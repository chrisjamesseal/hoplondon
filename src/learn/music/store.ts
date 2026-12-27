import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import type { Film } from './library'
import { PRESETS, type Piano } from './piano'
import { FIRST_SONG, parseSong, setTitle } from './song'

/** from is the Discover song it was copied from */
export type SavedSong = { id: string; text: string; film?: string; from?: string }

const db = () =>
  new Promise<IDBDatabase>((ok, no) => {
    const r = indexedDB.open('leap-music', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('kv')
    r.onsuccess = () => ok(r.result)
    r.onerror = () => no(r.error)
  })
const run = async <T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) => {
  const d = await db()
  return new Promise<T>((ok, no) => {
    const r = fn(d.transaction('kv', mode).objectStore('kv'))
    r.onsuccess = () => ok(r.result)
    r.onerror = () => no(r.error)
  }).finally(() => d.close())
}
const idb: StateStorage = {
  getItem: async (k) => (await run<string | undefined>('readonly', (s) => s.get(k))) ?? null,
  setItem: async (k, v) => void (await run('readwrite', (s) => s.put(v, k))),
  removeItem: async (k) => void (await run('readwrite', (s) => s.delete(k))),
}

/** The picture on the film's Wikipedia page, if it has one */
async function findPoster(film: string, year: string): Promise<string | undefined> {
  try {
    const q = new URLSearchParams({ action: 'query', format: 'json', origin: '*', prop: 'pageimages', piprop: 'thumbnail', pithumbsize: '300', pilicense: 'any', generator: 'search', gsrsearch: `${film} ${year} film`, gsrlimit: '1' })
    const r = await (await fetch(`https://en.wikipedia.org/w/api.php?${q}`)).json()
    return (Object.values(r.query?.pages ?? {})[0] as { thumbnail?: { source: string } } | undefined)?.thumbnail?.source
  } catch {
    return undefined // The card shows the film's name instead
  }
}

interface Music {
  songs: SavedSong[]
  /** Films the player typed in themselves */
  films: Film[]
  /** Suggested songs and films the player doesn't want to see */
  hidden: string[]
  /** Pianos the player synced, and the one Leap listens for now */
  pianos: Piano[]
  piano: string
  ready: boolean
  add: (text: string, film?: string, from?: string) => string
  update: (id: string, text: string, film?: string) => void
  addFilm: (film: Pick<Film, 'film' | 'date' | 'poster'>) => string
  setHidden: (id: string, hide: boolean) => void
  rename: (id: string, title: string) => void
  pickPiano: (id: string) => void
  /** Adds a piano, or replaces the one with the same id, and switches to it */
  savePiano: (piano: Piano) => void
  renamePiano: (id: string, name: string) => void
  removePiano: (id: string) => void
  remove: (id: string) => void
  insert: (song: SavedSong, at: number) => void
}

export type SavedMusic = Pick<Music, 'songs' | 'films' | 'hidden' | 'pianos' | 'piano'>

const byId = <T extends { id: string }>(mine: T[], theirs: T[] = []) => [...mine, ...theirs.filter((x) => typeof x?.id === 'string' && !mine.some((m) => m.id === x.id))]

/** Adds a backup's music to what is here. A song on both sides keeps this phone's copy, unless it is the untouched starter song */
export function mergeMusic(now: SavedMusic, back: Partial<SavedMusic>): SavedMusic {
  const good = (back.songs ?? []).filter((s) => typeof s?.id === 'string' && typeof s.text === 'string' && parseSong(s.text).song.keyboards.length > 0)
  const mine = now.songs.map((s) => (s.id === 'first' && s.text === FIRST_SONG ? (good.find((g) => g.id === 'first') ?? s) : s))
  const pianos = byId(now.pianos, back.pianos)
  return {
    songs: byId(mine, good),
    films: byId(now.films, back.films),
    hidden: [...new Set([...now.hidden, ...(back.hidden ?? [])])],
    pianos,
    piano: [...pianos, ...PRESETS].some((p) => p.id === back.piano) ? back.piano! : now.piano,
  }
}

export const useMusic = create<Music>()(
  persist(
    (set, get) => ({
      songs: [{ id: 'first', text: FIRST_SONG }],
      films: [],
      hidden: [],
      pianos: [],
      piano: PRESETS[0].id,
      ready: false,
      add: (text, film, from) => {
        const id = crypto.randomUUID()
        set((s) => ({ songs: [{ id, text, film, from }, ...s.songs] }))
        // Safari can clear saved data, so ask it not to
        void navigator.storage?.persist?.().catch(() => false)
        return id
      },
      update: (id, text, film) => set((s) => ({ songs: s.songs.map((x) => (x.id === id ? { ...x, text, film } : x)) })),
      addFilm: ({ film, date, poster }) => {
        const same = get().films.find((f) => f.film.toLowerCase() === film.toLowerCase() && f.date === date)
        if (same) return same.id
        const id = `film-${crypto.randomUUID()}`
        set((s) => ({ films: [...s.films, { id, film, date, poster }] }))
        if (!poster) void findPoster(film, date.slice(0, 4)).then((poster) => poster && set((s) => ({ films: s.films.map((f) => (f.id === id ? { ...f, poster } : f)) })))
        return id
      },
      setHidden: (id, hide) => set((s) => ({ hidden: hide ? [...s.hidden.filter((x) => x !== id), id] : s.hidden.filter((x) => x !== id) })),
      pickPiano: (piano) => set({ piano }),
      savePiano: (p) => {
        set((s) => ({ piano: p.id, pianos: s.pianos.some((x) => x.id === p.id) ? s.pianos.map((x) => (x.id === p.id ? p : x)) : [...s.pianos, p] }))
        void navigator.storage?.persist?.().catch(() => false)
      },
      renamePiano: (id, name) => set((s) => ({ pianos: s.pianos.map((x) => (x.id === id ? { ...x, name } : x)) })),
      removePiano: (id) => set((s) => ({ pianos: s.pianos.filter((x) => x.id !== id), piano: s.piano === id ? PRESETS[0].id : s.piano })),
      rename: (id, title) => set((s) => ({ songs: s.songs.map((x) => (x.id === id ? { ...x, text: setTitle(x.text, title) } : x)) })),
      remove: (id) => set((s) => ({ songs: s.songs.filter((x) => x.id !== id) })),
      insert: (song, at) => set((s) => ({ songs: [...s.songs.slice(0, at), song, ...s.songs.slice(at)] })),
    }),
    {
      name: 'songs',
      version: 1,
      // Bar 23 of the first song was missing its low C#
      migrate: (old, version) => {
        const s = old as { songs: SavedSong[] }
        return version < 1 ? { songs: s.songs.map((x) => (x.id === 'first' ? { ...x, text: x.text.replace('D4 | C#5:1 E4:1 E#4:1', 'D4 | C#5+C#4:1 E4:1 E#4:1') } : x)) } : s
      },
      storage: createJSONStorage(() => idb),
      partialize: (s) => ({ songs: s.songs, films: s.films, hidden: s.hidden, pianos: s.pianos, piano: s.piano }),
      onRehydrateStorage: () => () => useMusic.setState({ ready: true }),
    },
  ),
)

export const usePiano = (): Piano => useMusic((s) => [...s.pianos, ...PRESETS].find((p) => p.id === s.piano) ?? PRESETS[0])
