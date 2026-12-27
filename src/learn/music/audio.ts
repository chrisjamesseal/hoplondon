import { NoteDetector, rmsOf, type Heard } from './pitch'

let ctx: AudioContext | null = null

/** Must first run inside a tap, or iPhone keeps the sound off */
function audio(use: 'play-and-record' | 'playback'): AudioContext {
  const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession
  if (s) s.type = use
  ctx ??= new AudioContext()
  if (ctx.state !== 'running') void ctx.resume()
  return ctx
}

export function releaseAudio() {
  const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession
  if (s) s.type = 'auto'
  void ctx?.close()
  ctx = null
}

export type Mic = { detector: NoteDetector; stop: () => void }

/** Listens until stopped. The sound is only looked at in memory, never recorded or sent. */
export async function listen(onNote: (h: Heard) => void, onLevel: (rms: number) => void, onEnd: () => void): Promise<Mic> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser can’t use the microphone. Open Leap in Safari or Chrome.')
  const ac = audio('play-and-record')
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
  } catch (e) {
    const name = (e as DOMException).name
    throw new Error(
      name === 'NotAllowedError'
        ? 'The microphone is blocked. Allow it for this site in your browser settings, then press Start again.'
        : name === 'NotFoundError'
          ? 'No microphone was found. Connect one, then press Start again.'
          : 'The microphone didn’t start. Close other apps that use it, then press Start again.',
    )
  }
  const src = ac.createMediaStreamSource(stream)
  const an = ac.createAnalyser()
  an.fftSize = 2048
  src.connect(an)
  const buf = new Float32Array(an.fftSize)
  const detector = new NoteDetector()
  const timer = setInterval(() => {
    an.getFloatTimeDomainData(buf)
    onLevel(rmsOf(buf))
    const h = detector.feed(buf, ac.sampleRate)
    if (h) onNote(h)
  }, 21)
  const stop = () => {
    clearInterval(timer)
    src.disconnect()
    stream.getTracks().forEach((t) => t.stop())
  }
  // A phone call or another app can take the microphone away
  stream.getTracks()[0].onended = () => {
    stop()
    onEnd()
  }
  return { detector, stop }
}

export type TuneNote = { midis: number[]; at: number; len: number }

/** Plays notes (times in seconds). Calls back as each one sounds, and once at the end. */
export function playTune(notes: TuneNote[], onNote: (i: number) => void, onDone: () => void): () => void {
  const ac = audio('playback')
  const out = ac.createGain()
  out.gain.value = 0.5
  out.connect(ac.destination)
  const t0 = ac.currentTime + 0.12
  const timers = notes.map((n, i) => {
    for (const m of n.midis) {
      const f = 440 * 2 ** ((m - 69) / 12)
      const t = t0 + n.at
      const ring = Math.max(0.35, n.len * 1.15)
      ;[1, 0.35, 0.12].forEach((g, h) => {
        const o = ac.createOscillator()
        const a = ac.createGain()
        o.frequency.value = f * (h + 1)
        a.gain.setValueAtTime(0, t)
        a.gain.linearRampToValueAtTime((g * 0.5) / n.midis.length, t + 0.006)
        a.gain.exponentialRampToValueAtTime(0.0008, t + ring)
        o.connect(a).connect(out)
        o.start(t)
        o.stop(t + ring)
      })
    }
    return setTimeout(() => onNote(i), 120 + n.at * 1000)
  })
  const last = notes.at(-1)
  timers.push(setTimeout(onDone, 120 + ((last?.at ?? 0) + (last?.len ?? 0)) * 1000 + 200))
  return () => {
    timers.forEach(clearTimeout)
    out.disconnect()
  }
}
