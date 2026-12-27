import { useEffect, useRef, useState } from 'react'
import { playTune, releaseAudio } from './audio'
import { parseSong, timeline } from './song'

const SAMPLE_SECS = 20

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
    /** Opens Spotify's player. It makes its own sound, so this only closes whatever else was playing */
    spotify: (id: string) => start(id, () => () => undefined),
  }
}
