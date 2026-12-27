import { beforeEach, describe, expect, it, vi } from 'vitest'

const bag = vi.hoisted(() => {
  const m: Record<string, string> = {}
  const ls = { getItem: (k: string) => m[k] ?? null, setItem: (k: string, v: string) => void (m[k] = v), removeItem: (k: string) => void delete m[k] }
  // Object.keys(localStorage) lists the saved names, as in a browser
  vi.stubGlobal('localStorage', new Proxy(ls, { ownKeys: () => Object.keys(m), getOwnPropertyDescriptor: (_, k) => (k in m ? { enumerable: true, configurable: true, value: m[k as string] } : undefined) }))
  vi.stubGlobal('window', { localStorage })
  vi.stubGlobal('indexedDB', { open: () => ({}) })
  return m
})

import { makeBackup, restoreBackup } from './fullBackup'
import { useLearn } from '../store'
import { useMusic } from '../music/store'
import { FIRST_SONG, setTitle } from '../music/song'
import type { Course } from '../types'

// No IndexedDB here, and these tests only look at what is in memory
useMusic.persist.setOptions({ storage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } })

const course = (id: string): Course => ({ id, title: id, emoji: '', summary: '', source: { kind: 'topic', label: id }, generator: 'claude', createdAt: '', units: [{ id: `${id}u`, title: 'U', description: '', lessons: [] }] })
const learn0 = useLearn.getInitialState()
const music0 = useMusic.getInitialState()
const fresh = () => {
  for (const k of Object.keys(bag)) delete bag[k]
  useLearn.setState(learn0, true)
  useMusic.setState({ ...music0, ready: true }, true)
}
beforeEach(fresh)

const piano = { id: 'p1', name: 'My piano' } as never

describe('full backup', () => {
  it('brings everything back on an empty phone', () => {
    useLearn.setState({ courses: [course('a'), course('b')], archived: ['b'], activeCourseId: 'a', progress: { l1: { completions: 2, bestAccuracy: 1, lastCompleted: '2026-12-01' } }, xp: 90, dailyLessons: 5, sound: false })
    useMusic.setState({ songs: [{ id: 's', text: setTitle(FIRST_SONG, 'Mine'), film: 'zelda' }, { id: 'first', text: setTitle(FIRST_SONG, 'Edited') }], pianos: [piano], piano: 'p1', hidden: ['spring'] })
    localStorage.setItem('leap-parts:s', '{"part":1}')
    const text = makeBackup()!
    fresh()
    expect(restoreBackup(text)).toBe('Restored. Added 2 courses and 1 song.')
    const l = useLearn.getState()
    expect(l.courses.map((c) => c.id)).toEqual(expect.arrayContaining(['a', 'b']))
    expect(l).toMatchObject({ archived: ['b'], activeCourseId: 'a', xp: 90, dailyLessons: 5, sound: false })
    expect(l.progress.l1.completions).toBe(2)
    expect(typeof l.addCourse).toBe('function')
    const m = useMusic.getState()
    expect(m.songs).toHaveLength(2)
    expect(m.songs.find((s) => s.id === 's')?.film).toBe('zelda')
    expect(m.songs.find((s) => s.id === 'first')?.text).toContain('Edited')
    expect(m).toMatchObject({ pianos: [piano], piano: 'p1', hidden: ['spring'] })
    expect(localStorage.getItem('leap-parts:s')).toBe('{"part":1}')
    expect(restoreBackup(text)).toBe('Restored. Every course and song in it was already here.')
  })
  it('takes both older kinds of backup', () => {
    restoreBackup(JSON.stringify({ state: { courses: [course('old')], progress: {}, xp: 5 }, version: 8 }))
    expect(useLearn.getState().courses.some((c) => c.id === 'old')).toBe(true)
    restoreBackup(JSON.stringify({ leapSongs: [{ id: 'x', text: FIRST_SONG }] }))
    expect(useMusic.getState().songs.map((s) => s.id)).toEqual(['first', 'x'])
  })
  it('changes nothing for a broken, foreign or newer file', () => {
    for (const bad of ['nope', '{}', 'null', JSON.stringify({ app: 'leap', version: 99, learn: { state: { courses: [] } } }), JSON.stringify({ app: 'leap', version: 1, learn: { state: { courses: [course('z')] }, version: 8 }, music: { state: { songs: [] }, version: 99 } })])
      expect(() => restoreBackup(bad)).toThrow()
    expect(useLearn.getState().courses).toEqual(learn0.courses)
  })
  it('waits for songs to load', () => {
    useMusic.setState({ ready: false })
    expect(makeBackup()).toBeNull()
  })
})
