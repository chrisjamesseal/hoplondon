import { useRef, useState } from 'react'
import { ArrowLeft, AudioLines, Check, Ellipsis, Pencil, Trash2 } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { PRESETS, type Piano } from './piano'
import { useMusic, usePiano } from './store'

const tuned = (cents: number) => (Math.abs(cents) < 5 ? 'in tune' : `${Math.abs(cents)} cents ${cents < 0 ? 'low' : 'high'}`)

function Pick({ piano, on, onPick, children }: { piano: Piano; on: boolean; onPick: () => void; children?: React.ReactNode }) {
  return (
    <div className="ms-row">
      <button className={`ms-pick ${on ? 'on' : ''}`} aria-pressed={on} onClick={onPick}>
        <span className="ms-dot" aria-hidden>{on && <Check size={16} strokeWidth={3} />}</span>
        <span className="ms-row-text">
          <span className="ms-row-title">{piano.name}</span>
          <span className="ms-row-meta">{piano.synced ? `Synced ${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(new Date(piano.synced))}, ${tuned(piano.tuning)}` : piano.hint}</span>
        </span>
      </button>
      {children}
    </div>
  )
}

/** Choose which piano Leap listens for: a ready made one, or one the player synced */
export default function Pianos() {
  const { pianos, pickPiano, renamePiano, removePiano, savePiano } = useMusic()
  const current = usePiano()
  const [params] = useSearchParams()
  const back = params.get('back')
  const keep = back ? `?back=${encodeURIComponent(back)}` : ''
  const [open, setOpen] = useState<{ id: string; mode: 'more' | 'rename' } | null>(null)
  const [gone, setGone] = useState<{ piano: Piano; was: string } | null>(null)
  const timer = useRef(0)

  const remove = (p: Piano) => {
    setGone({ piano: p, was: current.id })
    removePiano(p.id)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setGone(null), 8000)
  }

  return (
    <div className="ms ms-add">
      <Link to={back ? `/music/play/${back}` : '/music'} className="mt"><ArrowLeft size={18} aria-hidden /><span>{back ? 'Back to the song' : 'Music'}</span></Link>
      <h1>Your <em>piano</em></h1>
      <p className="lede">Pick the closest one, or sync yours so Leap learns how each key sounds.</p>
      <Link className="btn wide" to={`/music/sync${keep}`}><AudioLines size={20} aria-hidden /><span>{pianos.length ? 'Sync another piano' : 'Sync my piano'}</span></Link>

      {pianos.length > 0 && (
        <>
          <h2>Synced</h2>
          <ul className="ms-list">
            {pianos.map((p) => (
              <li key={p.id}>
                {open?.id === p.id && open.mode === 'rename' ? (
                  <form
                    className="ms-rename"
                    onSubmit={(e) => {
                      e.preventDefault()
                      renamePiano(p.id, String(new FormData(e.currentTarget).get('name')).trim() || p.name)
                      setOpen(null)
                    }}
                  >
                    <label htmlFor="piano-name">Piano name</label>
                    <input id="piano-name" name="name" defaultValue={p.name} autoComplete="off" maxLength={40} autoFocus />
                    <div className="ms-actions">
                      <button className="btn">Save name</button>
                      <button type="button" className="btn ghost" onClick={() => setOpen(null)}>Cancel</button>
                    </div>
                  </form>
                ) : (
                  <>
                    <Pick piano={p} on={p.id === current.id} onPick={() => pickPiano(p.id)}>
                      <button className="ms-more" aria-label={`More for ${p.name}`} aria-expanded={open?.id === p.id} onClick={() => setOpen(open?.id === p.id ? null : { id: p.id, mode: 'more' })}><Ellipsis size={20} aria-hidden /></button>
                    </Pick>
                    {open?.id === p.id && (
                      <div className="ms-tools">
                        <button className="mt" onClick={() => setOpen({ id: p.id, mode: 'rename' })}><Pencil size={16} aria-hidden /><span>Rename</span></button>
                        <Link className="mt" to={`/music/sync?piano=${p.id}${back ? `&back=${encodeURIComponent(back)}` : ''}`}><AudioLines size={16} aria-hidden /><span>Sync again</span></Link>
                        <button className="mt" onClick={() => remove(p)}><Trash2 size={16} aria-hidden /><span>Delete</span></button>
                      </div>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>Ready made</h2>
      <ul className="ms-list">
        {PRESETS.map((p) => <li key={p.id}><Pick piano={p} on={p.id === current.id} onPick={() => pickPiano(p.id)} /></li>)}
      </ul>

      <div className="ms-toast" role="status">
        {gone && (
          <div>
            <span>Piano deleted</span>
            <button className="btn" onClick={() => { savePiano(gone.piano); pickPiano(gone.was); setGone(null) }}>Undo</button>
          </div>
        )}
      </div>
    </div>
  )
}
