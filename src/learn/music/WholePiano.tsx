import { pitchFrom } from './song'

const LOW = 21
const KEYS = Array.from({ length: 88 }, (_, i) => LOW + i)
const isBlack = (midi: number) => pitchFrom(midi).name.includes('#')
const WHITE = KEYS.filter((m) => !isBlack(m))
const middle = (midi: number) => ((isBlack(midi) ? WHITE.indexOf(midi - 1) + 1 : WHITE.indexOf(midi) + 0.5) / WHITE.length) * 100

/** All 88 keys, to show where a key sits. Without a key it only shows the part in the big picture. The eight keys in the big picture are white, the rest are shaded */
export function WholePiano({ midi, from }: { midi: number | null; from: number }) {
  return (
    <div className="wp" aria-hidden>
      {midi !== null && <span className="wp-arrow" style={{ left: `${middle(midi)}%` }} />}
      <svg viewBox="0 0 520 60" preserveAspectRatio="none">
        {WHITE.map((m, i) => <rect key={m} x={i * 10} width={10} height={60} className={m === midi ? 'on' : m >= from && m <= from + 12 ? 'near' : ''} />)}
        {KEYS.filter(isBlack).map((m) => <rect key={m} x={(WHITE.indexOf(m - 1) + 1) * 10 - 3.2} width={6.4} height={36} className={m === midi ? 'black on' : 'black'} />)}
      </svg>
      <span className="wp-mid" style={{ left: `${middle(60)}%` }}>Middle C</span>
    </div>
  )
}
