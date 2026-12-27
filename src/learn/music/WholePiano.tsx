import { MoveLeft, MoveRight } from 'lucide-react'
import { pitchFrom } from './song'

const LOW = 21
const KEYS = Array.from({ length: 88 }, (_, i) => LOW + i)
const isBlack = (midi: number) => pitchFrom(midi).name.includes('#')
const WHITE = KEYS.filter((m) => !isBlack(m))
const middle = (midi: number) => ((isBlack(midi) ? WHITE.indexOf(midi - 1) + 1 : WHITE.indexOf(midi) + 0.5) / WHITE.length) * 100

/** How many white keys away the next key is, when that is too far to reach without moving the hand. Up is positive */
export function leap(last: number | null | undefined, next: number): number | null {
  if (last == null) return null
  const keys = Math.round(((middle(next) - middle(last)) / 100) * WHITE.length)
  return Math.abs(keys) >= 4 ? keys : null
}

export function Leap({ keys }: { keys: number }) {
  const Icon = keys > 0 ? MoveRight : MoveLeft
  return <span className="wp-leap"><Icon size={20} strokeWidth={2.25} aria-hidden />Move {keys > 0 ? 'Right' : 'Left'} {Math.abs(keys)} White Keys</span>
}

/**
 * All 88 keys, to show where a key sits. Without a key it only shows the part in the big picture.
 * After a big move, a line runs from the `last` key to the next one. The eight keys in the big picture are white, the rest are shaded.
 */
export function WholePiano({ midi, from, last }: { midi: number | null; from: number; last?: number | null }) {
  const far = midi !== null && leap(last, midi) !== null
  return (
    <div className="wp" aria-hidden>
      {midi !== null && <span className="wp-arrow" style={{ left: `${middle(midi)}%` }} />}
      {far && <span className="wp-path" style={{ left: `${Math.min(middle(last!), middle(midi))}%`, width: `${Math.abs(middle(midi) - middle(last!))}%` }} />}
      {far && <span className="wp-last" style={{ left: `${middle(last!)}%` }} />}
      <svg viewBox="0 0 520 60" preserveAspectRatio="none">
        {WHITE.map((m, i) => <rect key={m} x={i * 10} width={10} height={60} className={m === midi ? 'on' : m >= from && m <= from + 12 ? 'near' : ''} />)}
        {KEYS.filter(isBlack).map((m) => <rect key={m} x={(WHITE.indexOf(m - 1) + 1) * 10 - 3.2} width={6.4} height={36} className={m === midi ? 'black on' : 'black'} />)}
      </svg>
      <span className="wp-mid" style={{ left: `${middle(60)}%` }}>Middle C</span>
    </div>
  )
}
