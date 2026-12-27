// Song format used by the piano coach. The same text is what Claude replies with and what is saved.

export type Key = { kind: 'white'; i: number } | { kind: 'black'; i: number } // black: i is the white key to its left
export type Pitch = { name: string; midi: number }
export type Note = {
  rest: boolean
  tied: boolean
  len: number
  tune?: Pitch
  extra: Pitch[]
  bar: number
  start: number // quarter notes from the start of the bar
  barEnd?: boolean
}
export type Keyboard = { first: Pitch; notes: Note[] }
export type Song = { title: string; beats: number; unit: number; tempo: number; keyboards: Keyboard[] }
export type Problem = { text: string; keyboard?: number; warn?: boolean } // warn: can still be saved

const BASE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const WHITE_PC: Record<number, number> = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 }
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

export function parsePitch(s: string): Pitch | null {
  const m = /^([A-G])(#|b)?(\d)$/.exec(s)
  if (!m) return null
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0
  return { name: s, midi: 12 * (Number(m[3]) + 1) + BASE[m[1]] + acc }
}

const dia = (midi: number, pcMap: Record<number, number>) => 7 * Math.floor(midi / 12) + pcMap[((midi % 12) + 12) % 12]

/** Where a pitch sits on a keyboard that starts at `first`, or null when it is off the 8 white keys */
export function keyFor(midi: number, first: Pitch): Key | null {
  const pc = ((midi % 12) + 12) % 12
  const f = dia(first.midi, WHITE_PC)
  if (pc in WHITE_PC) {
    const i = dia(midi, WHITE_PC) - f
    return i >= 0 && i <= 7 ? { kind: 'white', i } : null
  }
  const i = dia(midi - 1, WHITE_PC) - f
  return i >= 0 && i <= 6 ? { kind: 'black', i } : null
}

/** Same note name in any octave, with the key in range if there is one */
export function keyForAnyOctave(midi: number, first: Pitch): Key | null {
  for (let o = -4; o <= 4; o++) {
    const k = keyFor(midi + o * 12, first)
    if (k) return k
  }
  return null
}

export const sameKey = (a: Key | null, b: Key | null) => !!a && !!b && a.kind === b.kind && a.i === b.i

/** Display name without octave: E# stays E#, and middle C is "Mid C" */
export function noteLabel(p: Pitch, isFirst = false): string {
  if (p.midi === 60) return 'Mid C'
  if (p.midi === 72 && isFirst) return 'High C'
  return p.name.replace(/\d$/, '')
}
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']
export const pitchClassName = (midi: number) => NAMES[((midi % 12) + 12) % 12]
export const pitchFrom = (midi: number, flats = false): Pitch => ({ name: (flats ? FLATS : NAMES)[midi % 12] + (Math.floor(midi / 12) - 1), midi })

export function countsFor(n: Note): string {
  if (n.rest) return 'rest'
  if (n.len < 1) {
    const part = n.start % 1
    return part < 0.01 ? String(Math.floor(n.start) + 1) : Math.abs(part - 0.5) < 0.01 ? '&' : part < 0.5 ? 'e' : 'a'
  }
  const parts = Array.from({ length: Math.max(1, Math.ceil(n.len - 1e-6)) }, (_, k) => String(k + 1))
  return parts.join('-')
}

export function isPlayed(n: Note): n is Note & { tune: Pitch } {
  return !n.rest && !n.tied && !!n.tune
}

const prefix = (kb: number) => `Keyboard ${kb + 1}`

/** Pulls the song out of a reply: a code block, or the lines from "title:" onwards */
export function extractSongText(raw: string): string {
  const reply = raw.replace(/\r/g, '').replace(/\\([#~|])/g, '$1')
  const block = /```[a-z]*\s*\n([\s\S]*?)```/i.exec(reply)
  if (block && /(^|\n)\s*time:/i.test(block[1])) return block[1].trim()
  const lines = reply.split('\n')
  const start = lines.findIndex((l) => /^\s*title:/i.test(l))
  if (start < 0) return (block ? block[1] : reply).trim()
  // Any line with a | is kept, so a broken keyboard line is reported and not quietly dropped
  const out = lines.slice(start).filter((l) => /^\s*(title|time|tempo):/i.test(l) || l.includes('|'))
  return out.join('\n')
}

export function parseSong(raw: string): { song: Song; problems: Problem[] } {
  const text = extractSongText(raw)
  const problems: Problem[] = []
  // A bar can run on from one keyboard to the next, so only a / ends it
  let bar = 0
  let pos = 0
  let barKb = 0
  const odd: { bar: number; pos: number; keyboard: number }[] = []
  const song: Song = { title: 'Untitled', beats: 4, unit: 4, tempo: 90, keyboards: [] }
  for (const [ln, lineRaw] of text.split('\n').entries()) {
    const line = lineRaw.trim()
    if (!line) continue
    const head = /^(title|time|tempo)\s*:\s*(.*)$/i.exec(line)
    if (head) {
      const v = head[2].trim()
      const k = head[1].toLowerCase()
      if (k === 'title') song.title = v || 'Untitled'
      else if (k === 'tempo') {
        const t = Number(v)
        if (t > 20 && t < 300) song.tempo = t
        else problems.push({ text: `The tempo "${v}" is not a number between 20 and 300.` })
      } else {
        const m = /^(\d+)\/(\d+)$/.exec(v)
        if (m && Number(m[1]) > 0 && [1, 2, 4, 8, 16].includes(Number(m[2]))) {
          song.beats = Number(m[1])
          song.unit = Number(m[2])
        } else problems.push({ text: `The time signature "${v}" looks wrong. It should be like 3/4.` })
      }
      continue
    }
    const kb = /^([A-G][#b]?\d)\s*\|\s*(.*)$/.exec(line)
    if (!kb) {
      problems.push({ text: `Line ${ln + 1} is not a keyboard line: "${line.slice(0, 40)}".` })
      continue
    }
    const first = parsePitch(kb[1])
    const idx = song.keyboards.length
    if (!first || !(first.midi % 12 in WHITE_PC)) {
      problems.push({ keyboard: idx, text: `${prefix(idx)}: the first key ${kb[1]} must be a white key.` })
      continue
    }
    const keyboard: Keyboard = { first, notes: [] }
    const barLen = (song.beats * 4) / song.unit
    const closeBar = () => {
      if (pos === 0) return
      if (Math.abs(pos - barLen) > 1e-3) odd.push({ bar, pos, keyboard: barKb })
      const last = keyboard.notes.at(-1) ?? song.keyboards.at(-1)?.notes.at(-1)
      if (last) last.barEnd = true
      bar++
      pos = 0
    }
    for (const tok of kb[2].replace(/\//g, ' / ').split(/\s+/).filter(Boolean)) {
      if (tok === '/') {
        closeBar()
        continue
      }
      const m = /^(~?)([^:]+):(\d+(?:\.\d+)?)$/.exec(tok)
      if (!m) {
        problems.push({ keyboard: idx, text: `${prefix(idx)}: "${tok}" is not a note. Use name:length, like C4:1.` })
        continue
      }
      const len = Number(m[3])
      if (!(len > 0)) {
        problems.push({ keyboard: idx, text: `${prefix(idx)}: "${tok}" needs a length above 0.` })
        continue
      }
      if (pos === 0) barKb = idx
      const note: Note = { rest: false, tied: m[1] === '~', len, extra: [], bar, start: pos }
      if (m[2] === 'R') note.rest = true
      else {
        const ps = m[2].split('+').map(parsePitch)
        if (ps.some((p) => !p)) {
          problems.push({ keyboard: idx, text: `${prefix(idx)}: "${m[2]}" is not a note name. Use a letter, optional # or b, and an octave, like F#4.` })
          continue
        }
        note.tune = ps[0]!
        note.extra = ps.slice(1) as Pitch[]
        for (const p of ps as Pitch[]) {
          // The tune must be on the keyboard. A doubled octave may sit off it, and is then just not drawn
          if (p === ps[0] && !keyFor(p.midi, first)) {
            problems.push({ keyboard: idx, text: `${prefix(idx)}: ${p.name} is not on the 8 white keys starting at ${first.name}.` })
          }
        }
      }
      keyboard.notes.push(note)
      pos += len
    }
    song.keyboards.push(keyboard)
  }
  const barLen = (song.beats * 4) / song.unit
  if (pos > 0) {
    if (Math.abs(pos - barLen) > 1e-3) odd.push({ bar, pos, keyboard: barKb })
    song.keyboards.at(-1)!.notes.at(-1)!.barEnd = true
    bar++
  }
  for (const o of odd) {
    const edge = (o.bar === 0 || o.bar === bar - 1) && o.pos < barLen
    problems.push({
      keyboard: o.keyboard,
      warn: edge,
      text: `${prefix(o.keyboard)}, bar ${o.bar + 1}: the lengths add up to ${+o.pos.toFixed(3)}, but ${song.beats}/${song.unit} needs ${barLen}.${edge ? ' A short first or last bar can be right.' : ''}`,
    })
  }
  if (song.keyboards.length === 0) problems.push({ text: 'No keyboard lines found. Each one looks like C4 | C4:1 D4:1 /' })
  return { song, problems }
}

/** Every played note with its start and length in beats. `n` is its order on its keyboard */
export function timeline(s: Song, only?: number[] | null) {
  const out: { kb: number; n: number; midis: number[]; at: number; len: number }[] = []
  let at = 0
  s.keyboards.forEach((k, kb) => {
    if (only && !only.includes(kb)) return
    let n = 0
    for (const x of k.notes) {
      if (isPlayed(x)) out.push({ kb, n: n++, midis: [x.tune, ...x.extra].map((p) => p.midi), at, len: x.len })
      else if (x.tied && out.length) out[out.length - 1].len += x.len
      at += x.len
    }
  })
  return out
}

export function songStats(s: Song) {
  const notes = s.keyboards.reduce((n, k) => n + k.notes.filter(isPlayed).length, 0)
  const bars = new Set(s.keyboards.flatMap((k) => k.notes.map((x) => x.bar))).size
  return { keyboards: s.keyboards.length, notes, bars }
}

export function toText(s: Song): string {
  const line = (k: Keyboard) =>
    `${k.first.name} | ${k.notes
      .map((n) => `${n.tied ? '~' : ''}${n.rest ? 'R' : [n.tune!, ...n.extra].map((p) => p.name).join('+')}:${+n.len.toFixed(4)}${n.barEnd ? ' /' : ''}`)
      .join(' ')}`
  return [`title: ${s.title}`, `time: ${s.beats}/${s.unit}`, `tempo: ${s.tempo}`, ...s.keyboards.map(line)].join('\n')
}

export function setTitle(text: string, title: string): string {
  const clean = title.replace(/\s+/g, ' ').trim() || 'Untitled'
  return /^\s*title:/im.test(text) ? text.replace(/^(\s*)title:.*$/im, `$1title: ${clean}`) : `title: ${clean}\n${text}`
}

export const FIRST_SONG = `title: My composition
time: 3/4
tempo: 100
C4 | C#4:0.5 F#4:0.5 G#4:0.5 A4:0.5 G#4:0.5 F#4:0.5 / D4:3 /
C4 | D4:0.5 F#4:0.5 G#4:0.5 A4:0.5 G#4:0.5 F#4:0.5 / C#4:3 /
C4 | C#4:0.5 F#4:0.5 G#4:0.5 A4:0.5 G#4:0.5 F#4:0.5 / D4:3 /
C4 | B4:0.5 A4:0.5 G#4:0.5 A4:0.5 G#4:0.5 F#4:0.5 / C#4:3 /
C5 | C#5+C#4:0.5 F#5+F#4:0.5 G#5+G#4:0.5 A5+A4:0.5 G#5+G#4:0.5 F#5+F#4:0.5 / D5+D4:3 /
C5 | D5+D4:0.5 F#5+F#4:0.5 G#5+G#4:0.5 A5+A4:0.5 G#5+G#4:0.5 F#5+F#4:0.5 / C#5+C#4:3 /
C5 | C#5+C#4:0.5 F#5+F#4:0.5 G#5+G#4:0.5 A5+A4:0.5 G#5+G#4:0.5 F#5+F#4:0.5 / D5+D4:3 /
C5 | B5+B4:0.5 A5+A4:0.5 G#5+G#4:0.5 A5+A4:0.5 G#5+G#4:0.5 F#5+F#4:0.5 /
C4 | C#4+C#5:1 E4:0.5 F#4:0.5 G#4:0.5 A4:0.5 /
F4 | D5:0.5 C#5:0.5 B4:0.5 C#5:0.5 B4:0.5 A4:0.5 / F#4:2 G#4:1 /
F4 | C#5:0.5 B4:0.5 A4:0.5 B4:0.5 A4:0.5 G#4:0.5 / F#4:3 /
F4 | D5:0.5 C#5:0.5 B4:0.5 C#5:0.5 B4:0.5 A4:0.5 / F#4:2 G#4:1 /
D4 | C#5+C#4:1 E4:1 E#4:1 / F#4:1 A4:1 C#5:1 /
A4 | F#5:0.5 E5:0.5 D5:0.5 E5:0.5 D5:0.5 C#5:0.5 / B4:3 /
A4 | G#5:0.5 F#5:0.5 E5:0.5 D5:0.5 C#5:0.5 B4:0.5 / A4:3 /
C4 | F#4:0.5 G#4:0.5 F#4:0.5 G#4:0.5 A4:1 /
C4 | F#4:0.5 G#4:0.5 F#4:0.5 G#4:0.5 A4:1 /`

export const CLAUDE_PROMPT = `Read the attached sheet music and turn the right-hand tune into the song format below. Reply with one code block and nothing inside it except the song. After the block, list any notes or bars you were unsure about.

Format:
title: name of the piece, or Untitled
time: 3/4
tempo: 100
C4 | C#4:0.5 F#4:0.5 G#4:0.5 A4:0.5 G#4:0.5 F#4:0.5 / D4:3 /

Rules:
- Each line after the first three is one keyboard picture showing 8 white keys. It starts with the lowest white key, then |, then the notes in playing order.
- Every tune note on a line must fit on those 8 white keys, or on a black key between two of them. If it doesn't fit, start a new line. This rule is only for the tune note: a note added with + can sit off the keys.
- Aim for one or two bars per line, and no more than 8 notes.
- A note is name:length. Length is in quarter notes (crotchets), so an eighth note is 0.5 and a dotted half note is 3.
- C4 is middle C. Apply the key signature and any accidentals, and write sharps and flats out in full, such as F#4 or Bb4. Keep the spelling in the score, such as E#4.
- Put / at the end of every bar, including the last.
- Use the top note of the right hand only. If the same note is also played an octave lower or higher at the same time, add it with +, such as C#5+C#4. Put the tune note first.
- Write a rest as R:length.
- If a note is tied to the one before, write the second part with ~ in front, such as ~D4:1.
- Write every repeat out in full.
- If there is no tempo, use 90.
- Before you reply, check that the lengths in every bar add up to the time signature.`

/** Splits a song into parts of about 8 bars to learn one at a time. A keyboard is never cut in half. */
export function partsOf(song: Song): { kbs: number[]; from: number; to: number }[] {
  const barLen = (song.beats * 4) / song.unit
  const first = song.keyboards.flatMap((k) => k.notes).filter((n) => n.bar === 0)
  const pickup = first.reduce((n, x) => n + x.len, 0) < barLen - 1e-6 ? 1 : 0
  const parts = new Map<number, { kbs: number[]; from: number; to: number }>()
  song.keyboards.forEach((k, kb) => {
    if (!k.notes.some(isPlayed)) return
    const from = k.notes[0].bar
    const to = k.notes.at(-1)!.bar
    const at = Math.max(0, Math.floor((from - pickup) / 8))
    const p = parts.get(at)
    if (p) (p.kbs.push(kb), (p.to = to + 1))
    else parts.set(at, { kbs: [kb], from: from + 1, to: to + 1 })
  })
  return [...parts.values()]
}
