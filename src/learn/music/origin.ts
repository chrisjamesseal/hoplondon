import { useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

const KEY = 'leap-music-from'
type Origin = { tab: 'songs' | 'discover'; y: number }

const read = (): Origin => {
  try {
    return (JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Origin | null) ?? { tab: 'songs', y: 0 }
  } catch {
    return { tab: 'songs', y: 0 }
  }
}

const save = (o: Origin) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(o))
  } catch {
    // Storage blocked: Back goes to the first tab
  }
}

/** Where Back goes from any page in Music: the tab the player came from, at the place they had scrolled to */
export function musicHome() {
  const discover = read().tab === 'discover'
  return { to: discover ? '/music?tab=discover' : '/music', label: discover ? 'Discover' : 'Music', state: { restore: true } }
}

/** Remembers the tab and scroll position on the way out of Music, and puts the scroll back on return */
export function useOrigin(tab: Origin['tab']) {
  const type = useNavigationType()
  const { state } = useLocation()
  useLayoutEffect(() => {
    const was = read()
    if ((type !== 'POP' && !(state as { restore?: boolean } | null)?.restore) || was.tab !== tab) return
    // After the app has scrolled the new page to the top
    const wait = requestAnimationFrame(() => window.scrollTo(0, was.y))
    return () => cancelAnimationFrame(wait)
    // Only on arrival, not when switching tabs
  }, [])
  useLayoutEffect(() => {
    // The tab is saved straight away, because the next page reads it before this one has gone
    save({ tab, y: 0 })
    return () => save({ tab, y: window.scrollY })
  }, [tab])
}
