import { useMemo, useState } from 'react'
import { ArrowLeft, Check, Piano, Play } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AUTO, autoListen, courseOf, savedPlace, savePlace } from './course'
import { Missing, useSong } from './Practice'
import { musicHome } from './origin'
import { isPlayed, type Song } from './song'
import { usePiano } from './store'

const WHAT = { listen: 'Hear It Played', learn: 'Follow the Lilac Key', memory: 'From Memory', song: 'Start to Finish' }

/** Everything you choose before playing, so the screen with the piano only has the piano */
function Start({ id, song }: { id: string; song: Song }) {
  const steps = useMemo(() => courseOf(song), [song])
  const place = useMemo(() => savedPlace(id, steps), [id, steps])
  const [full, setFull] = useState(false)
  const [auto, setAuto] = useState(autoListen)
  const piano = usePiano()
  const navigate = useNavigate()
  const home = musicHome()
  const play = `/music/play/${id}`
  const total = steps.length
  const begun = place.step > 0 || place.clean > 0 || place.done.length > 0
  const notes = song.keyboards.reduce((n, k) => n + k.notes.filter(isPlayed).length, 0)

  return (
    <div className="ms ms-add ms-song">
      <Link to={home.to} state={home.state} className="mt"><ArrowLeft size={18} aria-hidden /><span>{home.label}</span></Link>
      <h1>{song.title}</h1>
      <div className="view-toggle" role="group" aria-label="How to play it">
        <button type="button" className={full ? '' : 'on'} aria-pressed={!full} onClick={() => setFull(false)}>Step by step</button>
        <button type="button" className={full ? 'on' : ''} aria-pressed={full} onClick={() => setFull(true)}>Full song</button>
      </div>
      <p className="lede">{full ? `All ${notes} notes, at your own pace.` : 'Repeat each part, then try from memory.'}</p>
      <Link className="btn big wide" to={full ? `${play}?full` : play}><Play size={20} aria-hidden /><span>{full ? 'Play the full song' : begun ? `Carry on with step ${place.step + 1}` : 'Start step 1'}</span></Link>

      {!full && (
        <section className="mp-steps" aria-labelledby="steps">
          <div className="mp-steps-top">
            <h2 id="steps">Steps</h2>
            <span className="mp-tally">{place.done.length} of {total} done</span>
          </div>
          <div className="mp-prog" role="progressbar" aria-label="Steps done" aria-valuemin={0} aria-valuemax={total} aria-valuenow={place.done.length}>
            <i style={{ width: `${(place.done.length / total) * 100}%` }} />
          </div>
          <ol>
            {steps.map((s, i) => {
              const ok = place.done.includes(i)
              return (
                <li key={i}>
                  <button type="button" aria-current={i === place.step ? 'step' : undefined} onClick={() => {
                    if (i !== place.step) savePlace(id, { ...place, step: i, clean: 0 })
                    navigate(play)
                  }}>
                    <span className={`mp-mark ${ok ? 'ok' : ''}`}>{ok ? <Check size={16} strokeWidth={3} aria-label="Done" /> : i + 1}</span>
                    <span className="mp-step-text"><span>{s.title}</span><span>{WHAT[s.kind]}</span></span>
                  </button>
                </li>
              )
            })}
          </ol>
        </section>
      )}

      <label className="switch-row mp-auto">
        <span className="switch-label">Listen automatically</span>
        <input type="checkbox" role="switch" checked={auto} onChange={(e) => {
          setAuto(e.target.checked)
          try {
            localStorage.setItem(AUTO, e.target.checked ? 'on' : 'off')
          } catch {
            // Not remembered
          }
        }} aria-describedby="auto-hint" />
        <span id="auto-hint" className="switch-hint">The mic starts with the song.</span>
      </label>
      <div className="mp-piano">
        <span className="mp-piano-icon"><Piano size={24} aria-hidden /></span>
        <p><span>Piano</span><strong>{piano.name}</strong></p>
        <Link to={`/music/pianos?back=${id}`} className="btn ghost">Change or sync</Link>
      </div>
      <p className="ms-credit">Leap checks the note name only, not the octave or the timing. Sound stays on your phone.</p>
    </div>
  )
}

export default function SongPage() {
  const { id } = useParams()
  const { song, ready } = useSong(id)
  return song ? <Start key={id} id={id!} song={song} /> : <Missing ready={ready} />
}
