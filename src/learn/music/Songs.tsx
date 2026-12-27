import { useMemo, useRef, useState } from 'react'
import { Download, Guitar, Music2, Pencil, Piano, Play, Plus, Trash2, Upload, Wind, Drum } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LIBRARY, filmsOn, seasonOn } from './library'
import { parseSong, songStats } from './song'
import { useMusic, type SavedSong } from './store'

const SOON = [
  { name: 'Guitar', Icon: Guitar },
  { name: 'Violin', Icon: Music2 },
  { name: 'Flute', Icon: Wind },
  { name: 'Drums', Icon: Drum },
]

const mins = (text: string) => {
  const { song } = parseSong(text)
  const beats = song.keyboards.reduce((n, k) => n + k.notes.reduce((m, x) => m + x.len, 0), 0)
  const secs = Math.round((beats * 60) / song.tempo)
  return `${songStats(song).notes} notes · ${secs < 60 ? `${secs} sec` : `${Math.floor(secs / 60)} min ${secs % 60} sec`}`
}

function SongRow({ id, title, by, text }: { id: string; title: string; by?: string; text: string }) {
  return (
    <Link to={`/music/play/${id}`} className="ms-row">
      <span className="ms-row-text">
        <span className="ms-row-title">{title}</span>
        <span className="ms-row-meta">{by ? `${by} · ` : ''}{mins(text)}</span>
      </span>
      <span className="ms-play" aria-hidden>
        <Play size={18} strokeWidth={2.25} />
      </span>
    </Link>
  )
}

function MySong({ song, onDelete }: { song: SavedSong; onDelete: () => void }) {
  const rename = useMusic((s) => s.rename)
  const [editing, setEditing] = useState(false)
  const title = parseSong(song.text).song.title
  if (editing) {
    return (
      <form
        className="ms-rename"
        onSubmit={(e) => {
          e.preventDefault()
          rename(song.id, String(new FormData(e.currentTarget).get('title')))
          setEditing(false)
        }}
      >
        <label htmlFor={`t-${song.id}`}>Song name</label>
        <input id={`t-${song.id}`} name="title" defaultValue={title} autoComplete="off" maxLength={80} autoFocus />
        <div className="ms-actions">
          <button className="mb lilac">Save name</button>
          <button type="button" className="mb" onClick={() => setEditing(false)}>Cancel</button>
        </div>
      </form>
    )
  }
  return (
    <div className="ms-mine">
      <SongRow id={song.id} title={title} text={song.text} />
      <div className="ms-tools">
        <button className="mt" onClick={() => setEditing(true)} aria-label={`Rename ${title}`}><Pencil size={16} aria-hidden /><span>Rename</span></button>
        <Link className="mt" to={`/music/edit/${song.id}`} aria-label={`Edit the notes in ${title}`}><Music2 size={16} aria-hidden /><span>Edit notes</span></Link>
        <button className="mt" onClick={onDelete} aria-label={`Delete ${title}`}><Trash2 size={16} aria-hidden /><span>Delete</span></button>
      </div>
    </div>
  )
}

export default function Songs() {
  const { songs, ready, remove, insert, restore } = useMusic()
  const [gone, setGone] = useState<{ song: SavedSong; at: number } | null>(null)
  const [note, setNote] = useState('')
  const timer = useRef(0)
  const file = useRef<HTMLInputElement>(null)
  const today = useMemo(() => new Date(), [])
  const season = seasonOn(today)
  const films = filmsOn(today)

  const del = (song: SavedSong, at: number) => {
    remove(song.id)
    setGone({ song, at })
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setGone(null), 8000)
  }
  const backUp = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ leapSongs: songs })], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: 'leap-songs.json' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const bringBack = async (f?: File) => {
    if (!f) return
    try {
      const n = restore(JSON.parse(await f.text()).leapSongs)
      setNote(n ? `${n} ${n === 1 ? 'song' : 'songs'} restored.` : 'Every song in that backup is already here.')
    } catch {
      setNote('That file isn’t a Leap songs backup. Choose the leap-songs.json file you saved.')
    }
  }

  return (
    <div className="ms">
      <header className="ms-hero">
        <p className="eyebrow">Piano</p>
        <h1>Play it, <em>note by note.</em></h1>
        <p className="lede">Pick a song and prop your phone on the piano. Leap shows the next key and moves on when it hears you play it.</p>
        <Link to="/music/add" className="mb lilac big"><Plus size={20} strokeWidth={2.5} aria-hidden /><span>Add song</span></Link>
      </header>

      <section className="ms-wrap" aria-labelledby="mine">
        <h2 id="mine">Your songs</h2>
        {!ready ? <p className="ms-quiet">Loading your songs…</p> : songs.length ? (
          <ul className="ms-list">
            {songs.map((s, i) => <li key={s.id}><MySong song={s} onDelete={() => del(s, i)} /></li>)}
          </ul>
        ) : <p className="ms-quiet">No songs yet. Add one from sheet music, or start with a song below.</p>}
      </section>

      <section className="ms-block green" aria-labelledby="season">
        <div className="ms-wrap">
          <p className="eyebrow">{season.label}</p>
          <h2 id="season">{season.lead} <em>{season.accent}</em></h2>
          <ul className="ms-list">
            {season.songs.map((id) => LIBRARY.find((l) => l.id === id)!).map((l) => <li key={l.id}><SongRow {...l} id={l.id} /></li>)}
          </ul>
        </div>
      </section>

      {films.length > 0 && (
        <section className="ms-block ink" aria-labelledby="films">
          <div className="ms-wrap">
            <p className="eyebrow">On the big screen</p>
            <h2 id="films">New films, <em>big tunes.</em></h2>
            <ul className="ms-films">
              {films.map((f) => {
                const have = songs.find((s) => s.film === f.id)
                const when = new Date(`${f.date}T12:00`)
                return (
                  <li key={f.id}>
                    <span className="ms-row-title">{f.theme}</span>
                    <span className="ms-row-meta">{f.film}</span>
                    <span className="ms-badge">{f.out ? 'In cinemas now' : `In cinemas ${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: when.getFullYear() === today.getFullYear() ? undefined : 'numeric' }).format(when)}`}</span>
                    {have ? <Link className="mb lilac" to={`/music/play/${have.id}`}><Play size={18} aria-hidden /><span>Play it</span></Link>
                      : <Link className="mb lilac" to={`/music/add?film=${f.id}`} aria-label={`Add ${f.theme}`}><Plus size={18} strokeWidth={2.5} aria-hidden /><span>Add this tune</span></Link>}
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
      )}

      <section className="ms-block cream" aria-labelledby="library">
        <div className="ms-wrap">
          <h2 id="library">Good <em>any time.</em></h2>
          <ul className="ms-list">
            {LIBRARY.filter((l) => !season.songs.includes(l.id)).map((l) => <li key={l.id}><SongRow {...l} /></li>)}
          </ul>

          <h2 className="ms-gap" id="instruments">Instruments</h2>
          <ul className="ms-inst">
            <li className="on"><Piano size={24} aria-hidden /><span className="ms-inst-text"><span>Piano</span><span className="ms-badge">Ready to play</span></span></li>
            {SOON.map(({ name, Icon }) => <li key={name}><Icon size={24} aria-hidden /><span className="ms-inst-text"><span>{name}</span><span className="ms-badge">Coming soon</span></span></li>)}
          </ul>

          <h2 className="ms-gap">Keep your songs safe</h2>
          <p className="ms-quiet">Your songs are saved on this phone only, and Safari can clear them. Save a backup now and then.</p>
          <div className="ms-actions">
            <button className="mb" onClick={backUp}><Download size={18} aria-hidden /><span>Back up songs</span></button>
            <button className="mb" onClick={() => file.current?.click()}><Upload size={18} aria-hidden /><span>Restore songs</span></button>
            <input ref={file} type="file" accept=".json,application/json" hidden aria-label="Choose a songs backup" onChange={(e) => { void bringBack(e.target.files?.[0]); e.target.value = '' }} />
          </div>
          <p className="ms-quiet" aria-live="polite">{note}</p>
        </div>
      </section>

      <div className="ms-toast" role="status">
        {gone && (
          <div>
            <span>Song deleted</span>
            <button className="mb lilac" onClick={() => { insert(gone.song, gone.at); setGone(null) }}>Undo</button>
          </div>
        )}
      </div>
    </div>
  )
}
