import { useMemo, useRef, useState } from 'react'
import { AudioLines, ChevronRight, Download, Drum, Ellipsis, EyeOff, Guitar, Music2, Pencil, Piano, Play, Plus, Square, Trash2, Upload, Volume2, Wind } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { FILMS, LIBRARY, filmsOn, seasonOn, type Film } from './library'
import { parseSong } from './song'
import { useMusic, usePiano, type SavedSong } from './store'
import { usePreview } from './usePreview'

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
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`
}

type Preview = ReturnType<typeof usePreview>

/** Listen on the left, tap the name to play it yourself, one more action on the right */
function SongRow({ id, title, by, text, preview, action }: { id: string; title: string; by?: string; text: string; preview: Preview; action: React.ReactNode }) {
  const on = preview.playing === id
  return (
    <div className="ms-row">
      <button className={`ms-listen ${on ? 'on' : ''}`} onClick={() => preview.song(id, text)} aria-label={on ? `Stop ${title}` : `Listen to ${title}`}>
        {on ? <Square size={18} strokeWidth={2.25} aria-hidden /> : <Volume2 size={20} strokeWidth={2.25} aria-hidden />}
      </button>
      <Link to={`/music/play/${id}`} className="ms-open">
        <span className="ms-row-text">
          <span className="ms-row-title">{title}</span>
          <span className="ms-row-meta">{by ? `${by} · ` : ''}{mins(text)}</span>
        </span>
        <ChevronRight size={20} aria-hidden />
      </Link>
      {action}
    </div>
  )
}

function MySong({ song, preview, onDelete }: { song: SavedSong; preview: Preview; onDelete: () => void }) {
  const { rename, films } = useMusic()
  const [mode, setMode] = useState<'' | 'more' | 'rename'>('')
  const title = parseSong(song.text).song.title
  const film = [...FILMS, ...films].find((f) => f.id === song.film)
  if (mode === 'rename') {
    return (
      <form
        className="ms-rename"
        onSubmit={(e) => {
          e.preventDefault()
          rename(song.id, String(new FormData(e.currentTarget).get('title')))
          setMode('')
        }}
      >
        <label htmlFor={`t-${song.id}`}>Song name</label>
        <input id={`t-${song.id}`} name="title" defaultValue={title} autoComplete="off" maxLength={80} autoFocus />
        <div className="ms-actions">
          <button className="btn">Save name</button>
          <button type="button" className="btn ghost" onClick={() => setMode('')}>Cancel</button>
        </div>
      </form>
    )
  }
  return (
    <>
      <SongRow id={song.id} title={title} by={film?.film} text={song.text} preview={preview} action={
        <button className="ms-more" aria-label={`More for ${title}`} aria-expanded={mode === 'more'} onClick={() => setMode(mode ? '' : 'more')}><Ellipsis size={20} aria-hidden /></button>
      } />
      {mode === 'more' && (
        <div className="ms-tools">
          <button className="mt" onClick={() => setMode('rename')}><Pencil size={16} aria-hidden /><span>Rename</span></button>
          <Link className="mt" to={`/music/edit/${song.id}`}><Music2 size={16} aria-hidden /><span>Edit</span></Link>
          <button className="mt" onClick={onDelete}><Trash2 size={16} aria-hidden /><span>Delete</span></button>
        </div>
      )}
    </>
  )
}

function Poster({ film }: { film: Film }) {
  const [failed, setFailed] = useState(false)
  if (!film.poster || failed) return <span className="ms-poster" aria-hidden><span>{film.film}</span></span>
  return <img className="ms-poster" src={film.poster} alt={`${film.film} poster`} width={96} height={144} loading="lazy" onError={() => setFailed(true)} />
}

function FilmCard({ film, song, preview, onHide }: { film: Film & { out: boolean }; song?: SavedSong; preview: Preview; onHide: () => void }) {
  const when = new Date(`${film.date}T12:00`)
  const title = song ? parseSong(song.text).song.title : (film.theme ?? film.film)
  const id = `film:${film.id}`
  const on = preview.playing === id
  const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(when)
  const recent = film.out && Date.now() - when.getTime() < 42 * 864e5
  return (
    <li className="ms-film">
      <div className="ms-film-text">
        <span className="ms-row-title">{title}</span>
        <span className="ms-row-meta">{film.film}</span>
        <span className="ms-badge">{recent ? 'In cinemas now' : film.out ? `Came out ${date}` : `In cinemas ${date}`}</span>
        <div className="ms-film-actions">
          {(song || film.spotify) && (
            <button className={`ms-listen ${on ? 'on' : ''}`} onClick={() => (song ? preview.song(id, song.text) : preview.spotify(id))} aria-label={on ? `Stop ${title}` : `Listen to ${title}`}>
              {on ? <Square size={18} strokeWidth={2.25} aria-hidden /> : <Volume2 size={20} strokeWidth={2.25} aria-hidden />}
            </button>
          )}
          {song ? <Link className="btn small-btn" to={`/music/play/${song.id}`}><Play size={16} aria-hidden /><span>Play it</span></Link>
            : <Link className="btn small-btn" to={`/music/add?film=${film.id}`} aria-label={`Add ${title}`}><Plus size={16} strokeWidth={2.5} aria-hidden /><span>Add</span></Link>}
          <button className="ms-more" onClick={onHide} aria-label={`Hide ${film.film}`}><EyeOff size={18} aria-hidden /></button>
        </div>
      </div>
      <Poster film={film} />
      {on && !song && film.spotify && (
        <iframe className="ms-spotify" src={`https://open.spotify.com/embed/track/${film.spotify}?theme=0`} title={`${title} on Spotify`} height={80} allow="autoplay; encrypted-media" />
      )}
    </li>
  )
}

export default function Songs() {
  const { songs, films: myFilms, hidden, ready, remove, insert, restore, setHidden } = useMusic()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'discover' ? 'discover' : 'songs'
  const [undo, setUndo] = useState<{ label: string; run: () => void } | null>(null)
  const [note, setNote] = useState('')
  const [showHidden, setShowHidden] = useState(false)
  const timer = useRef(0)
  const file = useRef<HTMLInputElement>(null)
  const today = useMemo(() => new Date(), [])
  const preview = usePreview()
  const piano = usePiano()
  const season = seasonOn(today)
  const suggested = LIBRARY.filter((l) => !hidden.includes(l.id))
  const seasonal = season.songs.flatMap((id) => suggested.filter((l) => l.id === id))
  const films = filmsOn(today, myFilms, songs.flatMap((s) => s.film ?? []), hidden)
  const away = hidden.flatMap((id) => {
    const name = LIBRARY.find((l) => l.id === id)?.title ?? [...FILMS, ...myFilms].find((f) => f.id === id)?.film
    return name ? [{ id, name }] : []
  })

  const offerUndo = (label: string, run: () => void) => {
    setUndo({ label, run })
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setUndo(null), 8000)
  }
  const hide = (id: string) => {
    setHidden(id, true)
    offerUndo('Hidden', () => setHidden(id, false))
  }
  const hideButton = (id: string, name: string) => <button className="ms-more" onClick={() => hide(id)} aria-label={`Hide ${name}`}><EyeOff size={18} aria-hidden /></button>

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
      <div className="row-between">
        <h1>Music</h1>
        <Link to="/music/add" className="btn small-btn"><Plus size={18} strokeWidth={2.5} aria-hidden /><span>Add song</span></Link>
      </div>
      <div className="view-toggle" role="group" aria-label="Show">
        <button className={tab === 'songs' ? 'on' : ''} aria-pressed={tab === 'songs'} onClick={() => setParams({}, { replace: true })}>Your songs</button>
        <button className={tab === 'discover' ? 'on' : ''} aria-pressed={tab === 'discover'} onClick={() => setParams({ tab: 'discover' }, { replace: true })}>Discover</button>
      </div>

      {tab === 'songs' ? (
        <>
          {ready && !piano.synced && !hidden.includes('sync') && (
            <section className="ms-sync" aria-labelledby="sync">
              <h2 id="sync">Sync your <em>piano</em></h2>
              <p>Play a few keys so Leap learns how yours sounds. It takes about a minute.</p>
              <div className="ms-actions">
                <Link className="btn" to="/music/sync"><AudioLines size={18} aria-hidden /><span>Sync piano</span></Link>
                <button className="btn ghost" onClick={() => setHidden('sync', true)}>Not now</button>
              </div>
            </section>
          )}
          {!ready ? <p className="ms-quiet">Loading your songs…</p> : songs.length ? (
            <ul className="ms-list">
              {songs.map((s, i) => (
                <li key={s.id}>
                  <MySong song={s} preview={preview} onDelete={() => { remove(s.id); offerUndo('Song deleted', () => insert(s, i)) }} />
                </li>
              ))}
            </ul>
          ) : <p className="ms-quiet">No songs yet. Add one from sheet music, or pick one in Discover.</p>}

          <h2>Instruments</h2>
          <ul className="ms-inst">
            <li className="on">
              <Link to="/music/pianos">
                <Piano size={22} aria-hidden />
                <span className="ms-inst-text"><span>{piano.name}</span><span className="ms-badge">{piano.synced ? 'Synced' : 'Change or sync'}</span></span>
                <ChevronRight size={20} aria-hidden />
              </Link>
            </li>
            {SOON.map(({ name, Icon }) => <li key={name}><Icon size={22} aria-hidden /><span className="ms-inst-text"><span>{name}</span><span className="ms-badge">Coming soon</span></span></li>)}
          </ul>

          <h2>Backup</h2>
          <p className="ms-quiet">Songs are saved on this phone only.</p>
          <div className="ms-tools">
            <button className="mt" onClick={backUp}><Download size={16} aria-hidden /><span>Back up songs</span></button>
            <button className="mt" onClick={() => file.current?.click()}><Upload size={16} aria-hidden /><span>Restore songs</span></button>
            <input ref={file} type="file" accept=".json,application/json" hidden aria-label="Choose a songs backup" onChange={(e) => { void bringBack(e.target.files?.[0]); e.target.value = '' }} />
          </div>
          <p className="ms-quiet" aria-live="polite">{note}</p>
        </>
      ) : (
        <>
          {seasonal.length > 0 && (
            <section className="ms-card green" aria-labelledby="season">
              <h2 id="season">{season.label}</h2>
              <ul className="ms-list">
                {seasonal.map((l) => <li key={l.id}><SongRow {...l} preview={preview} action={hideButton(l.id, l.title)} /></li>)}
              </ul>
            </section>
          )}
          {films.length > 0 && (
            <section aria-labelledby="films">
              <h2 id="films">New <em>Films</em></h2>
              <p className="ms-quiet">Listen to the theme, then add its sheet music to play it.</p>
              <ul className="ms-films">
                {films.map((f) => <FilmCard key={f.id} film={f} song={songs.find((s) => s.film === f.id)} preview={preview} onHide={() => hide(f.id)} />)}
              </ul>
              <p className="ms-credit">Posters from TMDB and Wikipedia</p>
            </section>
          )}
          <section aria-labelledby="library">
            <h2 id="library">All <em>Songs</em></h2>
            <ul className="ms-list">
              {suggested.filter((l) => !seasonal.includes(l)).map((l) => <li key={l.id}><SongRow {...l} preview={preview} action={hideButton(l.id, l.title)} /></li>)}
            </ul>
          </section>
          {away.length > 0 && (
            <section>
              <button className="mt" aria-expanded={showHidden} onClick={() => setShowHidden(!showHidden)}><EyeOff size={16} aria-hidden /><span>{showHidden ? 'Close hidden' : `Hidden (${away.length})`}</span></button>
              {showHidden && (
                <ul className="ms-list">
                  {away.map((h) => <li key={h.id} className="ms-away"><span className="ms-row-title">{h.name}</span><button className="btn ghost small-btn" onClick={() => setHidden(h.id, false)} aria-label={`Show ${h.name} again`}>Show</button></li>)}
                </ul>
              )}
            </section>
          )}
        </>
      )}

      <div className="ms-toast" role="status">
        {undo && (
          <div>
            <span>{undo.label}</span>
            <button className="btn" onClick={() => { undo.run(); setUndo(null) }}>Undo</button>
          </div>
        )}
      </div>
    </div>
  )
}
