import { FRAME, NoteDetector, rmsOf, type Heard } from './pitch'

let ctx: AudioContext | null = null
let use: 'play-and-record' | 'playback' | null = null

/** Must first run inside a tap, or iPhone keeps the sound off */
function audio(next: 'play-and-record' | 'playback'): AudioContext {
  // iPhone keeps a sound engine tied to the microphone it was opened with, so swapping between the two needs a new one
  if (use !== next) {
    void ctx?.close()
    ctx = null
  }
  use = next
  const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession
  if (s) s.type = next
  ctx ??= new AudioContext()
  if (ctx.state !== 'running') void ctx.resume()
  return ctx
}

/** Lets an ordinary audio clip be heard when the phone is on silent */
export function soundOnSilent() {
  const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession
  if (s) s.type = 'playback'
}

export function releaseAudio() {
  const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession
  if (s) s.type = 'auto'
  void ctx?.close()
  ctx = null
  use = null
}

/** Waits for the sound engine. False when the phone won't let it run without another tap */
async function running(ac: AudioContext): Promise<boolean> {
  await Promise.race([ac.resume().catch(() => undefined), new Promise((r) => setTimeout(r, 1500))])
  return ac.state === 'running'
}

export type Mic = { detector: NoteDetector; sampleRate: number; stop: () => void }

/** Opens the microphone and a sound engine that reads it */
async function openMic() {
  let ac = audio('play-and-record')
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
  if (!(await running(ac))) {
    // Once the microphone is on, iPhone lets a fresh sound engine start without a tap
    void ac.close().catch(() => undefined)
    ctx = null
    ac = audio('play-and-record')
  }
  if (!(await running(ac))) {
    stream.getTracks().forEach((t) => t.stop())
    throw new Error('The microphone is paused. Press Carry on to keep listening.')
  }
  const src = ac.createMediaStreamSource(stream)
  const an = ac.createAnalyser()
  an.fftSize = FRAME
  src.connect(an)
  const track = stream.getTracks()[0]
  const close = () => {
    track.onended = null
    src.disconnect()
    track.stop()
  }
  return { ac, an, track, close }
}

/** Listens until stopped. The sound is only looked at in memory, never recorded or sent. */
export async function listen(onNote: (h: Heard) => void, onFrame: (rms: number, pitch: { hz: number; clarity: number } | null) => void, onEnd: () => void): Promise<Mic> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser can’t use the microphone. Open Leap in Safari or Chrome.')
  let mic = await openMic()
  let over = false
  let dead = 0 // frames in a row with no sound at all, or the same sound again
  let tries = 0
  let opening = false
  let was = 0
  const buf = new Float32Array(FRAME)
  const detector = new NoteDetector()
  const stop = () => {
    over = true
    clearInterval(timer)
    mic.close()
  }
  const end = () => {
    if (over) return
    stop()
    onEnd()
  }
  // iPhone can switch the microphone off without a word. A real one is never perfectly silent, so open it again
  const reopen = async () => {
    opening = true
    tries++
    mic.close()
    void ctx?.close().catch(() => undefined)
    ctx = null
    try {
      const next = await openMic()
      if (over) return next.close()
      mic = next
      mic.track.onended = end
    } catch {
      end()
    }
    dead = 0
    opening = false
  }
  const timer = setInterval(() => {
    if (opening) return
    mic.an.getFloatTimeDomainData(buf)
    const sum = buf.reduce((a, x) => a + Math.abs(x), 0)
    dead = sum === 0 || sum === was ? dead + 1 : 0
    was = sum
    if (dead === 0) tries = 0
    else if (dead > 60) {
      if (tries < 2) return void reopen()
      if (mic.track.muted || mic.ac.state !== 'running') return end()
    }
    const h = detector.feed(buf, mic.ac.sampleRate)
    onFrame(rmsOf(buf), detector.pitch)
    if (h) onNote(h)
  }, 21)
  // A phone call or another app can take the microphone away
  mic.track.onended = end
  return { detector, sampleRate: mic.ac.sampleRate, stop }
}

export type TuneNote = { midis: number[]; at: number; len: number }

// Salamander Grand Piano, one recording every three keys. The keys between are the nearest one, slightly retuned
const samples = new Map<number, Promise<AudioBuffer>>()
const nearest = (midi: number) => Math.min(93, Math.max(36, Math.round(midi / 3) * 3))

function sample(ac: AudioContext, key: number): Promise<AudioBuffer> {
  let s = samples.get(key)
  if (!s) {
    s = fetch(`${import.meta.env.BASE_URL}piano/${key}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('No piano sound'))))
      .then((d) => ac.decodeAudioData(d))
    s.catch(() => samples.delete(key))
    samples.set(key, s)
  }
  return s
}

/** Plays notes on a recorded piano (times in seconds). Calls back as each one sounds, and once at the end (`ok` is false when the sound couldn't start). */
export function playTune(notes: TuneNote[], onNote: (i: number) => void, onDone: (ok: boolean) => void): () => void {
  const ac = audio('playback')
  const out = ac.createGain()
  out.gain.value = 0.9
  out.connect(ac.destination)
  let stopped = false
  let timers: ReturnType<typeof setTimeout>[] = []

  const begin = async () => {
    const keys = [...new Set(notes.flatMap((n) => n.midis.map(nearest)))]
    const buffers = new Map(await Promise.all(keys.map(async (k) => [k, await sample(ac, k)] as const)))
    if (stopped) return
    if (!(await running(ac))) throw new Error('No sound')
    if (stopped) return
    const t0 = ac.currentTime + 0.08
    timers = notes.map((n, i) => {
      for (const m of n.midis) {
        const key = nearest(m)
        const src = ac.createBufferSource()
        const amp = ac.createGain()
        src.buffer = buffers.get(key)!
        src.playbackRate.value = 2 ** ((m - key) / 12)
        // The key is let go at the end of the note, and the damper takes a moment to quieten the string
        const off = t0 + n.at + Math.max(0.25, n.len)
        amp.gain.setValueAtTime(1 / Math.sqrt(n.midis.length), t0 + n.at)
        amp.gain.setTargetAtTime(0, off, 0.09)
        src.connect(amp).connect(out)
        src.start(t0 + n.at)
        src.stop(off + 0.7)
      }
      return setTimeout(() => onNote(i), 80 + n.at * 1000)
    })
    const last = notes.at(-1)
    timers.push(setTimeout(() => onDone(true), 80 + ((last?.at ?? 0) + (last?.len ?? 0)) * 1000 + 600))
  }
  begin().catch(() => stopped || onDone(false))

  return () => {
    stopped = true
    timers.forEach(clearTimeout)
    out.gain.setTargetAtTime(0, ac.currentTime, 0.03)
    setTimeout(() => out.disconnect(), 200)
  }
}
