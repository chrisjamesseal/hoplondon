import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, AudioLines, Ear, Mic, MicOff, Pause, Play, RotateCcw, SkipForward, Square, Undo2 } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { listen, playTune, releaseAudio, type Mic as MicHandle } from './audio'
import { Keyboard } from './Keyboard'
import { LIBRARY } from './library'
import { autoListen, courseOf, isClean, savedPlace, savePlace, trickyBit, type Place } from './course'
import { isPlayed, noteLabel, parseSong, pitchClassName, timeline, type Song } from './song'
import { musicHome } from './origin'
import { useMusic, usePiano } from './store'
import { WholePiano } from './WholePiano'

/** A few notes that went wrong, played on their own before the step carries on */
type Drill = { from: number; to: number; clean: number; tries: number }
type Mode = 'idle' | 'starting' | 'listening' | 'tune'
type Step = { kb: number; n: number; midis: number[]; label: string }

function Player({ id, song, full }: { id: string; song: Song; full: boolean }) {
  const all = useMemo(
    () => song.keyboards.flatMap((k, kb) => k.notes.filter(isPlayed).map((x, n): Step => ({ kb, n, midis: [x.tune, ...x.extra].map((p) => p.midi), label: noteLabel(x.tune, x.tune.midi === k.first.midi) }))),
    [song],
  )
  const course = useMemo(() => courseOf(song), [song])
  const [place, setPlace] = useState<Place | null>(() => (full ? null : savedPlace(id, course.steps))) // null while playing the full song freely
  const [drill, setDrill] = useState<Drill | null>(null)
  const [only, setOnly] = useState<number[] | null>(null) // keyboards to repeat in free play
  const [cheer, setCheer] = useState('')
  const notesOf = (p: Place | null, d: Drill | null, some: number[] | null = null) => {
    const kbs = p ? course.steps[p.step].kbs : some
    const list = kbs ? all.filter((s) => kbs.includes(s.kb)) : all
    return d ? list.slice(d.from, d.to) : list
  }
  const steps = useMemo(() => notesOf(place, drill, only), [all, place?.step, drill?.from, drill?.to, only])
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
  const bars = useRef<HTMLSpanElement>(null)
  const resume = useRef(false) // the microphone was on before Hear it, so it comes back afterwards
  const turn = useRef(0) // goes up on every start and stop, so a late microphone answer is dropped
  // Sound callbacks outlive the render that made them, so they read and write what is current here
  const now = useRef({ at, steps, place, drill, mode })
  now.current = { at, steps, place, drill, mode }
  const setMode = (m: Mode) => {
    now.current.mode = m
    showMode(m)
  }
  const misses = useRef(new Map<number, number>()) // wrong, skipped or repeated notes in this run
  const wasOn = useRef(false) // listening when the player left the app

  const done = learned || at >= steps.length
  const cur = steps[Math.min(heardAt ?? at, steps.length - 1)]
  const lesson = place && course.steps[place.step]
  const listening = lesson?.kind === 'listen'
  const memory = lesson?.kind === 'learn' && place!.clean > 0 && !drill && mode !== 'tune'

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
  const put = (p: Place | null, d: Drill | null = null) => {
    now.current.place = p
    now.current.drill = d
    now.current.steps = notesOf(p, d)
    setPlace(p)
    setDrill(d)
    setOnly(null)
    misses.current = new Map()
    if (p) savePlace(id, p)
  }
  /** Opens a step ready to play: a tune to hear, or the microphone */
  const open = (p: Place, on: boolean) => {
    const was = mic.current
    put(p)
    if (course.steps[p.step].kind === 'listen') {
      stopAll()
      go(0)
      if (on) hear()
      return
    }
    go(0)
    if (on && !was) void start(true)
  }
  /** The end of a run: a clean one counts, and a slip brings up the tricky notes on their own */
  const endRun = (p: Place): void => {
    const d = now.current.drill
    const notes = now.current.steps.length
    const slips = misses.current.size
    if (d) {
      const clean = d.clean + (slips ? 0 : 1)
      const over = clean >= 2 || d.tries >= 3
      setCheer(over ? 'Now All of It' : slips ? 'Once More' : 'Good, Go Again')
      put(p, over ? null : { ...d, clean, tries: d.tries + 1 })
      return go(0)
    }
    const step = course.steps[p.step]
    if (!isClean(slips, notes)) {
      const bit = trickyBit(misses.current, notes)
      setCheer(bit ? 'Just the Tricky Bit' : 'Nearly, Go Again')
      put(p, bit && { from: bit[0], to: bit[1], clean: 0, tries: 0 })
      return go(0)
    }
    if (p.clean + 1 < step.goal) {
      setCheer(step.kind === 'learn' && p.clean === 0 ? 'Good, Now from Memory' : 'Good, Go Again')
      put({ ...p, clean: p.clean + 1 })
      return go(0)
    }
    finishStep(p)
  }
  const finishStep = (p: Place) => {
    const done = [...new Set([...p.done, p.step])]
    if (p.step + 1 >= course.steps.length) {
      stopAll()
      setLearned(true)
      return put({ step: 0, clean: 0, done })
    }
    open({ step: p.step + 1, clean: 0, done }, true)
    setCheer(course.steps[p.step].kind === 'listen' ? 'Your Turn' : 'Step Done')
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
  const miss = (i = now.current.at) => misses.current.set(i, (misses.current.get(i) ?? 0) + 1)
  const mark = () => {
    miss()
    const kb = now.current.steps[now.current.at]?.kb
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
      if (ok && p && course.steps[p.step].kind === 'listen') {
        stopAll()
        return finishStep(p)
      }
      endTune()
      if (!ok) setError(p && course.steps[p.step].kind === 'listen' ? '' : 'The sound didn’t start. Press Hear it again.')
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
    now.current.steps = notesOf(null, null, kbs)
    go(0)
    if (autoListen()) void start(true)
  }

  if (done) {
    return (
      <div className="mp-finish">
        <div>
          <p className="eyebrow">{song.title}</p>
          <h1>{learned ? <>You know <em>the whole song.</em></> : <>Lovely. <em>That’s all of it.</em></>}</h1>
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

  const shown = [...new Set(steps.map((s) => s.kb))]
  const upNext = shown.slice(shown.indexOf(cur.kb) + 1, shown.indexOf(cur.kb) + 3)
  return (
    <div className="mp">
      <div className="mp-stick">
      <header className="mp-top">
        <Link to={`/music/song/${id}`} className="mp-back" aria-label="Back to the song page"><ArrowLeft size={22} aria-hidden /></Link>
        <div className="mp-title">
          <h1>{song.title}</h1>
          <p className="mp-where">{lesson ? <><strong>Step {place!.step + 1} of {course.steps.length}</strong> {lesson.title}</> : <>Note {Math.min((heardAt ?? at) + 1, steps.length)} of {steps.length}</>}</p>
        </div>
        {place && (
          <div className="mp-prog" role="progressbar" aria-label="Steps done" aria-valuemin={0} aria-valuemax={course.steps.length} aria-valuenow={place.done.length}>
            <i style={{ width: `${(place.done.length / course.steps.length) * 100}%` }} />
          </div>
        )}
      </header>

      <div className="mp-now">
        {lesson && (drill || lesson.goal > 1) && <p className="mp-task">{drill ? 'Tricky Bit' : `Round ${place!.clean + 1} of ${lesson.goal}`}</p>}
        <p className="mp-say" role="status">
          {error || (wrong !== null ? <span>Heard <strong>{pitchClassName(wrong)}</strong>, Try <strong>{cur.label}</strong></span> : cheer || task())}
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
        <div className="mp-whole"><WholePiano midi={memory && wrong === null ? null : cur.midis[0]} from={song.keyboards[cur.kb].first.midi} /></div>
        {upNext.length > 0 && (
          <section className="mp-next" aria-label="Coming up">
            {upNext.map((k) => <Keyboard key={k} kb={song.keyboards[k]} at={-1} />)}
          </section>
        )}
      </main>

      <footer className="mp-bar">
        <div className="mp-tools">
          <button onClick={() => { stopTuneOnly(); miss(at - 1); go(at - 1) }} disabled={at === 0 || listening}><Undo2 size={20} aria-hidden /><span>Back</span></button>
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
      </footer>
    </div>
  )

  /** What to do now, in a few words */
  function task() {
    if (listening) return mode === 'tune' ? 'Listen and Watch the Keys' : 'Press Play It'
    if (drill) return drill.clean ? 'Play It Once More' : 'Play It Twice More'
    if (memory) return `Play Note ${cur.n + 1} from Memory`
    return lesson && lesson.kind !== 'learn' ? 'Play It Through' : 'Follow the Lilac Key'
  }

  function stopTuneOnly() {
    if (mode === 'tune') endTune()
  }
}

/** A song from the library or from the player's own */
export function useSong(id?: string) {
  const { songs, ready } = useMusic()
  const text = LIBRARY.find((l) => l.id === id)?.text ?? songs.find((s) => s.id === id)?.text
  const song = useMemo(() => (text ? parseSong(text).song : null), [text])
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
