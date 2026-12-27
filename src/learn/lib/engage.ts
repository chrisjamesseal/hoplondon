import type { Exercise } from '../types'

/** What identifies a question across sessions, whatever shape it was shown in */
export function exSig(ex: Exercise): string {
  const text = ex.type === 'tf' ? ex.statement : ex.type === 'cloze' ? ex.sentence : ex.prompt
  return text.replace(/\s+/g, ' ').trim().slice(0, 100)
}

export const WEAK_CAP = 40

/** How the combo reads once the learner is on a run of first time answers */
export function comboLabel(n: number): string | null {
  return n < 3 ? null : `${n} in a row`
}

/** Weak questions first (up to six), then the rest, no repeats */
export function pickPractice<T extends { ex: Exercise }>(pool: T[], weak: Set<string>, size: number, shuffle: <U>(a: U[]) => U[]): T[] {
  const seen = new Set<string>()
  const unique = pool.filter((p) => {
    const k = exSig(p.ex)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
  const weakOnes = shuffle(unique.filter((p) => weak.has(exSig(p.ex)))).slice(0, 6)
  const rest = shuffle(unique.filter((p) => !weakOnes.includes(p)))
  return shuffle([...weakOnes, ...rest].slice(0, size))
}
