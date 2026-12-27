import { layOut } from './build'
import { pitchFrom, toText, type Note, type Pitch } from './song'

// Reads MusicXML and MIDI files in the browser and turns the top line into the song format.

type Ev = { t: number; dur: number; p: Pitch } // times in quarter notes
type Meta = { title: string; beats: number; unit: number; tempo: number }

const EPS = 0.01
/** Snaps to sixteenths or triplet eighths, whichever is closer */
const snap = (x: number) => {
  const a = Math.round(x * 4) / 4
  const b = Math.round(x * 3) / 3
  return Math.abs(x - a) <= Math.abs(x - b) + 0.02 ? a : b
}

/** Keeps the top note at each moment, fills the gaps with rests and cuts notes at bar lines */
export function eventsToText(meta: Meta, evs: Ev[], barLens?: number[]): string {
  const barLen = (meta.beats * 4) / meta.unit
  const at = new Map<number, Ev[]>()
  for (const e of evs) {
    const t = Math.round(e.t * 1000) / 1000
    at.set(t, [...(at.get(t) ?? []), e])
  }
  const times = [...at.keys()].sort((a, b) => a - b)
  if (!times.length) throw new Error('No notes were found in this file. Try another file, or use the Claude steps with a photo or PDF.')
  const line: { t: number; dur: number; p?: Pitch; extra: Pitch[] }[] = []
  let end = 0
  times.forEach((t, i) => {
    const all = at.get(t)!.sort((a, b) => b.p.midi - a.p.midi)
    const top = all[0]
    const extra = all.slice(1).filter((e, k, arr) => (top.p.midi - e.p.midi) % 12 === 0 && e.p.midi !== top.p.midi && arr.findIndex((x) => x.p.midi === e.p.midi) === k).map((e) => e.p)
    const next = times[i + 1] ?? Infinity
    if (t - end > EPS) line.push({ t: end, dur: t - end, extra: [] })
    const dur = Math.min(top.dur, next - t)
    line.push({ t, dur, p: top.p, extra })
    end = t + dur
  })
  const bars: Note[][] = [[]]
  let bar = 0
  let left = barLens?.[0] ?? barLen
  for (const n of line) {
    let rem = n.dur
    let tied = false
    while (rem > EPS) {
      const len = Math.min(rem, left)
      bars[bar].push({ rest: !n.p, tied, len, tune: n.p, extra: tied ? [] : n.extra, bar, start: 0 })
      rem -= len
      left -= len
      tied = !!n.p
      if (left <= EPS) {
        bars.push([])
        bar++
        left = barLens?.[bar] ?? barLen
      }
    }
  }
  // Empty bars before the tune comes in are not worth a keyboard each
  while (bars.length && bars[0].every((n) => n.rest)) bars.shift()
  return toText({ ...meta, keyboards: layOut(bars) })
}

export function midiToText(data: ArrayBuffer, name: string): string {
  const v = new DataView(data)
  const str = (o: number, n: number) => Array.from({ length: n }, (_, i) => String.fromCharCode(v.getUint8(o + i))).join('')
  if (v.byteLength < 14 || str(0, 4) !== 'MThd') throw new Error('This is not a MIDI file. Export it again as .mid, or try MusicXML.')
  const div = v.getUint16(12)
  if (div & 0x8000) throw new Error('This MIDI file uses film timing, which can’t be read. Export it again as MusicXML.')
  const meta: Meta = { title: name, beats: 4, unit: 4, tempo: 90 }
  let tempoSet = false
  let sigSet = false
  let flats = false
  const lines = new Map<string, { t: number; dur: number; midi: number }[]>()
  let o = 8 + v.getUint32(4)
  let track = 0
  while (o + 8 <= v.byteLength) {
    const end = Math.min(v.byteLength, o + 8 + v.getUint32(o + 4))
    const isTrack = str(o, 4) === 'MTrk'
    o += 8
    const varLen = () => {
      let n = 0
      for (;;) {
        const b = v.getUint8(o++)
        n = (n << 7) | (b & 127)
        if (!(b & 128)) return n
      }
    }
    let tick = 0
    let status = 0
    const on = new Map<string, number>()
    while (isTrack && o < end) {
      tick += varLen()
      if (v.getUint8(o) & 128) status = v.getUint8(o++)
      if (status === 0xff) {
        const type = v.getUint8(o++)
        const n = varLen()
        if (type === 0x51 && !tempoSet) {
          meta.tempo = Math.min(299, Math.max(21, Math.round(60e6 / ((v.getUint8(o) << 16) | v.getUint16(o + 1)))))
          tempoSet = true
        }
        if (type === 0x58 && !sigSet) {
          meta.beats = v.getUint8(o)
          meta.unit = 2 ** v.getUint8(o + 1)
          sigSet = true
        }
        if (type === 0x59) flats = v.getInt8(o) < 0
        o += n
      } else if (status === 0xf0 || status === 0xf7) {
        const n = varLen()
        o += n
      } else {
        const kind = status & 0xf0
        const ch = status & 15
        const a = v.getUint8(o++)
        const b = kind === 0xc0 || kind === 0xd0 ? 0 : v.getUint8(o++)
        const key = `${track}/${ch}`
        const id = `${ch}/${a}`
        if (kind === 0x80 || kind === 0x90) {
          const from = on.get(id)
          if (from !== undefined) {
            const list = lines.get(key) ?? []
            list.push({ t: from / div, dur: (tick - from) / div, midi: a })
            lines.set(key, list)
            on.delete(id)
          }
          // Channel 10 is drums
          if (kind === 0x90 && b > 0 && ch !== 9) on.set(id, tick)
        }
      }
    }
    o = end
    track++
  }
  // The right hand is the part that sits highest
  const mean = (l: { midi: number }[]) => l.reduce((s, n) => s + n.midi, 0) / l.length
  const best = [...lines.values()].sort((a, b) => mean(b) - mean(a))[0] ?? []
  const starts = [...new Set(best.map((n) => snap(n.t)))].sort((a, b) => a - b)
  const evs = best.map((n): Ev => {
    const t = snap(n.t)
    const next = starts.find((s) => s > t + EPS)
    // Played notes are let go a touch early. Small gaps before the next note are part of the note
    let dur = Math.max(0.25, snap(n.dur))
    if (next !== undefined && next - (t + dur) <= 0.25 + EPS) dur = next - t
    return { t, dur, p: pitchFrom(n.midi, flats) }
  })
  return eventsToText(meta, evs)
}

/** Bars in playing order, with repeats and first and second endings written out */
function playOrder(ms: Element[]): Element[] {
  const out: Element[] = []
  let from = 0
  let pass = 1
  for (let i = 0; i < ms.length && out.length < 2000; i++) {
    const m = ms[i]
    if (m.querySelector('repeat[direction="forward"]') && from !== i) {
      from = i
      pass = 1
    }
    const ending = [...ms.slice(from, i + 1)].reverse().find((x) => x.querySelector('ending[type="start"]'))
    const closed = ending && ms.slice(ms.indexOf(ending), i).some((x) => x.querySelector('ending[type="stop"], ending[type="discontinue"]'))
    const nums = ending && !closed ? (ending.querySelector('ending[type="start"]')!.getAttribute('number') ?? '1').split(/[ ,]+/).map(Number) : null
    if (nums && !nums.includes(pass)) continue
    out.push(m)
    const back = m.querySelector('repeat[direction="backward"]')
    if (back) {
      if (pass < Number(back.getAttribute('times') ?? 2)) {
        pass++
        i = from - 1
      } else if (!ms[i + 1]?.querySelector('ending[type="start"]')) {
        from = i + 1
        pass = 1
      }
    }
  }
  return out
}

export function musicXmlToText(xml: string, name: string): string {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const part = doc.querySelector('part')
  if (doc.querySelector('parsererror') || !part) throw new Error('This file isn’t MusicXML that can be read. Export it again as MusicXML, or try MIDI.')
  const txt = (el: Element | null, q: string) => el?.querySelector(q)?.textContent?.trim() ?? ''
  const meta: Meta = { title: txt(doc.documentElement, 'work-title') || txt(doc.documentElement, 'movement-title') || name, beats: 4, unit: 4, tempo: 90 }
  const time = part.querySelector('time')
  if (time) {
    meta.beats = Number(txt(time, 'beats')) || 4
    meta.unit = Number(txt(time, 'beat-type')) || 4
  }
  const tempo = Number(doc.querySelector('sound[tempo]')?.getAttribute('tempo') ?? txt(part, 'per-minute'))
  if (tempo > 20 && tempo < 300) meta.tempo = Math.round(tempo)
  let div = 1
  const evs: Ev[] = []
  const barLens: number[] = []
  let barStart = 0
  for (const m of playOrder([...part.children].filter((e) => e.tagName === 'measure'))) {
    let t = 0
    let max = 0
    let chordAt = 0
    for (const el of m.children) {
      if (el.tagName === 'attributes') div = Number(txt(el, 'divisions')) || div
      const dur = Number(txt(el, 'duration')) / div || 0
      if (el.tagName === 'backup') t -= dur
      if (el.tagName === 'forward') t += dur
      if (el.tagName === 'note' && !el.querySelector('grace')) {
        const chord = !!el.querySelector('chord')
        if (!chord) chordAt = t
        const step = txt(el, 'pitch > step')
        if (step && (txt(el, 'staff') || '1') === '1') {
          const alter = Number(txt(el, 'pitch > alter')) || 0
          const base = 12 * (Number(txt(el, 'pitch > octave')) + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[step]!
          const p = Math.abs(alter) === 2 ? pitchFrom(base + alter, alter < 0) : { name: `${step}${alter > 0 ? '#' : alter < 0 ? 'b' : ''}${txt(el, 'pitch > octave')}`, midi: base + alter }
          const at = barStart + chordAt
          const held = el.querySelector('tie[type="stop"]') && [...evs].reverse().find((e) => e.p.midi === p.midi && Math.abs(e.t + e.dur - at) < EPS)
          if (held) held.dur += dur
          else evs.push({ t: at, dur, p })
        }
        if (!chord) t += dur
      }
      max = Math.max(max, t)
    }
    if (max > 0) barLens.push(max)
    barStart += max
  }
  return eventsToText(meta, evs, barLens)
}

/** Opens a compressed .mxl file, which is a zip with the score inside */
async function unzipScore(data: ArrayBuffer): Promise<string> {
  const v = new DataView(data)
  const dec = new TextDecoder()
  let e = v.byteLength - 22
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--
  if (e < 0) throw new Error('This .mxl file is damaged. Export it again, or save it as .musicxml.')
  let o = v.getUint32(e + 16, true)
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    const method = v.getUint16(o + 10, true)
    const size = v.getUint32(o + 20, true)
    const nameLen = v.getUint16(o + 28, true)
    const local = v.getUint32(o + 42, true)
    const name = dec.decode(new Uint8Array(data, o + 46, nameLen))
    if (/\.(xml|musicxml)$/i.test(name) && !name.startsWith('META-INF')) {
      const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true)
      const body = new Blob([data.slice(start, start + size)])
      return method === 0 ? body.text() : new Response(body.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
    }
    o += 46 + nameLen + v.getUint16(o + 30, true) + v.getUint16(o + 32, true)
  }
  throw new Error('There is no score inside this .mxl file. Export it again as .musicxml.')
}

export async function fileToText(f: File): Promise<string> {
  const name = f.name.replace(/\.[^.]+$/, '')
  if (/\.midi?$/i.test(f.name)) {
    try {
      return midiToText(await f.arrayBuffer(), name)
    } catch (e) {
      if (e instanceof RangeError) throw new Error('This MIDI file is cut short. Export it again, or try MusicXML.')
      throw e
    }
  }
  if (/\.mxl$/i.test(f.name)) return musicXmlToText(await unzipScore(await f.arrayBuffer()), name)
  if (/\.(musicxml|xml)$/i.test(f.name)) return musicXmlToText(await f.text(), name)
  throw new Error('Only .musicxml, .mxl and .mid files can be read here. For a photo or PDF, use the Claude steps above.')
}
