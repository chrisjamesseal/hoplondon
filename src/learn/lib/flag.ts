import { categoryOf } from './categorise'
import { LANGUAGES } from './phrasebook'
import type { Course } from '../types'

/** Where a language is mostly spoken, for codes that come without a country */
const HOME: Record<string, string> = { en: 'GB', ja: 'JP', zh: 'CN', ko: 'KR', ar: 'SA', sv: 'SE', da: 'DK', cs: 'CZ', hi: 'IN', uk: 'UA', el: 'GR', he: 'IL', vi: 'VN', ga: 'IE', cy: 'GB' }

/** The flag for a language course, or nothing for any other course */
export function flagOf(course: Course): string | undefined {
  if (!course.lang) return categoryOf(course).id === 'languages' ? LANGUAGES.find((l) => new RegExp(`\\b${l.name}\\b`, 'i').test(course.title))?.flag : undefined
  const [code, ...rest] = course.lang.split(/[-_]/)
  const country = rest.find((p) => /^[a-z]{2}$/i.test(p)) ?? HOME[code.toLowerCase()] ?? code
  return /^[a-z]{2}$/i.test(country) ? String.fromCodePoint(...[...country.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0))) : undefined
}
