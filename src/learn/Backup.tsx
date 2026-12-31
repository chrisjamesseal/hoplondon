import { useRef, useState } from 'react'
import { ClipboardPaste, Copy, Download, RefreshCw, Upload } from 'lucide-react'
import { ActionRow } from './components'
import { forgetCode, getCode, joinSync, startSync, syncNow } from './lib/cloudSync'
import { makeBackup, restoreBackup } from './lib/fullBackup'

/** Saves or brings back everything in Leap, as a file or through copy and paste */
export function Backup() {
  const [note, setNote] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const [code, setCode] = useState(getCode())
  const [entry, setEntry] = useState('')
  const [busy, setBusy] = useState(false)

  const sync = async (job: () => Promise<string>) => {
    setBusy(true)
    try {
      setNote(await job())
    } catch (e) {
      setNote((e as Error).message)
    }
    setCode(getCode())
    setBusy(false)
  }

  const save = async (how: 'file' | 'copy') => {
    const text = makeBackup()
    if (!text) return setNote('Your songs are still loading. Try again in a moment.')
    try {
      if (how === 'copy') {
        await navigator.clipboard.writeText(text)
        return setNote('Copied. Paste it into Notes to keep it safe.')
      }
      const f = new File([text], `leap-backup-${new Date().toLocaleDateString('en-CA')}.json`, { type: 'application/json' })
      // On a phone, the share sheet offers Save to Files
      if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) {
        await navigator.share({ files: [f] })
      } else {
        const url = URL.createObjectURL(f)
        Object.assign(document.createElement('a'), { href: url, download: f.name }).click()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
      setNote('Backup made. Keep it somewhere safe, like Files.')
    } catch (e) {
      if ((e as DOMException).name !== 'AbortError') setNote(how === 'copy' ? 'Couldn’t copy. Try Save backup instead.' : 'Couldn’t save the file. Try Copy backup instead.')
    }
  }
  const restore = async (read: () => Promise<string>, failed: string) => {
    let text: string
    try {
      text = await read()
    } catch {
      return setNote(failed)
    }
    try {
      setNote(restoreBackup(text))
    } catch (e) {
      setNote((e as Error).message)
    }
  }

  return (
    <div className="backup">
      <div className="action-list">
        <button className="action-row" onClick={() => save('file')}><ActionRow icon={Download} label="Save backup" hint="Courses, progress, settings, songs and pianos" /></button>
        <button className="action-row" onClick={() => save('copy')}><ActionRow icon={Copy} label="Copy backup" hint="To paste into Notes" /></button>
        <button className="action-row" onClick={() => file.current?.click()}><ActionRow icon={Upload} label="Restore from file" hint="Adds to what’s here, removes nothing" /></button>
        <button className="action-row" onClick={() => restore(() => navigator.clipboard.readText(), 'Copy your backup first, then tap Paste backup.')}><ActionRow icon={ClipboardPaste} label="Paste backup" hint="After copying it from Notes" /></button>
      </div>
      <input ref={file} type="file" accept=".json,.txt,application/json,text/plain" hidden aria-label="Choose a Leap backup" onChange={(e) => {
        const f = e.target.files?.[0]
        if (f) void restore(() => f.text(), 'Couldn’t open that file.')
        e.target.value = ''
      }} />
      <h3>Sync between devices</h3>
      {code ? (
        <div className="action-list">
          <button className="action-row" disabled={busy} onClick={() => sync(syncNow)}><ActionRow icon={RefreshCw} label="Sync now" hint="Swaps changes with your other devices" /></button>
          <button className="action-row" onClick={() => navigator.clipboard.writeText(code).then(() => setNote('Sync code copied. On your other device, paste it under Join sync.'), () => setNote('Couldn’t copy the code.'))}><ActionRow icon={Copy} label="Copy sync code" hint="Keep it private, it unlocks your data" /></button>
          <button className="action-row" onClick={() => (forgetCode(), setCode(null), setNote('Sync is off on this device.'))}><ActionRow icon={Upload} label="Turn off sync here" hint="Your data stays on this device" /></button>
        </div>
      ) : (
        <>
          <div className="action-list">
            <button className="action-row" disabled={busy} onClick={() => sync(async () => (await navigator.clipboard.writeText(await startSync()).catch(() => undefined), 'Sync is on and the code is copied. On your other device, paste it under Join sync.'))}><ActionRow icon={RefreshCw} label="Start sync" hint="On the device that has your courses and songs" /></button>
          </div>
          <label className="small muted" htmlFor="sync-code">Join sync with a code</label>
          <input id="sync-code" className="input" value={entry} onChange={(e) => setEntry(e.target.value)} placeholder="Paste sync code" autoComplete="off" autoCapitalize="off" spellCheck={false} />
          <button className="btn" disabled={busy || !entry.trim()} onClick={() => sync(() => joinSync(entry))}>Join sync</button>
        </>
      )}
      <p className="small muted" role="status">{note}</p>
    </div>
  )
}
