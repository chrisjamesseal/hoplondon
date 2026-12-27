import { useEffect, useMemo, useRef, useState } from 'react'
import { AudioLines, ChevronRight, Drum, Ellipsis, Guitar, ListChecks, Music2, Pencil, Piano, Play, Plus, Square, Trash2, Volume2 } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { Backup } from '../Backup'
import { FILMS, LIBRARY, filmsOn, seasonOn, type Film, type LibrarySong } from './library'
import { copyPlace } from './course'
import { useOrigin } from './origin'
import { parseSong } from './song'
import { useMusic, usePiano, type SavedSong } from './store'
import { useAppleTracks, usePreview } from './usePreview'

const SOON = [
  { name: 'Guitar', Icon: Guitar },
  { name: 'Drums', Icon: Drum },
]

const mins = (text: string) => {
  const { song } = parseSong(text)
  const beats = song.keyboards.reduce((n, k) => n + k.notes.reduce((m, x) => m + x.len, 0), 0)
  const secs = Math.round((beats * 60) / song.tempo)
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`
}

type Preview = ReturnType<typeof usePreview>

/** Listen on the left, tap the name to play it yourself, more actions on the right */
function SongRow({ id, title, by, text, preview, action, arrow = true }: { id: string; title: string; by?: string; text: string; preview: Preview; action: React.ReactNode; arrow?: boolean }) {
  const on = preview.playing === id
  return (
    <div className="ms-row">
      <button className={`ms-listen ${on ? 'on' : ''}`} onClick={() => preview.song(id, text)} aria-label={on ? `Stop ${title}` : `Listen to ${title}`}>
        {on ? <Square size={18} strokeWidth={2.25} aria-hidden /> : <Volume2 size={20} strokeWidth={2.25} aria-hidden />}
      </button>
      <Link to={`/music/song/${id}`} className="ms-open">
        <span className="ms-row-text">
          <span className="ms-row-title">{title}</span>
          <span className="ms-row-meta">{by ? `${by} · ` : ''}{mins(text)}</span>
        </span>
        {arrow && <ChevronRight size={20} aria-hidden />}
      </Link>
      {action}
    </div>
  )
}

function MySong({ song, preview, onRemove }: { song: SavedSong; preview: Preview; onRemove: () => void }) {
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
          <button className="mt" onClick={onRemove}><Trash2 size={16} aria-hidden /><span>Remove</span></button>
        </div>
      )}
    </>
  )
}

/** Same size as Add, so the rows line up. The bin says what a tap does, and Undo brings the song back */
const InLibrary = ({ title, onClick }: { title: string; onClick: () => void }) => (
  <button className="ms-take have" onClick={onClick} aria-label={`Remove ${title} from your library`}><span>In library</span><Trash2 size={16} strokeWidth={2.25} aria-hidden /></button>
)

const Spotify = () => <svg viewBox="0 0 24 24" width={22} height={22} fill="currentColor" aria-hidden><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" /></svg>

function Poster({ film }: { film: Film }) {
  const [failed, setFailed] = useState(false)
  if (!film.poster || failed) return <span className="ms-poster" aria-hidden><span>{film.film}</span></span>
  return <img className="ms-poster" src={film.poster} alt={`${film.film} poster`} width={96} height={144} loading="lazy" onError={() => setFailed(true)} />
}

function FilmCard({ film, song, clip, preview, onHave }: { film: Film & { out: boolean }; song?: SavedSong; clip?: string; preview: Preview; onHave: () => void }) {
  const title = song ? parseSong(song.text).song.title : (film.theme ?? film.film)
  const id = `film:${film.id}`
  const on = preview.playing === id
  const whole = film.date.length === 10
  // Dates the player used to type in for their own films say nothing useful
  const typed = whole && film.id.startsWith('film-')
  const when = new Date(`${film.date}T12:00`)
  const date = !whole ? film.date : new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(when)
  const recent = whole && film.out && Date.now() - when.getTime() < 42 * 864e5
  return (
    <li className="ms-film">
      <div className="ms-film-text">
        <span className="ms-row-title">{title}</span>
        <span className="ms-row-meta">{film.film}</span>
        {film.date && !typed && <span className="ms-badge">{recent ? 'In cinemas now' : film.out ? `Came out ${date}` : `In cinemas ${date}`}</span>}
        <div className="ms-film-actions">
          {(song || clip) && (
            <button className={`ms-listen ${on ? 'on' : ''}`} onClick={() => (song ? preview.song(id, song.text) : preview.clip(id, clip!))} aria-label={on ? `Stop ${title}` : `Listen to ${title}`}>
              {on ? <Square size={18} strokeWidth={2.25} aria-hidden /> : <Volume2 size={20} strokeWidth={2.25} aria-hidden />}
            </button>
          )}
          {film.spotify && <a className="ms-spot" href={`https://open.spotify.com/track/${film.spotify}`} target="_blank" rel="noreferrer" aria-label={`Open ${title} in Spotify`}><Spotify /></a>}
          {song ? <Link className="ms-play" to={`/music/song/${song.id}`} aria-label={`Play ${title}`}><Play size={20} strokeWidth={2.25} aria-hidden /></Link>
            : <Link className="btn small-btn" to={`/music/add?film=${film.id}`} aria-label={`Add ${title}`}><Plus size={16} strokeWidth={2.5} aria-hidden /><span>Add</span></Link>}
          {song && <InLibrary title={title} onClick={onHave} />}
        </div>
      </div>
      <Poster film={film} />
    </li>
  )
}

export default function Songs() {
  const { songs, films: myFilms, hidden, ready, add, remove, insert, setHidden, fillPosters } = useMusic()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'discover' ? 'discover' : 'songs'
  const [undo, setUndo] = useState<{ label: string; run: () => void } | null>(null)
  const [choosing, setChoosing] = useState(false)
  const timer = useRef(0)
  const today = useMemo(() => new Date(), [])
  const preview = usePreview()
  useOrigin(tab)
  useEffect(() => {
    if (ready) void fillPosters()
  }, [ready, fillPosters])
  const piano = usePiano()
  const season = seasonOn(today)
  const suggested = LIBRARY.filter((l) => !hidden.includes(l.id))
  const seasonal = season.songs.flatMap((id) => suggested.filter((l) => l.id === id))
  const films = filmsOn(today, myFilms, songs.flatMap((s) => s.film ?? []), hidden)
  const clips = useAppleTracks(tab === 'discover' ? films.flatMap((f) => f.apple ?? []) : [])
  const offerUndo = (label: string, run: () => void) => {
    setUndo({ label, run })
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setUndo(null), 8000)
  }
  const takeOut = (song: SavedSong) => {
    const at = songs.indexOf(song)
    if (song.from) copyPlace(song.id, song.from)
    remove(song.id)
    offerUndo('Song removed', () => insert(song, at))
  }

  const libraryRow = (l: LibrarySong) => {
    const mine = songs.find((s) => s.from === l.id)
    const addIt = () => {
      const id = add(l.text, undefined, l.id)
      copyPlace(l.id, id)
      offerUndo('Added to Your songs', () => remove(id))
    }
    return (
      <li key={l.id}>
        <SongRow {...l} id={mine?.id ?? l.id} title={mine ? parseSong(mine.text).song.title : l.title} text={mine?.text ?? l.text} preview={preview} arrow={false} action={
          mine ? <InLibrary title={l.title} onClick={() => takeOut(mine)} />
            : ready && <button className="ms-take" onClick={addIt} aria-label={`Add ${l.title} to your library`}><Plus size={16} strokeWidth={2.5} aria-hidden /><span>Add</span></button>
        } />
      </li>
    )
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
              <p>Play 9 keys. Takes a minute.</p>
              <div className="ms-actions">
                <Link className="btn" to="/music/sync" state={{ music: true }}><AudioLines size={18} aria-hidden /><span>Sync piano</span></Link>
                <button className="btn ghost" onClick={() => setHidden('sync', true)}>Not now</button>
              </div>
            </section>
          )}
          {!ready ? <p className="ms-quiet">Loading your songs…</p> : songs.length ? (
            <ul className="ms-list">
              {songs.map((s) => (
                <li key={s.id}>
                  <MySong song={s} preview={preview} onRemove={() => takeOut(s)} />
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
          <Backup />
        </>
      ) : (
        <>
          {seasonal.length > 0 && (
            <section className="ms-card green" aria-labelledby="season">
              <h2 id="season">{season.label}</h2>
              <ul className="ms-list">
                {seasonal.map(libraryRow)}
              </ul>
            </section>
          )}
          {films.length > 0 && (
            <section aria-labelledby="films">
              <h2 id="films">New <em>Films</em></h2>
              <p className="ms-quiet">Hear the theme, then add sheet music.</p>
              <ul className="ms-films">
                {films.map((f) => <FilmCard key={f.id} film={f} song={songs.find((s) => s.film === f.id)} clip={f.apple ? clips.get(f.apple)?.url : undefined} preview={preview} onHave={() => takeOut(songs.find((s) => s.film === f.id)!)} />)}
              </ul>
              <p className="ms-credit">Posters: TMDB, Wikipedia. Clips: Apple Music</p>
            </section>
          )}
          <section aria-labelledby="library">
            <h2 id="library">All <em>Songs</em></h2>
            <ul className="ms-list">
              {suggested.filter((l) => !seasonal.includes(l)).map(libraryRow)}
            </ul>
          </section>
          <section>
            <button className="mt" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}><ListChecks size={18} aria-hidden /><span>{choosing ? 'Done' : 'Choose what shows here'}</span></button>
            {choosing && (
              <div className="ms-choose">
                {[...LIBRARY.map((l) => ({ id: l.id, name: l.title })), ...[...FILMS, ...myFilms].map((f) => ({ id: f.id, name: f.film }))].map((x) => (
                  <label key={x.id} className="switch-row">
                    <span className="switch-label">{x.name}</span>
                    <input type="checkbox" role="switch" checked={!hidden.includes(x.id)} onChange={(e) => setHidden(x.id, !e.target.checked)} />
                  </label>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <div className="ms-toast" role="status">
        {undo && (
          <div>
            <span>{undo.label}</span>
            <button className="btn" onClick={() => { setUndo(null); undo.run() }}>Undo</button>
          </div>
        )}
      </div>
    </div>
  )
}
