import { Check } from 'lucide-react'
import { countsFor, isPlayed, keyFor, keyForAnyOctave, sameKey, type Key, type Keyboard as Kb } from './song'

const HAS_BLACK = [true, true, false, true, true, true, false] // C D E F G A B

/**
 * The 8 key picture. Without `at` it is an overview with every key to play in lilac. With `at` (how many
 * notes on this keyboard are done) it shows the next key, the finished ones and the ones still to come.
 * `hide` is for playing from memory: nothing ahead is shown, until a wrong key asks for a hint.
 */
export function Keyboard({ kb, at, wrong, hide, large, picked, onPick }: { kb: Kb; at?: number; wrong?: number | null; hide?: boolean; large?: boolean; picked?: number; onPick?: (i: number) => void }) {
  const played = kb.notes.filter(isPlayed)
  const step = 'CDEFGAB'.indexOf(kb.first.name[0])
  // Eight keys from D, G or A cut a group of black keys in half at both ends, so a few more keys complete them.
  // Every group in the picture is then whole, to find your place by
  const lead = [0, 1, 0, 0, 1, 2, 0][step]
  const trail = [0, 1, 0, 0, 2, 1, 0][step]
  const width = 100 / (8 + lead + trail)
  const wrongKey = wrong == null ? null : (keyFor(wrong, kb.first) ?? keyForAnyOctave(wrong, kb.first))

  const name = (i: number) => {
    if ((i === 0 && kb.first.midi === 60) || (i === 7 && kb.first.midi === 48)) return 'Mid C'
    if (i === 0 && kb.first.midi === 72) return 'High C'
    return 'CDEFGAB'[(step + i + 7) % 7]
  }

  const draw = (key: Key) => {
    const uses = played.flatMap((n, i) => ([n.tune, ...n.extra].some((p) => sameKey(keyFor(p.midi, kb.first), key)) ? [i] : []))
    const next = at === undefined ? undefined : uses.find((i) => i >= at)
    const real = !uses.length ? '' : at === undefined ? 'play' : next === undefined ? 'done' : next === at ? 'next' : 'later'
    const secret = hide && (real === 'later' || (real === 'next' && wrong == null))
    const state = !secret ? real : uses.some((i) => i < at!) ? 'done' : ''
    // Only the numbers still to play
    const left = uses.filter((i) => at === undefined || i >= at)
    return (
      <span key={`${key.kind}${key.i}`} className={`mk ${key.kind} ${state} ${sameKey(key, wrongKey) ? 'wrong' : ''} ${key.kind === 'white' && (key.i < 0 || key.i > 7) ? 'edge' : ''}`} style={key.kind === 'black' ? { left: `${(key.i + 1 + lead) * width}%`, width: `${width * 0.67}%` } : undefined}>
        {state === 'done' ? <Check size={large ? 20 : 14} strokeWidth={3} /> : state && <span className="mk-num" style={{ gridTemplateRows: `repeat(${Math.min(left.length, Math.max(4, Math.ceil(left.length / 2)))}, auto)` }}>{left.map((i) => <b key={i}>{i + 1}</b>)}</span>}
        {key.kind === 'white' && <span className="mk-name">{name(key.i)}</span>}
      </span>
    )
  }

  let num = 0
  return (
    <div className={`kb ${large ? 'large' : ''}`}>
      <div className="kb-keys" aria-hidden>
        {Array.from({ length: 8 + lead + trail }, (_, n) => draw({ kind: 'white', i: n - lead }))}
        {Array.from({ length: 7 + lead + trail }, (_, n) => n - lead).map((i) => HAS_BLACK[(step + i + 7) % 7] && draw({ kind: 'black', i }))}
      </div>
      <ol className={`kb-notes ${kb.notes.length > 8 ? 'many' : ''}`} style={{ gridTemplateColumns: kb.notes.map((n) => `minmax(0, ${n.len >= 2 ? 1.5 : 1}fr)`).join(' ') }}>
        {kb.notes.map((n, i) => {
          const order = isPlayed(n) ? num++ : -1
          const state = at === undefined || order < 0 ? '' : order < at ? 'done' : order === at ? 'next' : ''
          const secret = hide && order >= at! && !(order === at && wrong != null)
          const body = (
            <>
              <span className="kb-line">
                {order >= 0 && <span className="kb-order">{state === 'done' ? <Check size={12} strokeWidth={3} aria-label="Played" /> : order + 1}</span>}
                <span className="kb-name">{secret ? '?' : n.rest ? 'Rest' : n.tied ? 'Hold' : n.tune!.name.replace(/\d$/, '')}</span>
              </span>
              <span className="kb-count">{n.rest ? '–' : countsFor(n)}</span>
            </>
          )
          return (
            <li key={i} className={state} aria-current={state === 'next' ? 'step' : undefined}>
              {onPick ? (
                <button type="button" className={`kb-col ${picked === i ? 'on' : ''}`} aria-pressed={picked === i} onClick={() => onPick(i)}>
                  {body}
                </button>
              ) : (
                <span className="kb-col">{body}</span>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
