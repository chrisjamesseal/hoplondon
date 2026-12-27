import { useEffect, useRef, useState } from 'react'
import { playTune, releaseAudio, soundOnSilent } from './audio'
import { parseSong, timeline } from './song'

const SAMPLE_SECS = 20

type Track = { url: string; link: string }
const tracks = new Map<number, Track>()

/** Looks up Apple's free 30 second previews. Asked for ahead of time, because iPhone only starts sound straight from a tap. */
export function useAppleTracks(ids: number[]): Map<number, Track> {
  const [, seen] = useState(0)
  const key = ids.join()
  useEffect(() => {
    const need = key.split(',').filter((id) => id && !tracks.has(Number(id)))
    if (!need.length) return
    fetch(`https://itunes.apple.com/lookup?id=${need.join()}&country=GB`)
      .then((r) => r.json())
      .then((d: { results: { trackId: number; previewUrl?: string; trackViewUrl: string }[] }) => {
        for (const r of d.results) if (r.previewUrl) tracks.set(r.trackId, { url: r.previewUrl, link: r.trackViewUrl })
        seen((n) => n + 1)
      })
      .catch(() => undefined) // No connection: the film cards just have no Listen button
  }, [key])
  return tracks
}

/** Plays one sample at a time. Tapping the one that is playing stops it. */
export function usePreview() {
  const [playing, setPlaying] = useState<string | null>(null)
  const stop = useRef<(() => void) | null>(null)
  const end = () => {
    stop.current?.()
    stop.current = null
    setPlaying(null)
  }
  const start = (id: string, begin: () => () => void) => {
    const same = playing === id
    end()
    if (same) return
    stop.current = begin()
    setPlaying(id)
  }
  useEffect(
    () => () => {
      stop.current?.()
      releaseAudio()
    },
    [],
  )
  return {
    playing,
    song: (id: string, text: string) =>
      start(id, () => {
        const { song } = parseSong(text)
        const beat = 60 / song.tempo
        const notes = timeline(song).map((n) => ({ midis: n.midis, at: n.at * beat, len: n.len * beat }))
        return playTune(notes.filter((n) => n.at < SAMPLE_SECS), () => undefined, end)
      }),
    clip: (id: string, url: string) =>
      start(id, () => {
        soundOnSilent()
        const a = new Audio(url)
        a.onended = end
        a.onerror = end
        // Stopping before it has loaded also rejects, so only end if this one is still playing
        let live = true
        a.play().catch(() => live && end())
        return () => {
          live = false
          a.pause()
          releaseAudio()
        }
      }),
  }
}
