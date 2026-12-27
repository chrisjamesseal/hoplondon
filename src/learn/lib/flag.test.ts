import { expect, it } from 'vitest'
import { flagOf } from './flag'
import { LANGUAGES } from './phrasebook'
import type { Course } from '../types'

const course = (title: string, lang?: string) => ({ title, lang, summary: '', units: [], source: { kind: 'topic', label: '' } }) as unknown as Course

it('gives every built in language its own flag', () => {
  for (const l of LANGUAGES) expect(flagOf(course(`${l.name} for Travellers`, l.lang))).toBe(l.flag)
})
it('works without a country or a language code, and leaves other courses alone', () => {
  expect(flagOf(course('Swedish', 'sv'))).toBe('🇸🇪')
  expect(flagOf(course('German for Travellers'))).toBe('🇩🇪')
  expect(flagOf(course('Website Design'))).toBeUndefined()
})
