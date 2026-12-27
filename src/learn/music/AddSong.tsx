import { useRef, useState } from 'react'
import { ArrowLeft, Check, Copy, FileMusic, Minus, Plus, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Keyboard } from './Keyboard'
import { fileToText } from './importFile'
import { FILMS } from './library'
import { CLAUDE_PROMPT, parseSong, pitchFrom, toText, type Problem, type Song } from './song'
import { useMusic } from './store'

const LENGTHS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4]

function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<'' | 'ok' | 'no'>('')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setState('ok')
    } catch {
      setState('no')
    }
    setTimeout(() => setState(''), 2500)
  }
  return (
    <button type="button" className="btn" onClick={copy}>
      {state === 'ok' ? <Check size={18} strokeWidth={2.5} aria-hidden /> : <Copy size={18} aria-hidden />}
      <span aria-live="polite">{state === 'ok' ? 'Copied' : state === 'no' ? 'Couldn’t copy' : label}</span>
    </button>
  )
}

const fixRequest = (problems: Problem[]) =>
  `Please fix these problems in the song you gave me, then reply with the whole song again in the same format, in one code block:\n${problems.map((p) => `- ${p.text}`).join('\n')}`

/** The required check before saving: every keyboard in order, with notes that can be changed */
function CheckSong({ text, film, onText, onSave, onBack, saveLabel }: { text: string; film?: string; onText: (t: string) => void; onSave: (film?: string) => void; onBack?: () => void; saveLabel: string }) {
  const { song, problems } = parseSong(text)
  const [pick, setPick] = useState<{ kb: number; i: number } | null>(null)
  const { films, addFilm } = useMusic()
  const [link, setLink] = useState(film ?? '')
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [filmError, setFilmError] = useState('')
  const save = () => {
    if (link !== 'new') return onSave(link || undefined)
    if (!name.trim() || !date) {
      setFilmError(name.trim() ? 'Add the date the film comes out.' : 'Add the name of the film.')
      document.getElementById(name.trim() ? 'film-date' : 'film-name')?.focus()
      return
    }
    onSave(addFilm(name.trim(), date))
  }
  const blocking = problems.filter((p) => !p.warn).length
  const change = (fn: (s: Song) => void) => {
    const next = structuredClone(song)
    fn(next)
    onText(toText(next))
  }
  const sel = pick && song.keyboards[pick.kb]?.notes[pick.i]
  const shift = (by: number) =>
    change((s) => {
      const k = s.keyboards[pick!.kb]
      const n = k.notes[pick!.i]
      const flats = n.tune!.name.includes('b')
      n.tune = pitchFrom(n.tune!.midi + by, flats)
      n.extra = n.extra.map((p) => pitchFrom(p.midi + by, flats))
    })
  const resize = (by: number) =>
    change((s) => {
      const n = s.keyboards[pick!.kb].notes[pick!.i]
      const i = by > 0 ? LENGTHS.findIndex((l) => l > n.len + 0.01) : LENGTHS.filter((l) => l < n.len - 0.01).length - 1
      if (i >= 0) n.len = LENGTHS[i]
    })
  const drop = () => {
    change((s) => {
      const k = s.keyboards[pick!.kb]
      const [n] = k.notes.splice(pick!.i, 1)
      const before = k.notes[pick!.i - 1]
      if (n.barEnd && before) before.barEnd = true
      if (!k.notes.length) s.keyboards.splice(pick!.kb, 1)
    })
    setPick(null)
  }

  return (
    <>
      <h1>Check <em>Song</em></h1>
      <p className="lede">Compare this with your sheet music. Tap a note to change it.</p>
      <div className="ms-field">
        <label htmlFor="song-title">Song name</label>
        <input id="song-title" name="title" autoComplete="off" maxLength={80} defaultValue={song.title} onChange={(e) => onText(toText({ ...song, title: e.target.value.trim() || 'Untitled' }))} />
      </div>
      <div className="ms-field">
        <label htmlFor="song-film">Film (optional)</label>
        <select id="song-film" name="film" value={link} onChange={(e) => { setLink(e.target.value); setFilmError('') }}>
          <option value="">Not from a film</option>
          {[...FILMS, ...films].map((f) => <option key={f.id} value={f.id}>{f.film}</option>)}
          <option value="new">Another film…</option>
        </select>
        {link === 'new' && (
          <>
            <label htmlFor="film-name">Film name</label>
            <input id="film-name" name="film-name" autoComplete="off" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
            <label htmlFor="film-date">Date it comes out</label>
            <input id="film-date" name="film-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <p className="ms-flag" role="alert">{filmError}</p>
          </>
        )}
      </div>
      {problems.length > 0 && (
        <div className="ms-problems" role="status">
          <strong>{blocking ? `${blocking} to fix before saving` : 'Worth a look'}</strong>
          <ul>{problems.map((p, i) => <li key={i}>{p.keyboard !== undefined ? <button type="button" onClick={() => document.getElementById(`kb-${p.keyboard}`)?.scrollIntoView({ block: 'center' })}>{p.text}</button> : p.text}</li>)}</ul>
          {blocking > 0 && <CopyButton label="Copy fix request" text={fixRequest(problems)} />}
        </div>
      )}
      <ol className="ms-check">
        {song.keyboards.map((kb, k) => (
          <li key={k} id={`kb-${k}`} aria-label={`Keyboard ${k + 1}`}>
            <Keyboard kb={kb} picked={pick?.kb === k ? pick.i : undefined} onPick={(i) => setPick(pick?.kb === k && pick.i === i ? null : { kb: k, i })} />
            {problems.filter((p) => p.keyboard === k).map((p, i) => <p key={i} className="ms-flag">{p.text}</p>)}
            {pick?.kb === k && sel && (
              <div className="ms-edit">
                {!sel.rest && (
                  <div className="ms-step" role="group" aria-label="Note">
                    <button type="button" onClick={() => shift(-1)} disabled={sel.tune!.midi <= 36} aria-label="One key lower"><Minus size={18} aria-hidden /></button>
                    <span aria-live="polite">{sel.tune!.name}</span>
                    <button type="button" onClick={() => shift(1)} disabled={sel.tune!.midi >= 96} aria-label="One key higher"><Plus size={18} aria-hidden /></button>
                  </div>
                )}
                <div className="ms-step" role="group" aria-label="Length">
                  <button type="button" onClick={() => resize(-1)} aria-label="Shorter"><Minus size={18} aria-hidden /></button>
                  <span aria-live="polite">{+sel.len.toFixed(2)} {sel.len === 1 ? 'beat' : 'beats'}</span>
                  <button type="button" onClick={() => resize(1)} aria-label="Longer"><Plus size={18} aria-hidden /></button>
                </div>
                <button type="button" className="mt" onClick={drop}><Trash2 size={16} aria-hidden /><span>Delete note</span></button>
              </div>
            )}
          </li>
        ))}
      </ol>
      <div className="ms-save">
        <button type="button" className="btn big" onClick={save} disabled={blocking > 0}>{saveLabel}</button>
        {onBack && <button type="button" className="btn big ghost" onClick={onBack}>Back to the reply</button>}
      </div>
    </>
  )
}

export default function AddSong() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const film = FILMS.find((f) => f.id === params.get('film'))
  const navigate = useNavigate()
  const { songs, ready, add, update } = useMusic()
  const [reply, setReply] = useState('')
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [problems, setProblems] = useState<Problem[]>([])
  const box = useRef<HTMLTextAreaElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const saved = songs.find((s) => s.id === id)
  const text = draft ?? saved?.text ?? null

  const open = (raw: string) => {
    const r = parseSong(raw)
    // Lines that could not be read are fixed in the text. Everything else can be fixed on the next screen
    const unreadable = r.problems.filter((p) => !p.warn && !/add up to|8 white keys starting/.test(p.text))
    setProblems(unreadable)
    if (unreadable.length) {
      box.current?.focus()
      return
    }
    setDraft(toText(r.song))
    window.scrollTo(0, 0)
  }
  const pickFile = async (f?: File) => {
    if (!f) return
    setError('')
    try {
      open(await fileToText(f))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div className="ms ms-add">
      <div className="ms-wrap">
        <Link to="/music" className="mt"><ArrowLeft size={18} aria-hidden /><span>Music</span></Link>
        {id && !saved ? <p className="ms-quiet">{ready ? 'This song isn’t on this phone any more.' : 'Loading your song…'}</p> : text !== null ? (
          <CheckSong
            text={text}
            film={saved ? saved.film : film?.id}
            onText={setDraft}
            saveLabel={id ? 'Save changes' : 'Save song'}
            onBack={reply ? () => setDraft(null) : undefined}
            onSave={(link) => {
              if (id) update(id, text, link)
              navigate(id ? '/music' : `/music/play/${add(text, link)}`, { replace: true })
            }}
          />
        ) : (
          <>
            <h1>Add <em>Song</em></h1>
            {film && <p className="lede">Find sheet music for {film.theme ?? film.film}, as a photo or PDF, then follow these 2 steps.</p>}
            <section className="ms-panel" aria-labelledby="s1">
              <h2 id="s1">1. Ask Claude to read it</h2>
              <p>Open Claude, attach a photo or PDF of the sheet music, then paste this prompt.</p>
              <CopyButton text={CLAUDE_PROMPT} label="Copy prompt" />
            </section>
            <form className="ms-panel" onSubmit={(e) => { e.preventDefault(); open(reply) }}>
              <h2><label htmlFor="reply">2. Paste Claude’s reply</label></h2>
              <textarea ref={box} id="reply" name="reply" rows={7} spellCheck={false} autoComplete="off" autoCapitalize="off" value={reply} onChange={(e) => setReply(e.target.value)} placeholder="title: My song…" aria-invalid={problems.length > 0} aria-describedby="reply-problems" />
              <div id="reply-problems" aria-live="polite">
                {problems.length > 0 && (
                  <div className="ms-problems">
                    <strong>This needs a fix first</strong>
                    <ul>{problems.map((p, i) => <li key={i}>{p.text}</li>)}</ul>
                    <CopyButton label="Copy fix request" text={fixRequest(problems)} />
                  </div>
                )}
              </div>
              <button className="btn">Check song</button>
            </form>
            <section className="ms-panel" aria-labelledby="s3">
              <h2 id="s3">Or use a music file</h2>
              <p>MusicXML (.musicxml, .mxl) or MIDI (.mid) from a notation app.</p>
              <button type="button" className="btn ghost" onClick={() => file.current?.click()}><FileMusic size={18} aria-hidden /><span>Choose file</span></button>
              <input ref={file} type="file" hidden aria-label="Choose a music file" accept=".musicxml,.mxl,.xml,.mid,.midi,audio/midi" onChange={(e) => { void pickFile(e.target.files?.[0]); e.target.value = '' }} />
              <p className="ms-flag" role="alert">{error}</p>
            </section>
          </>
        )}
      </div>
    </div>
  )
}
