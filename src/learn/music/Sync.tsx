import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, Mic, SkipForward, TriangleAlert } from 'lucide-react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { listen, releaseAudio, type Mic as MicHandle } from './audio'
import { Keyboard } from './Keyboard'
import { learnPiano, median, PRESETS, type Reading, type SyncResult } from './piano'
import { hzToMidi } from './pitch'
import { pitchClassName, pitchFrom } from './song'
import { useMusic } from './store'
import { Leap, leap, WholePiano } from './WholePiano'

/** The keys to play, and the C each picture starts on. The last one is played softly. */
const KEYS = [
  { midi: 60, from: 60, say: 'Play middle C', where: 'It’s the C nearest the centre of your piano, often in line with the maker’s name. Find the 2 black keys in the middle. Middle C is the white key just to their left.' },
  { midi: 64, from: 60, say: 'Now E', where: 'The white key just right of those same 2 black keys.' },
  { midi: 67, from: 60, say: 'Now G', where: 'Go right to the next 3 black keys. G is the white key between the first and second.' },
  { midi: 72, from: 60, say: 'Now the next C up', where: 'Carry on right to the next 2 black keys. C is the white key just to their left.' },
  { midi: 79, from: 72, say: 'Now the G above that', where: 'Go right to the next 3 black keys. G is the white key between the first and second.' },
  { midi: 84, from: 72, say: 'Now the high C', where: 'Carry on right to the next 2 black keys. This C is just to their left, two Cs above middle C.' },
  { midi: 55, from: 48, say: 'Now the G below middle C', where: 'Start at middle C and go left to the nearest 3 black keys. G is the white key between the first and second.' },
  { midi: 48, from: 48, say: 'Now the C below middle C', where: 'Carry on left to the next 2 black keys. C is the white key just to their left.' },
  { midi: 60, from: 60, say: 'Middle C again, very softly', where: 'The same middle C you started with, just left of the 2 black keys in the middle.', soft: true },
]
const FRAMES = 14 // how long each key is measured for, about a third of a second

type Stage = 'intro' | 'starting' | 'room' | 'keys' | 'done'

export default function Sync() {
  const { pianos, savePiano } = useMusic()
  const [params] = useSearchParams()
  const back = params.get('back')
  const old = pianos.find((p) => p.id === params.get('piano'))
  const fromMusic = (useLocation().state as { music?: boolean } | null)?.music
  const playing = params.has('play')
  const home = back ? `/music/${playing ? 'play' : 'song'}/${back}${params.has('full') ? '?full' : ''}` : fromMusic ? '/music' : '/music/pianos'
  const navigate = useNavigate()
  const [stage, setStage] = useState<Stage>('intro')
  const [at, setAt] = useState(0)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<(SyncResult & { heard: number }) | null>(null)
  const mic = useRef<MicHandle | null>(null)
  const turn = useRef(0)
  const bars = useRef<HTMLSpanElement>(null)
  const live = useRef({ at: 0, room: 0, soft: null as number | null, readings: [] as Reading[] })

  const stop = () => {
    turn.current++
    mic.current?.stop()
    mic.current = null
  }
  useEffect(() => {
    const hide = () => {
      if (!document.hidden || !mic.current) return
      stop()
      setStage('intro')
      setError('Syncing stopped when you left Leap. Press Start to go again.')
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      stop()
      releaseAudio()
    }
  }, [])

  const next = () => {
    const s = live.current
    setNote('')
    if (s.at + 1 < KEYS.length) {
      s.at++
      if (mic.current) mic.current.detector.expect = KEYS[s.at].midi % 12
      return setAt(s.at)
    }
    stop()
    if (s.readings.length < 4) {
      setStage('intro')
      setError('Leap didn’t hear enough keys. Move your phone closer to the piano, then press Start to go again.')
      return
    }
    setResult({ ...learnPiano(s.readings, s.room, s.soft), heard: s.readings.length })
    setStage('done')
  }

  const start = async () => {
    stop()
    const mine = ++turn.current
    live.current = { at: 0, room: 0, soft: null, readings: [] }
    setAt(0)
    setError('')
    setNote('')
    setStage('starting')
    const quiet: number[] = []
    let hold: { cents: number[]; loud: number; overtones: number[][]; frames: number; elsewhere: number } | null = null
    try {
      const m = await listen(
        (h) => {
          const s = live.current
          const key = KEYS[s.at]
          if (!s.room || hold) return
          // The name is right. Which octave it was shows once the note has settled
          if (h.midi % 12 === key.midi % 12) hold = { cents: [], loud: 0, overtones: [], frames: 0, elsewhere: 0 }
          else setNote(`Heard ${pitchClassName(h.midi)}. Play the lilac key.`)
        },
        (rms, pitch) => {
          const s = live.current
          bars.current?.style.setProperty('--level', String(Math.min(1, Math.max(0, (20 * Math.log10(rms + 1e-6) + 66) / 44))))
          if (!s.room) {
            // The first moments are the microphone waking up
            quiet.push(rms)
            if (quiet.length < 90) return
            s.room = Math.max(1e-5, median(quiet.slice(20)))
            return setStage('keys')
          }
          if (!hold || !mic.current) return
          const key = KEYS[s.at]
          hold.frames++
          hold.loud = Math.max(hold.loud, rms)
          const cents = pitch ? (hzToMidi(pitch.hz) - key.midi) * 100 : 99
          if (Math.abs(cents) < 60) {
            hold.cents.push(cents)
            hold.overtones.push(mic.current.detector.overtones(key.midi, mic.current.sampleRate))
          } else if (pitch) hold.elsewhere++
          if (hold.frames < FRAMES) return
          const got = hold
          hold = null
          if (got.cents.length < 4 && got.elsewhere > 7) return setNote(`Not that ${pitchClassName(key.midi)}. Play the lilac key.`)
          if (key.soft) s.soft = got.loud
          else if (got.cents.length < 4) return setNote('Let it fade, then play it again.')
          else s.readings.push({ midi: key.midi, cents: median(got.cents), loud: got.loud, overtones: [0, 1, 2].map((i) => median(got.overtones.map((o) => o[i]))) })
          next()
        },
        () => {
          stop()
          setStage('intro')
          setError('The microphone stopped. Press Start to go again.')
        },
      )
      if (mine !== turn.current) return m.stop()
      // Nothing is known about this piano yet, so a key can be up to half way to the next one
      m.detector.piano = { ...PRESETS[0], tolerance: 50, softest: 0.002 }
      m.detector.expect = KEYS[0].midi % 12
      mic.current = m
      setStage((s) => (s === 'starting' ? 'room' : s))
    } catch (e) {
      if (mine !== turn.current) return
      setStage('intro')
      setError((e as Error).message)
    }
  }

  const key = KEYS[at]
  const first = pitchFrom(key.from)
  const last = KEYS[at - 1]?.midi
  const far = leap(last, key.midi)
  return (
    <div className="ms ms-add">
      <Link to={home} className="mt"><ArrowLeft size={18} aria-hidden /><span>{back ? 'Back to the song' : fromMusic ? 'Music' : 'Your piano'}</span></Link>

      {stage === 'done' && result ? (
        <>
          <h1>Your piano is <em>synced</em></h1>
          <ul className="ms-facts">
            <li><Check size={20} strokeWidth={2.5} aria-hidden /><span>{result.heard} of {KEYS.length - 1} keys heard clearly</span></li>
            <li><Check size={20} strokeWidth={2.5} aria-hidden /><span>{Math.abs(result.tuning) < 5 ? 'In tune' : `${Math.abs(result.tuning)} cents ${result.tuning < 0 ? 'low' : 'high'}, and Leap now allows for that`}</span></li>
            {result.noisy && <li><TriangleAlert size={20} aria-hidden /><span>The room is noisy. Turn off fans or music, then sync again.</span></li>}
            {result.quiet && <li><TriangleAlert size={20} aria-hidden /><span>The piano sounds quiet. Move your phone closer, then sync again.</span></li>}
            {!result.noisy && !result.quiet && <li><Check size={20} strokeWidth={2.5} aria-hidden /><span>Good and loud, with a quiet room</span></li>}
          </ul>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const name = String(new FormData(e.currentTarget).get('name')).trim() || 'My piano'
              savePiano({ ...result.settings, id: old?.id ?? crypto.randomUUID(), name, synced: new Date().toISOString() })
              navigate(home)
            }}
          >
            <div className="ms-field">
              <label htmlFor="piano-name">Piano name</label>
              <input id="piano-name" name="name" autoComplete="off" maxLength={40} defaultValue={old?.name ?? (pianos.length ? `My piano ${pianos.length + 1}` : 'My piano')} />
            </div>
            <div className="ms-actions">
              <button className="btn">Save piano</button>
              <button type="button" className="btn ghost" onClick={start}>Sync again</button>
            </div>
          </form>
        </>
      ) : stage === 'keys' ? (
        <>
          <p className="eyebrow">Key {at + 1} of {KEYS.length}</p>
          <h1 className="ms-say" aria-live="polite">{key.say}</h1>
          <p className="ms-heard" role="status">{note || (far !== null ? <Leap keys={far} /> : 'Hold it until the next key shows.')}</p>
          <Keyboard large kb={{ first, notes: [{ rest: false, tied: false, len: 1, tune: pitchFrom(key.midi), extra: [], bar: 0, start: 0 }] }} at={0} />
          <div className="ms-where">
            <h2>Where it is on your piano</h2>
            <p>{key.where}</p>
            <WholePiano last={last} midi={key.midi} from={key.from} />
          </div>
          <div className="ms-live">
            <span className="mp-listen as-status"><span className="mp-wave" ref={bars} aria-hidden>{[0.45, 0.75, 1, 0.6, 0.9, 0.5].map((h, i) => <i key={i} style={{ '--h': h } as React.CSSProperties} />)}</span><span>Listening</span></span>
            <button className="btn ghost" onClick={next}><SkipForward size={18} aria-hidden /><span>Skip key</span></button>
          </div>
        </>
      ) : stage === 'room' ? (
        <>
          <h1>Shh, <em>listening</em></h1>
          <p className="lede" role="status">Stay quiet for two seconds.</p>
        </>
      ) : (
        <>
          <h1>{old ? <>Sync it <em>again</em></> : <>Sync your <em>piano</em></>}</h1>
          <p className="lede">So Leap knows which key you play.</p>
          <ul className="ms-facts">
            <li><Check size={20} strokeWidth={2.5} aria-hidden /><span>Put your phone where it sits when you play</span></li>
            <li><Check size={20} strokeWidth={2.5} aria-hidden /><span>Stay quiet for two seconds</span></li>
            <li><Check size={20} strokeWidth={2.5} aria-hidden /><span>Play {KEYS.length} keys, one at a time, without the pedal</span></li>
          </ul>
          {error && <p className="ms-flag" role="alert">{error}</p>}
          <button className="btn wide" onClick={start} disabled={stage === 'starting'}><Mic size={20} aria-hidden /><span>{stage === 'starting' ? 'Starting…' : 'Start'}</span></button>
          <p className="ms-quiet">Sound stays on your phone. Nothing is recorded.</p>
        </>
      )}
    </div>
  )
}
