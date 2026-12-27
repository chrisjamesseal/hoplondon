import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, Ear, Mic, MicOff, Pause, RotateCcw, SkipForward, Square, Undo2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { listen, playTune, releaseAudio, type Mic as MicHandle } from './audio'
import { hzToMidi } from './pitch'
import { Keyboard } from './Keyboard'
import { LIBRARY } from './library'
import { isPlayed, noteLabel, parseSong, partsOf, pitchClassName, timeline, type Song } from './song'
import { musicHome } from './origin'
import { useMusic, usePiano } from './store'

/** Learning in parts: which one, how many clean runs it has had, and the furthest part reached */
type Run = { part: number; clean: number; top: number }
const CLEAN_RUNS = 3
const runKey = (id: string) => `leap-parts:${id}`
function savedRun(id: string, count: number): Run | null {
  try {
    const r = JSON.parse(localStorage.getItem(runKey(id)) ?? 'null') as Run | null
    return r && r.part < count ? r : null
  } catch {
    return null
  }
}

type Step = { kb: number; n: number; midis: number[]; label: string }

function Player({ id, song }: { id: string; song: Song }) {
  const all = useMemo(
    () => song.keyboards.flatMap((k, kb) => k.notes.filter(isPlayed).map((x, n): Step => ({ kb, n, midis: [x.tune, ...x.extra].map((p) => p.midi), label: noteLabel(x.tune, x.tune.midi === k.first.midi) }))),
    [song],
  )
  const parts = useMemo(() => partsOf(song), [song])
  const [run, setRun] = useState(() => savedRun(id, parts.length))
  const [only, setOnly] = useState<number[] | null>(() => (run ? parts[run.part].kbs : null)) // keyboards to repeat
  const [cheer, setCheer] = useState('')
  const steps = useMemo(() => (only ? all.filter((s) => only.includes(s.kb)) : all), [all, only])
  const [at, setAt] = useState(0)
  const [mode, setMode] = useState<'idle' | 'starting' | 'listening' | 'tune'>('idle')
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
  const readout = useRef<HTMLParagraphElement>(null)
  const resume = useRef(false) // the microphone was on before Hear it, so it comes back afterwards
  const turn = useRef(0) // goes up on every start and stop, so a late microphone answer is dropped
  const now = useRef({ at, steps, run })
  now.current = { at, steps, run }
  const slip = useRef(false) // a wrong, skipped or repeated note, so this run isn't a clean one

  const done = learned || at >= steps.length
  const cur = steps[Math.min(heardAt ?? at, steps.length - 1)]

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
  const learn = (r: Run | null) => {
    now.current.run = r
    setRun(r)
    const kbs = r && parts[r.part].kbs
    now.current.steps = kbs ? all.filter((s) => kbs.includes(s.kb)) : all
    setOnly(kbs)
    slip.current = false
    try {
      if (r) localStorage.setItem(runKey(id), JSON.stringify(r))
      else localStorage.removeItem(runKey(id))
    } catch {
      // Not remembered, still works
    }
  }
  /** The end of a part: a clean run counts, and enough of them moves on to the next part */
  const endRun = (r: Run) => {
    const clean = r.clean + (slip.current ? 0 : 1)
    const bars = (p: number) => `bars ${parts[p].from} to ${parts[p].to}`
    if (clean < CLEAN_RUNS) {
      setCheer(slip.current ? 'Nearly. Once more from the top.' : `Clean run, ${CLEAN_RUNS - clean} to go.`)
      learn({ ...r, clean })
    } else if (r.part + 1 < parts.length) {
      setCheer(`Got it. Now ${bars(r.part + 1)}.`)
      learn({ part: r.part + 1, clean: 0, top: Math.max(r.top, r.part + 1) })
    } else {
      stopAll()
      setLearned(true)
      return learn(null)
    }
    go(0)
  }
  const go = (i: number) => {
    if (now.current.run && i >= now.current.steps.length) return endRun(now.current.run)
    if (i > 0) setCheer('')
    now.current.at = i
    setAt(i)
    setWrong(null)
    if (mic.current) mic.current.detector.expect = now.current.steps[i] ? now.current.steps[i].midis[0] % 12 : null
    if (i >= now.current.steps.length) stopAll()
  }
  const mark = () => {
    slip.current = true
    const kb = now.current.steps[now.current.at]?.kb
    if (kb !== undefined) setTricky((t) => (t.includes(kb) ? t : [...t, kb]))
  }

  const start = async () => {
    stopAll()
    const mine = ++turn.current
    setError('')
    setMode('starting')
    let shownAt = 0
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
        (rms, pitch) => {
          // Loudness in decibels, so a quiet piano still moves the bars
          const db = 20 * Math.log10(rms + 1e-6)
          bars.current?.style.setProperty('--level', String(Math.min(1, Math.max(0, (db + 66) / 44))))
          if (!readout.current?.offsetParent || Date.now() - shownAt < 150) return
          shownAt = Date.now()
          const m = pitch && Math.round(hzToMidi(pitch.hz))
          readout.current.textContent = `${Math.round(db)} dB, ${m ? `${pitch!.hz.toFixed(1)} Hz, near ${pitchClassName(m)}${Math.floor(m / 12) - 1}, ${Math.round(pitch!.clarity * 100)}% clear` : 'no single pitch'}`
        },
        () => {
          setMode('idle')
          setError('The microphone stopped. Press Start to carry on.')
        },
      )
      if (mine !== turn.current) return m.stop()
      m.detector.piano = piano
      m.detector.tuning = tuning.current
      m.detector.expect = steps[now.current.at].midis[0] % 12
      mic.current = m
      setMode('listening')
    } catch (e) {
      if (mine !== turn.current) return
      setMode('idle')
      setError((e as Error).message)
    }
  }

  const hear = () => {
    if (mode === 'tune') return endTune()
    const wasListening = mode === 'listening'
    stopAll() // the microphone is off while the tune plays, so Leap can't hear itself
    resume.current = wasListening
    setWrong(null)
    setError('')
    const beat = 60 / song.tempo
    const rest = timeline(song, only).slice(at)
    const notes = rest.map((x) => ({ midis: x.midis, at: (x.at - rest[0].at) * beat, len: x.len * beat }))
    setMode('tune')
    stopTune.current = playTune(notes, (i) => setHeardAt(at + i), (ok) => {
      endTune()
      if (!ok) setError('The sound didn’t start. Press Hear it again.')
    })
  }
  const endTune = () => {
    const again = resume.current
    stopAll()
    if (again) void start()
  }

  // Leaving the page or switching apps turns the microphone off
  useEffect(() => {
    const hide = () => document.hidden && stopAll()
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

  const restart = (kbs: number[] | null, r: Run | null = null) => {
    stopAll()
    learn(r)
    if (kbs) setOnly(kbs)
    setLearned(false)
    setCheer('')
    setTricky([])
    setAt(0)
    setWrong(null)
  }

  if (done) {
    return (
      <div className="mp-finish">
        <div>
          <p className="eyebrow">{song.title}</p>
          <h1>{learned ? <>You know <em>every part.</em></> : <>Lovely. <em>That’s all of it.</em></>}</h1>
          <p>{learned ? 'Now try the whole song in one go.' : tricky.length ? `${steps.length} notes played. ${tricky.length} ${tricky.length === 1 ? 'part was' : 'parts were'} a bit tricky.` : `${steps.length} notes played, with nothing missed.`}</p>
          <div className="ms-actions">
            {!learned && tricky.length > 0 && <button className="btn big" onClick={() => restart([...tricky].sort((a, b) => a - b))}>Repeat the tricky parts</button>}
            <button className={`btn big ${tricky.length && !learned ? 'ghost' : ''}`} onClick={() => restart(null)}>Play the whole song</button>
            <Link className="btn big ghost" to={musicHome().to} state={musicHome().state}>Back to {musicHome().label}</Link>
          </div>
        </div>
      </div>
    )
  }

  const shown = [...new Set(steps.map((s) => s.kb))]
  const upNext = shown.slice(shown.indexOf(cur.kb) + 1, shown.indexOf(cur.kb) + 3)
  const both = cur.midis.length > 1
  return (
    <div className="mp">
      <div className="mp-stick">
      <header className="mp-top">
        <Link to={musicHome().to} state={musicHome().state} className="mp-back" aria-label={`Back to ${musicHome().label}`}><ArrowLeft size={22} aria-hidden /></Link>
        <div className="mp-title">
          <h1>{song.title}</h1>
          {run && (
            <div className="mp-run">
              <span>Bars {parts[run.part].from} to {parts[run.part].to}</span>
              <span className="mp-count">{(heardAt ?? at) + 1} of {steps.length}</span>
              <span className="mp-pips" role="img" aria-label={`${run.clean} of ${CLEAN_RUNS} clean runs`}>
                {Array.from({ length: CLEAN_RUNS }, (_, i) => <i key={i} className={i < run.clean ? 'on' : ''}>{i < run.clean && <Check size={14} strokeWidth={3} />}</i>)}
              </span>
            </div>
          )}
        </div>
        {!run && <span className="mp-count">{(heardAt ?? at) + 1} of {steps.length}</span>}
      </header>

      <div className="mp-now">
        <div className="mp-status" aria-live="polite">
          {error ? <p>{error}</p>
            : wrong !== null ? <p>Heard <strong>{pitchClassName(wrong)}</strong>. Try <strong>{cur.label}</strong>, number {cur.n + 1}.</p>
            : <p>{cheer && `${cheer} `}{mode === 'tune' ? 'Playing' : mode === 'idle' && at === 0 ? 'Press Start, then play' : 'Next'} <strong>{cur.label}</strong>{both && ', either octave'}</p>}
        </div>
        <Keyboard large kb={song.keyboards[cur.kb]} at={cur.n} wrong={wrong} />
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
        <section className="mp-how" aria-label="How to practise">
          <div className="view-toggle" role="group" aria-label="How much to play">
            <button type="button" className={run ? '' : 'on'} aria-pressed={!run} onClick={() => run && restart(null)}>Whole song</button>
            <button type="button" className={run ? 'on' : ''} aria-pressed={!!run} onClick={() => run || restart(null, { part: 0, clean: 0, top: 0 })}>8 bars at a time</button>
          </div>
          {run && (
            <>
              <p>{CLEAN_RUNS} runs with no wrong notes{parts.length === 1 ? '' : ' to move on'}.</p>
              {parts.length === 1 ? <p className="mp-one">Bars {parts[0].from} to {parts[0].to}</p> : (
                <div className="mp-parts" role="group" aria-label="Choose bars">
                  <span>Bars</span>
                  {parts.map((p, i) => (
                    <button key={i} type="button" aria-current={i === run.part || undefined} aria-label={`Bars ${p.from} to ${p.to}`} onClick={() => i !== run.part && restart(null, { part: i, clean: 0, top: run.top })}>
                      {i < run.top && <Check size={16} strokeWidth={2.5} aria-label="Done" />}{p.from} to {p.to}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
        {upNext.length > 0 && (
          <section className="mp-next" aria-label="Coming up">
            <p className="eyebrow">Coming up</p>
            {upNext.map((k) => <Keyboard key={k} kb={song.keyboards[k]} at={-1} />)}
          </section>
        )}
        <p className="mp-hint">Leap checks the note name only, not the octave or the timing. Sound stays on your phone.</p>
        {mode === 'listening' && (
          <details className="mp-heard">
            <summary>What the microphone hears</summary>
            <p ref={readout}>Play a key</p>
          </details>
        )}
        <p className="mp-hint mp-piano">Listening for: {piano.name}. <Link to={`/music/pianos?back=${id}`}>Change or sync</Link></p>
      </main>

      <footer className="mp-bar">
        <div className="mp-tools">
          <button onClick={() => { stopTuneOnly(); slip.current = true; go(at - 1) }} disabled={at === 0}><Undo2 size={20} aria-hidden /><span>Back</span></button>
          <button onClick={() => { stopTuneOnly(); mark(); go(at + 1) }}><SkipForward size={20} aria-hidden /><span>Skip</span></button>
          <button onClick={hear} aria-pressed={mode === 'tune'}>{mode === 'tune' ? <Square size={20} aria-hidden /> : <Ear size={20} aria-hidden />}<span>{mode === 'tune' ? 'Stop' : 'Hear it'}</span></button>
        </div>
        <div className="mp-go">
          <button className="btn ghost" onClick={() => { stopTuneOnly(); slip.current = false; go(0) }} disabled={at === 0}><RotateCcw size={20} aria-hidden /><span>Restart</span></button>
          {mode === 'listening' ? (
            <button className="mp-listen" onClick={stopAll} aria-label="Listening. Pause">
              <span className="mp-wave" ref={bars} aria-hidden>{[0.45, 0.75, 1, 0.6, 0.9, 0.5].map((h, i) => <i key={i} style={{ '--h': h } as React.CSSProperties} />)}</span>
              <span>Listening</span>
              <Pause size={20} aria-hidden />
            </button>
          ) : mode === 'tune' && resume.current ? (
            <button className="mp-listen" onClick={start}>
              <MicOff size={20} aria-hidden />
              <span>Mic paused</span>
            </button>
          ) : (
            <button className="btn big" onClick={start} disabled={mode === 'starting'}><Mic size={20} aria-hidden /><span>{mode === 'starting' ? 'Starting…' : at ? 'Carry on' : 'Start'}</span></button>
          )}
        </div>
      </footer>
    </div>
  )

  function stopTuneOnly() {
    if (mode === 'tune') endTune()
  }
}

export default function Practice() {
  const { id } = useParams()
  const { songs, ready } = useMusic()
  const text = LIBRARY.find((l) => l.id === id)?.text ?? songs.find((s) => s.id === id)?.text
  const song = useMemo(() => (text ? parseSong(text).song : null), [text])
  if (song?.keyboards.some((k) => k.notes.some(isPlayed))) return <Player key={id} id={id!} song={song} />
  return (
    <div className="mp-finish">
      <div>
        <h1>{ready ? 'This song isn’t here.' : 'Loading your song…'}</h1>
        {ready && <Link className="btn big" to={musicHome().to} state={musicHome().state}>Back to {musicHome().label}</Link>}
      </div>
    </div>
  )
}
