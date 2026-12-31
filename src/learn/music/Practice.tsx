import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, AudioLines, Ear, ListMusic, Mic, MicOff, Pause, Play, RotateCcw, SkipForward, Square, Undo2, X } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { listen, playTune, releaseAudio, type Mic as MicHandle } from './audio'
import { phrased } from './build'
import { Keyboard } from './Keyboard'
import { LIBRARY } from './library'
import { autoListen, courseOf, isClean, movePlace, savedPlace, savePlace, type Place } from './course'
import { isPlayed, noteLabel, parseSong, pitchClassName, timeline, type Song } from './song'
import { musicHome } from './origin'
import { useMusic, usePiano } from './store'
import { Leap, leap, WholePiano } from './WholePiano'

type Mode = 'idle' | 'starting' | 'listening' | 'tune'
type Step = { kb: number; n: number; midis: number[]; label: string }

function Player({ id, song, full }: { id: string; song: Song; full: boolean }) {
  const all = useMemo(
    () => song.keyboards.flatMap((k, kb) => k.notes.filter(isPlayed).map((x, n): Step => ({ kb, n, midis: [x.tune, ...x.extra].map((p) => p.midi), label: noteLabel(x.tune, x.tune.midi === k.first.midi) }))),
    [song],
  )
  const course = useMemo(() => courseOf(song), [song])
  const [place, setPlace] = useState<Place | null>(() => (full ? null : savedPlace(id, course))) // null while playing the full song freely
  const [only, setOnly] = useState<number[] | null>(null) // keyboards to repeat in free play
  const [cheer, setCheer] = useState('')
  const notesOf = (p: Place | null, some: number[] | null = null) => {
    const kbs = p ? course[p.step].kbs : some
    return kbs ? all.filter((s) => kbs.includes(s.kb)) : all
  }
  const steps = useMemo(() => notesOf(place, only), [all, place?.step, only])
  const [at, setAt] = useState(0)
  const [mode, showMode] = useState<Mode>('idle')
  const [wrong, setWrong] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [tricky, setTricky] = useState<number[]>([])
  const [learned, setLearned] = useState(false)
  const [heardAt, setHeardAt] = useState<number | null>(null)
  const [offBy, setOffBy] = useState(0)
  const piano = usePiano()
  const mic = useRef<MicHandle | null>(null)
  const stopTune = useRef<(() => void) | null>(null)
  const tuning = useRef(0)
  const cents = useRef<number[]>([])
  const sheet = useRef<HTMLDialogElement>(null)
  const bars = useRef<HTMLSpanElement>(null)
  const resume = useRef(false) // the microphone was on before Hear it, so it comes back afterwards
  const turn = useRef(0) // goes up on every start and stop, so a late microphone answer is dropped
  // Sound callbacks outlive the render that made them, so they read and write what is current here
  const now = useRef({ at, steps, place, mode })
  now.current = { at, steps, place, mode }
  const setMode = (m: Mode) => {
    now.current.mode = m
    showMode(m)
  }
  const misses = useRef(new Map<number, number>()) // wrong or skipped notes in this run
  const wasOn = useRef(false) // listening when the player left the app

  const done = learned || at >= steps.length
  const cur = steps[Math.min(heardAt ?? at, steps.length - 1)]
  const last = steps[(heardAt ?? at) - 1]?.midis[0]
  const lesson = place && course[place.step]
  const listening = lesson?.kind === 'listen'
  const memory = lesson?.kind === 'memory' && mode !== 'tune'

  const stopAll = () => {
    turn.current++
    resume.current = false
    mic.current?.stop()
    mic.current = null
    stopTune.current?.()
    stopTune.current = null
    setHeardAt(null)
    setMode('idle')
  }
  /** Moves to a place in the course. Null is free play */
  const put = (p: Place | null) => {
    now.current.place = p
    now.current.steps = notesOf(p)
    setPlace(p)
    setOnly(null)
    misses.current = new Map()
    if (p) savePlace(id, p)
  }
  /** Opens a step ready to play: a tune to hear, or the microphone */
  const open = (p: Place, on: boolean) => {
    const was = mic.current
    put(p)
    if (course[p.step].kind === 'listen') {
      stopAll()
      go(0)
      if (on) hear()
      return
    }
    go(0)
    if (on && !was) void start(true)
  }
  /** The end of a run: a clean one counts, and one with slips is played again */
  const endRun = (p: Place): void => {
    const notes = now.current.steps.length
    const slips = misses.current.size
    const step = course[p.step]
    if (!isClean(slips, notes)) {
      setCheer('Nearly, Go Again')
      put(p)
      return go(0)
    }
    if (p.clean + 1 < step.goal) {
      setCheer('Good, Go Again')
      put({ ...p, clean: p.clean + 1 })
      return go(0)
    }
    finishStep(p)
  }
  const finishStep = (p: Place) => {
    const done = [...new Set([...p.done, p.step])]
    if (p.step + 1 >= course.length) {
      stopAll()
      setLearned(true)
      return put({ step: 0, clean: 0, done })
    }
    open({ step: p.step + 1, clean: 0, done }, true)
    setCheer(course[p.step].kind === 'listen' ? 'Your Turn' : course[p.step + 1].kind === 'memory' ? 'Now from Memory' : 'Step Done')
  }
  const go = (i: number): void => {
    if (now.current.place && i >= now.current.steps.length) return endRun(now.current.place)
    if (i > 0) setCheer('')
    now.current.at = i
    setAt(i)
    setWrong(null)
    if (mic.current) mic.current.detector.expect = now.current.steps[i] ? now.current.steps[i].midis[0] % 12 : null
    if (i >= now.current.steps.length) stopAll()
  }
  const mark = () => {
    const i = now.current.at
    misses.current.set(i, (misses.current.get(i) ?? 0) + 1)
    const kb = now.current.steps[i]?.kb
    if (kb !== undefined) setTricky((t) => (t.includes(kb) ? t : [...t, kb]))
  }

  /** `quietly` is a start nobody pressed, so if the phone refuses, the Start button is enough */
  const start = async (quietly = false) => {
    stopAll()
    const mine = ++turn.current
    setError('')
    setMode('starting')
    try {
      const m = await listen(
        (h) => {
          const { at: i, steps: st } = now.current
          if (!st[i]) return
          // Either octave of the right note counts
          if (h.midi % 12 === st[i].midis[0] % 12) {
            cents.current = [...cents.current, h.cents].slice(-8)
            const mid = [...cents.current].sort((a, b) => a - b)[Math.floor(cents.current.length / 2)]
            setOffBy(cents.current.length >= 6 && Math.abs(mid) >= 20 ? mid : 0)
            go(i + 1)
          } else {
            setWrong(h.midi)
            mark()
          }
        },
        (rms) => {
          // Loudness in decibels, so a quiet piano still moves the bars
          const db = 20 * Math.log10(rms + 1e-6)
          bars.current?.style.setProperty('--level', String(Math.min(1, Math.max(0, (db + 66) / 44))))
        },
        () => {
          mic.current = null
          setMode('idle')
          setError('The mic stopped. Tap to carry on.')
          tapToStart()
        },
      )
      if (mine !== turn.current) return m.stop()
      m.detector.piano = piano
      m.detector.tuning = tuning.current
      m.detector.expect = now.current.steps[now.current.at].midis[0] % 12
      mic.current = m
      setMode('listening')
    } catch (e) {
      if (mine !== turn.current) return
      setMode('idle')
      if (!quietly || !/is paused/.test((e as Error).message)) return setError((e as Error).message)
      // The phone wants a tap first, so the next one anywhere starts it
      tapToStart()
    }
  }

  /** The next tap anywhere starts listening, unless something else has by then */
  /** Desktop keys: Space starts or pauses, H hears the tune, arrows go back or skip. They click the same buttons you can tap */
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement
      if (ev.metaKey || ev.ctrlKey || ev.altKey || t.closest('input, textarea, select, button, a, dialog')) return
      const tools = document.querySelectorAll<HTMLButtonElement>('.mp-tools button')
      const go = document.querySelectorAll<HTMLButtonElement>('.mp-go button')
      const press = (b?: HTMLButtonElement | null) => { if (b && !b.disabled) { ev.preventDefault(); b.click() } }
      if (ev.key === ' ') press(go[go.length - 1])
      else if (ev.key === 'h' || ev.key === 'H') press(tools[2])
      else if (ev.key === 'ArrowLeft') press(tools[0])
      else if (ev.key === 'ArrowRight') press(tools[1])
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const tapToStart = () => {
    const mine = turn.current
    document.addEventListener('click', (ev) => {
      if (mine === turn.current && !(ev.target as Element).closest('a, .mp-go')) void start()
    }, { once: true })
  }

  const hear = () => {
    if (now.current.mode === 'tune') return endTune()
    const wasListening = now.current.mode === 'listening'
    stopAll() // the microphone is off while the tune plays, so Leap can't hear itself
    resume.current = wasListening
    setWrong(null)
    setError('')
    const beat = 60 / song.tempo
    const { steps: list, at } = now.current
    const rest = timeline(song, [...new Set(list.map((s) => s.kb))]).filter((x) => list.some((s) => s.kb === x.kb && s.n === x.n)).slice(at)
    const notes = rest.map((x) => ({ midis: x.midis, at: (x.at - rest[0].at) * beat, len: x.len * beat }))
    setMode('tune')
    stopTune.current = playTune(notes, (i) => setHeardAt(at + i), (ok) => {
      const p = now.current.place
      if (ok && p && course[p.step].kind === 'listen') {
        stopAll()
        return finishStep(p)
      }
      endTune()
      if (!ok) setError(p && course[p.step].kind === 'listen' ? '' : 'The sound didn’t start. Press Hear it again.')
    })
  }
  const endTune = () => {
    const again = resume.current
    stopAll()
    if (again) void start(true)
  }

  // Leaving the page or switching apps turns the microphone off
  useEffect(() => {
    const hide = () => {
      if (document.hidden) {
        wasOn.current = !!mic.current
        stopAll()
      } else if (wasOn.current && autoListen()) void start(true)
    }
    // Opening a song is the tap that starts it, so there is no Start to forget
    if (autoListen()) {
      if (now.current.place) open(now.current.place, true)
      else void start(true)
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      stopAll()
      releaseAudio()
    }
  }, [])

  // The screen stays on while you play
  useEffect(() => {
    if (mode !== 'listening') return
    let lock: WakeLockSentinel | undefined
    let over = false
    navigator.wakeLock?.request('screen').then((l) => (over ? void l.release() : (lock = l)), () => undefined)
    return () => {
      over = true
      void lock?.release()
    }
  }, [mode])

  /** Starts again from the top: a course step, or free play with all or some of the keyboards */
  const restart = (p: Place | null, kbs: number[] | null = null) => {
    stopAll()
    setLearned(false)
    setCheer('')
    setTricky([])
    setError('')
    setHeardAt(null)
    if (p) return open(p, autoListen())
    put(null)
    setOnly(kbs)
    now.current.steps = notesOf(null, kbs)
    go(0)
    if (autoListen()) void start(true)
  }

  if (done) {
    return (
      <div className="mp-finish">
        <div>
          <p className="eyebrow">{song.title}</p>
          <h1>{learned ? <>You know <em>the whole song.</em></> : <>Song <em>Complete</em></>}</h1>
          <p>{learned ? 'Every step is done. Play it whenever you like.' : tricky.length ? `${steps.length} notes played. ${tricky.length} ${tricky.length === 1 ? 'part was' : 'parts were'} a bit tricky.` : `${steps.length} notes played, with nothing missed.`}</p>
          <div className="ms-actions">
            {!learned && tricky.length > 0 && <button className="btn big" onClick={() => restart(null, [...tricky].sort((a, b) => a - b))}>Repeat the tricky parts</button>}
            <button className={`btn big ${tricky.length && !learned ? 'ghost' : ''}`} onClick={() => restart(null)}>Play the full song</button>
            <Link className="btn big ghost" to={musicHome().to} state={musicHome().state}>Back to {musicHome().label}</Link>
          </div>
        </div>
      </div>
    )
  }

  const secret = memory && wrong === null
  const far = secret ? null : leap(last, cur.midis[0])
  const kbs = [...new Set(all.map((s) => s.kb))]
  return (
    <div className="mp">
      <div className="mp-stick">
      <header className="mp-top">
        <Link to={`/music/song/${id}`} className="mp-back" aria-label="Back to the song page"><ArrowLeft size={22} aria-hidden /></Link>
        <div className="mp-title">
          <h1>{song.title}</h1>
          <p className="mp-where">{lesson ? <strong>Step {place!.step + 1} of {course.length}</strong> : <>Note {Math.min((heardAt ?? at) + 1, steps.length)} of {steps.length}</>}</p>
        </div>
        <button className="mp-notes" onClick={() => {
          sheet.current?.showModal()
          sheet.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'center' })
        }}><ListMusic size={20} aria-hidden /><span>Notes</span></button>
        {place && (
          <div className="mp-prog" role="progressbar" aria-label="Steps done" aria-valuemin={0} aria-valuemax={course.length} aria-valuenow={place.done.length}>
            <i style={{ width: `${(place.done.length / course.length) * 100}%` }} />
          </div>
        )}
      </header>

      <div className="mp-now">
        {lesson && lesson.goal > 1 && <p className="mp-task">Round {place!.clean + 1} of {lesson.goal}</p>}
        <p className="mp-say" role="status">
          {error || (wrong !== null ? <span>Heard <strong>{pitchClassName(wrong)}</strong>, Try <strong>{cur.label}</strong></span> : cheer || (far !== null ? <Leap keys={far} /> : task()))}
        </p>
        {!memory && <p className="sr-only" aria-live="polite">{mode === 'tune' ? 'Playing' : 'Next'} {cur.label}</p>}
        <Keyboard large kb={song.keyboards[cur.kb]} at={cur.n} wrong={wrong} hide={memory} />
      </div>
      </div>

      <main className="mp-main">
        {offBy !== 0 && mode === 'listening' && (
          <div className="mp-tune">
            <span>Your piano sounds a little {offBy < 0 ? 'low' : 'high'}.</span>
            <button className="btn ghost" onClick={() => {
              tuning.current += offBy
              if (mic.current) mic.current.detector.tuning = tuning.current
              cents.current = []
              setOffBy(0)
            }}>Match my piano</button>
          </div>
        )}
        <div className="mp-whole"><WholePiano last={last} midi={secret ? null : cur.midis[0]} from={song.keyboards[cur.kb].first.midi} /></div>
      </main>

      <dialog ref={sheet} className="mp-sheet" aria-labelledby="notes" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div>
          <header>
            <h2 id="notes">All <em>Notes</em></h2>
            <button className="mp-back" onClick={() => sheet.current?.close()} aria-label="Close"><X size={22} aria-hidden /></button>
          </header>
          <ol>
            {kbs.map((k) => (
              <li key={k} aria-current={k === cur.kb || undefined}>
                <p>Bar {song.keyboards[k].notes[0].bar + 1}{k === cur.kb && <strong>You’re here</strong>}</p>
                <Keyboard kb={song.keyboards[k]} />
              </li>
            ))}
          </ol>
        </div>
      </dialog>

      <footer className="mp-bar">
        <div className="mp-tools">
          <button onClick={back} disabled={at === 0 || listening}><Undo2 size={20} aria-hidden /><span>Back</span></button>
          <button onClick={() => { if (listening) { stopAll(); return finishStep(place!) } stopTuneOnly(); mark(); go(at + 1) }}><SkipForward size={20} aria-hidden /><span>Skip</span></button>
          <button onClick={hear} aria-pressed={mode === 'tune'} disabled={listening}>{mode === 'tune' && !listening ? <Square size={20} aria-hidden /> : <Ear size={20} aria-hidden />}<span>{mode === 'tune' && !listening ? 'Stop' : 'Hear it'}</span></button>
          <Link to={`/music/sync?back=${id}&play${full ? '&full' : ''}${piano.synced ? `&piano=${piano.id}` : ''}`}><AudioLines size={20} aria-hidden /><span>Calibrate</span></Link>
        </div>
        <div className="mp-go">
          <button className="btn ghost" onClick={() => { stopTuneOnly(); misses.current = new Map(); go(0) }} disabled={at === 0 || listening}><RotateCcw size={20} aria-hidden /><span>Restart</span></button>
          {listening ? (
            <button className={`btn big ${mode === 'tune' ? '' : 'pulse'}`} onClick={hear}>{mode === 'tune' ? <Square size={20} aria-hidden /> : <Play size={20} aria-hidden />}<span>{mode === 'tune' ? 'Stop' : 'Play it'}</span></button>
          ) : mode === 'listening' ? (
            <button className="mp-listen" onClick={stopAll} aria-label="Listening. Pause">
              <span className="mp-wave" ref={bars} aria-hidden>{[0.45, 0.75, 1, 0.6, 0.9, 0.5].map((h, i) => <i key={i} style={{ '--h': h } as React.CSSProperties} />)}</span>
              <span>Listening</span>
              <Pause size={20} aria-hidden />
            </button>
          ) : mode === 'tune' && resume.current ? (
            <button className="mp-listen" onClick={() => start()}>
              <MicOff size={20} aria-hidden />
              <span>Mic paused</span>
            </button>
          ) : (
            <button className={`btn big ${mode === 'idle' ? 'pulse' : ''}`} onClick={() => start()} disabled={mode === 'starting'}><Mic size={20} aria-hidden /><span>{mode === 'starting' ? 'Starting…' : at ? 'Carry on' : 'Start'}</span></button>
          )}
        </div>
        <p className="mp-keys" aria-hidden><kbd>Space</kbd> start or pause <kbd>H</kbd> hear it <kbd>←</kbd> back <kbd>→</kbd> skip</p>
      </footer>
    </div>
  )

  /** What to do now, in a few words */
  function task() {
    if (listening) return mode === 'tune' ? 'Listen and Watch the Keys' : 'Press Play It'
    if (memory) return `Play Note ${cur.n + 1} from Memory`
    return lesson?.kind === 'song' ? 'Play It Through' : 'Follow the Lilac Key'
  }

  /** Back to the first note of this keyboard, or of the one before when already there. Slips from there on are forgotten */
  function back() {
    stopTuneOnly()
    const kb = steps[Math.min(at, steps.length - 1)].kb
    const first = steps.findIndex((s) => s.kb === kb)
    const to = first < at ? first : steps.findIndex((s) => s.kb === steps[at - 1].kb)
    for (const i of misses.current.keys()) if (i >= to) misses.current.delete(i)
    go(to)
  }

  function stopTuneOnly() {
    if (mode === 'tune') endTune()
  }
}

/** A song from the library or from the player's own */
export function useSong(id?: string) {
  const { songs, ready } = useMusic()
  const text = LIBRARY.find((l) => l.id === id)?.text ?? songs.find((s) => s.id === id)?.text
  const song = useMemo(() => {
    if (!id || !text) return null
    const was = parseSong(text).song
    const now = phrased(was)
    movePlace(id, was, now)
    return now
  }, [id, text])
  return { song: song?.keyboards.some((k) => k.notes.some(isPlayed)) ? song : null, ready }
}

export function Missing({ ready }: { ready: boolean }) {
  return (
    <div className="mp-finish">
      <div>
        <h1>{ready ? 'This song isn’t here.' : 'Loading your song…'}</h1>
        {ready && <Link className="btn big" to={musicHome().to} state={musicHome().state}>Back to {musicHome().label}</Link>}
      </div>
    </div>
  )
}

export default function Practice() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const { song, ready } = useSong(id)
  return song ? <Player key={id} id={id!} song={song} full={params.has('full')} /> : <Missing ready={ready} />
}
