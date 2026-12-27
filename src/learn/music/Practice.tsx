import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Ear, Mic, Pause, RotateCcw, SkipForward, Square, Undo2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { listen, playTune, releaseAudio, type Mic as MicHandle } from './audio'
import { Keyboard } from './Keyboard'
import { LIBRARY } from './library'
import { isPlayed, noteLabel, parseSong, pitchClassName, type Song } from './song'
import { useMusic } from './store'

type Step = { kb: number; n: number; midis: number[]; label: string }

function Player({ song }: { song: Song }) {
  const all = useMemo(
    () => song.keyboards.flatMap((k, kb) => k.notes.filter(isPlayed).map((x, n): Step => ({ kb, n, midis: [x.tune, ...x.extra].map((p) => p.midi), label: noteLabel(x.tune, x.tune.midi === k.first.midi) }))),
    [song],
  )
  const [only, setOnly] = useState<number[] | null>(null) // keyboards to repeat
  const steps = useMemo(() => (only ? all.filter((s) => only.includes(s.kb)) : all), [all, only])
  const [at, setAt] = useState(0)
  const [mode, setMode] = useState<'idle' | 'starting' | 'listening' | 'tune'>('idle')
  const [wrong, setWrong] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [tricky, setTricky] = useState<number[]>([])
  const [heardAt, setHeardAt] = useState<number | null>(null)
  const [offBy, setOffBy] = useState(0)
  const mic = useRef<MicHandle | null>(null)
  const stopTune = useRef<(() => void) | null>(null)
  const tuning = useRef(0)
  const cents = useRef<number[]>([])
  const bars = useRef<HTMLSpanElement>(null)
  const turn = useRef(0) // goes up on every start and stop, so a late microphone answer is dropped
  const now = useRef({ at, steps })
  now.current = { at, steps }

  const done = at >= steps.length
  const cur = steps[Math.min(heardAt ?? at, steps.length - 1)]

  const stopAll = () => {
    turn.current++
    mic.current?.stop()
    mic.current = null
    stopTune.current?.()
    stopTune.current = null
    setHeardAt(null)
    setMode('idle')
  }
  const go = (i: number) => {
    now.current.at = i
    setAt(i)
    setWrong(null)
    if (mic.current) mic.current.detector.expect = now.current.steps[i] ? now.current.steps[i].midis[0] % 12 : null
    if (i >= now.current.steps.length) stopAll()
  }
  const mark = () => {
    const kb = now.current.steps[now.current.at]?.kb
    if (kb !== undefined) setTricky((t) => (t.includes(kb) ? t : [...t, kb]))
  }

  const start = async () => {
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
        (rms) => bars.current?.style.setProperty('--level', String(Math.min(1, Math.sqrt(rms) * 2.6))),
        () => {
          setMode('idle')
          setError('The microphone stopped. Press Start to carry on.')
        },
      )
      if (mine !== turn.current) return m.stop()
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
    if (mode === 'tune') return stopAll()
    stopAll() // the microphone is off while the tune plays, so Leap can't hear itself
    setWrong(null)
    const beat = 60 / song.tempo
    const from = steps[at]
    let t = 0
    let begun = false
    const notes: Parameters<typeof playTune>[0] = []
    song.keyboards.forEach((k, kb) => {
      if (only && !only.includes(kb)) return
      let n = 0
      for (const x of k.notes) {
        const hit = isPlayed(x)
        if (hit && kb === from.kb && n === from.n) begun = true
        if (begun) {
          if (hit) notes.push({ midis: [x.tune, ...x.extra].map((p) => p.midi), at: t, len: x.len * beat })
          else if (x.tied && notes.length) notes[notes.length - 1].len += x.len * beat
          t += x.len * beat
        }
        if (hit) n++
      }
    })
    setMode('tune')
    stopTune.current = playTune(notes, (i) => setHeardAt(at + i), stopAll)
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

  const restart = (kbs: number[] | null) => {
    stopAll()
    setOnly(kbs)
    setTricky([])
    setAt(0)
    setWrong(null)
  }

  if (done) {
    return (
      <div className="mp-finish">
        <div>
          <p className="eyebrow">{song.title}</p>
          <h1>Lovely. <em>That’s all of it.</em></h1>
          <p>{tricky.length ? `${steps.length} notes played. ${tricky.length} ${tricky.length === 1 ? 'part was' : 'parts were'} a bit tricky.` : `${steps.length} notes played, with nothing missed.`}</p>
          <div className="ms-actions">
            {tricky.length > 0 && <button className="mb lilac big" onClick={() => restart([...tricky].sort((a, b) => a - b))}>Repeat the tricky parts</button>}
            <button className={`mb big ${tricky.length ? 'ghost' : 'lilac'}`} onClick={() => restart(null)}>Play the whole song</button>
            <Link className="mb big ghost" to="/music">Back to songs</Link>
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
      <header className="mp-top">
        <Link to="/music" className="mp-back" aria-label="Back to songs"><ArrowLeft size={22} aria-hidden /></Link>
        <h1>{song.title}</h1>
        <span className="mp-count">{(heardAt ?? at) + 1} of {steps.length}</span>
      </header>

      <main className="mp-main">
        <div className="mp-status" aria-live="polite">
          {error ? <p>{error}</p>
            : wrong !== null ? <p>Heard <strong>{pitchClassName(wrong)}</strong>. Try <strong>{cur.label}</strong>, number {cur.n + 1}.</p>
            : <p>{mode === 'tune' ? 'Playing' : 'Next'} <strong>{cur.label}</strong>{both && ', either octave'}</p>}
        </div>
        <Keyboard large kb={song.keyboards[cur.kb]} at={cur.n} wrong={wrong} />
        {offBy !== 0 && mode === 'listening' && (
          <div className="mp-tune">
            <span>Your piano sounds a little {offBy < 0 ? 'low' : 'high'}.</span>
            <button className="mb" onClick={() => {
              tuning.current += offBy
              if (mic.current) mic.current.detector.tuning = tuning.current
              cents.current = []
              setOffBy(0)
            }}>Match my piano</button>
          </div>
        )}
        {upNext.length > 0 && (
          <section className="mp-next" aria-label="Coming up">
            <p className="eyebrow">Coming up</p>
            {upNext.map((k) => <Keyboard key={k} kb={song.keyboards[k]} at={-1} />)}
          </section>
        )}
        <p className="mp-hint">Leap checks the note name only, not the octave or the timing. Sound stays on your phone.</p>
      </main>

      <footer className="mp-bar">
        <div className="mp-tools">
          <button onClick={() => { stopTuneOnly(); go(0) }} disabled={at === 0}><RotateCcw size={20} aria-hidden /><span>Restart</span></button>
          <button onClick={() => { stopTuneOnly(); go(at - 1) }} disabled={at === 0}><Undo2 size={20} aria-hidden /><span>Back</span></button>
          <button onClick={() => { stopTuneOnly(); mark(); go(at + 1) }}><SkipForward size={20} aria-hidden /><span>Skip</span></button>
          <button onClick={hear} aria-pressed={mode === 'tune'}>{mode === 'tune' ? <Square size={20} aria-hidden /> : <Ear size={20} aria-hidden />}<span>{mode === 'tune' ? 'Stop' : 'Hear it'}</span></button>
        </div>
        {mode === 'listening' ? (
          <button className="mp-listen" onClick={stopAll} aria-label="Listening. Pause">
            <span className="mp-wave" ref={bars} aria-hidden>{[0.45, 0.75, 1, 0.6, 0.9, 0.5].map((h, i) => <i key={i} style={{ '--h': h } as React.CSSProperties} />)}</span>
            <span>Listening</span>
            <Pause size={20} aria-hidden />
          </button>
        ) : (
          <button className="mb lilac big" onClick={start} disabled={mode === 'starting'}><Mic size={20} aria-hidden /><span>{mode === 'starting' ? 'Starting…' : at ? 'Carry on' : 'Start'}</span></button>
        )}
      </footer>
    </div>
  )

  function stopTuneOnly() {
    if (mode === 'tune') stopAll()
  }
}

export default function Practice() {
  const { id } = useParams()
  const { songs, ready } = useMusic()
  const text = LIBRARY.find((l) => l.id === id)?.text ?? songs.find((s) => s.id === id)?.text
  const song = useMemo(() => (text ? parseSong(text).song : null), [text])
  if (song?.keyboards.some((k) => k.notes.some(isPlayed))) return <Player key={id} song={song} />
  return (
    <div className="mp-finish">
      <div>
        <h1>{ready ? 'This song isn’t here.' : 'Loading your song…'}</h1>
        {ready && <Link className="mb lilac big" to="/music">Back to songs</Link>}
      </div>
    </div>
  )
}
