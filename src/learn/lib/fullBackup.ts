import { mergeBackup, type Saved } from './backup'
import { useLearn } from '../store'
import { mergeMusic, useMusic, type SavedMusic } from '../music/store'
import type { Course } from '../types'

/** Goes up when the file's own layout changes. The two stores inside carry their own versions */
const VERSION = 1
const PER_SONG = ['leap-parts:', 'leap-learn:']
const SETTINGS = ['leap-courses-view', 'leap-auto-listen']
const perSong = (k: string) => PER_SONG.some((p) => k.startsWith(p))

type Part = { state: Record<string, unknown>; version?: number }

/** Everything Leap has saved on this phone. Null while songs are still loading, so a backup is never half empty */
export function makeBackup(): string | null {
  if (!useMusic.getState().ready) return null
  const local = Object.fromEntries(Object.keys(localStorage).filter((k) => perSong(k) || SETTINGS.includes(k)).map((k) => [k, localStorage.getItem(k)]))
  return JSON.stringify({
    app: 'leap',
    version: VERSION,
    saved: new Date().toISOString(),
    learn: { state: useLearn.getState(), version: useLearn.persist.getOptions().version },
    music: { state: useMusic.persist.getOptions().partialize!(useMusic.getState()), version: useMusic.persist.getOptions().version },
    local,
  })
}

const isCourse = (c: Course) => typeof c?.id === 'string' && typeof c.title === 'string' && Array.isArray(c.units) && c.units.every((u) => Array.isArray(u?.lessons))
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

/** Brings a part up to today's layout with the same steps the app uses for its own saved data */
function upToDate<T>(part: Part, now: number, migrate: ((old: unknown, version: number) => unknown) | undefined): T {
  const version = part.version ?? 0
  if (version > now) throw new Error('This backup is from a newer Leap. Close Leap, open it again, then restore.')
  return (version < now && migrate ? migrate(part.state, version) : part.state) as T
}

/**
 * Adds a backup to what is already here. Nothing on the phone is removed. Also
 * takes the two older kinds: courses only (from Profile) and songs only (from Music).
 */
export function restoreBackup(text: string): string {
  let d: { app?: string; version?: number; learn?: Part; music?: Part; local?: Record<string, string>; state?: Part['state']; leapSongs?: unknown }
  try {
    d = JSON.parse(text.trim())
  } catch {
    throw new Error('That isn’t a Leap backup.')
  }
  if (d?.app === 'leap' && (d.version ?? 0) > VERSION) throw new Error('This backup is from a newer Leap. Close Leap, open it again, then restore.')
  const learnPart = d?.app === 'leap' ? d.learn : Array.isArray(d?.state?.courses) ? (d as Part) : undefined
  const musicPart: Part | undefined = d?.app === 'leap' ? d.music : Array.isArray(d?.leapSongs) ? { state: { songs: d.leapSongs }, version: 1 } : undefined
  if (!learnPart?.state && !musicPart?.state) throw new Error('That isn’t a Leap backup.')
  if (!useMusic.getState().ready) throw new Error('Your songs are still loading. Try again in a moment.')

  // Read both parts before saving either, so a bad file changes nothing
  const learnOpts = useLearn.persist.getOptions()
  const musicOpts = useMusic.persist.getOptions()
  const learn = learnPart?.state ? upToDate<Partial<Saved> & Record<string, unknown>>(learnPart, learnOpts.version!, learnOpts.migrate) : null
  const music = musicPart?.state ? upToDate<Partial<SavedMusic>>(musicPart, musicOpts.version!, musicOpts.migrate) : null

  const now = useLearn.getState()
  const nowMusic = useMusic.getState()
  const merged = learn && mergeBackup(now, { ...learn, courses: (learn.courses ?? []).filter(isCourse) })
  const mergedMusic = music && mergeMusic(nowMusic, music)
  if (learn && merged) {
    const settings = Object.fromEntries(['dailyGoal', 'dailyLessons', 'sound', 'soundInSilent'].filter((k) => learn[k] !== undefined).map((k) => [k, learn[k]]))
    const active = merged.courses!.some((c) => c.id === learn.activeCourseId) ? { activeCourseId: learn.activeCourseId as string } : {}
    useLearn.setState({ ...merged, ...settings, ...active })
  }
  if (mergedMusic) useMusic.setState(mergedMusic)
  for (const [k, v] of Object.entries(d.local ?? {})) {
    if ((SETTINGS.includes(k) || (perSong(k) && localStorage.getItem(k) === null)) && typeof v === 'string') localStorage.setItem(k, v)
  }

  const courses = (merged?.courses?.length ?? now.courses.length) - now.courses.length
  const songs = (mergedMusic?.songs.length ?? nowMusic.songs.length) - nowMusic.songs.length
  return courses || songs ? `Restored. Added ${count(courses, 'course')} and ${count(songs, 'song')}.` : 'Restored. Every course and song in it was already here.'
}
