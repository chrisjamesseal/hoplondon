import { useEffect, useState } from 'react'
import { Film as FilmIcon, Search, X } from 'lucide-react'
import { searchFilms, type FilmChoice } from './films'
import { ALL_FILMS, type Film } from './library'

/** The poster, or a film icon when there is none */
function Thumb({ src }: { src?: string }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) return <span className="fp-thumb"><FilmIcon size={18} aria-hidden /></span>
  return <img className="fp-thumb" src={src} alt="" width={40} height={60} referrerPolicy="no-referrer" onError={() => setFailed(true)} />
}

/** Search for any film as you type. The ones Leap knows show at once, and the rest come from Wikipedia */
export function FilmPicker({ value, mine, onPick, text, onText }: { value: FilmChoice | null; mine: Film[]; onPick: (f: FilmChoice | null) => void; text: string; onText: (t: string) => void }) {
  const [found, setFound] = useState<FilmChoice[]>([])
  const [state, setState] = useState<'' | 'busy' | 'failed'>('')
  const [at, setAt] = useState(-1)
  const words = text.trim()

  useEffect(() => {
    setFound([])
    setAt(-1)
    if (words.length < 2) return setState('')
    setState('busy')
    const stop = new AbortController()
    const wait = setTimeout(() => {
      searchFilms(words, stop.signal)
        .then((f) => (setFound(f), setState('')))
        .catch(() => stop.signal.aborted || setState('failed'))
    }, 450)
    return () => {
      clearTimeout(wait)
      stop.abort()
    }
  }, [words])

  if (value) {
    return (
      <div className="ms-field">
        <span className="ms-label" id="film-label">Film (optional)</span>
        <div className="fp-picked" role="group" aria-labelledby="film-label">
          <Thumb src={value.poster} />
          <span className="fp-name">{value.film}</span>
          <button type="button" className="ms-more" aria-label={`Remove ${value.film}`} onClick={() => { onPick(null); onText('') }}><X size={20} aria-hidden /></button>
        </div>
      </div>
    )
  }

  const known = words ? [...ALL_FILMS, ...mine].filter((f) => f.film.toLowerCase().includes(words.toLowerCase())) : []
  const list: FilmChoice[] = [...known, ...found.filter((f) => !known.some((k) => k.film.toLowerCase() === f.film.toLowerCase() && k.date.slice(0, 4) === f.date.slice(0, 4)))].slice(0, 7)
  // Always possible, so a film that can't be found or a phone that is offline never gets in the way
  const options = words ? [...list, { film: words, date: '' }] : []
  const pick = (f: FilmChoice) => {
    onPick(f)
    onText('')
  }
  return (
    <div className="ms-field">
      <label htmlFor="song-film">Film (optional)</label>
      <div className="fp">
        <Search size={20} aria-hidden />
        <input
          id="song-film" name="film" type="text" role="combobox" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={80} placeholder="Search for a film…"
          aria-expanded={options.length > 0} aria-controls="film-list" aria-autocomplete="list" aria-activedescendant={at >= 0 ? `film-${at}` : undefined}
          value={text} onChange={(e) => onText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              if (options.length) setAt((i) => (e.key === 'ArrowDown' ? (i + 1) % options.length : (i <= 0 ? options.length : i) - 1))
            } else if (e.key === 'Enter' && at >= 0) {
              e.preventDefault()
              pick(options[at])
            } else if (e.key === 'Escape') onText('')
          }}
        />
      </div>
      <ul id="film-list" role="listbox" aria-label="Films" className="fp-list" hidden={!options.length}>
        {options.map((f, i) => (
          <li key={`${f.film}${f.date}${i}`} id={`film-${i}`} role="option" aria-selected={i === at} onClick={() => pick(f)}>
            {i < list.length ? (
              <>
                <Thumb src={f.poster} />
                <span className="fp-name">{f.film}{f.date && <span>{f.date.slice(0, 4)}</span>}</span>
              </>
            ) : <span className="fp-name">Use “{f.film}”</span>}
          </li>
        ))}
      </ul>
      <p className="fp-state" role="status">{state === 'busy' ? 'Searching…' : state === 'failed' ? 'Couldn’t search just now. You can still use the name.' : ''}</p>
    </div>
  )
}
