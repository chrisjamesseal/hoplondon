import { useRef, useState } from 'react'
import { ClipboardPaste, Copy, Download, Upload } from 'lucide-react'
import { ActionRow } from './components'
import { makeBackup, restoreBackup } from './lib/fullBackup'

/** Saves or brings back everything in Leap, as a file or through copy and paste */
export function Backup() {
  const [note, setNote] = useState('')
  const file = useRef<HTMLInputElement>(null)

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
      <p className="small muted">A backup holds everything: courses, archive, progress, settings, songs and pianos. Restoring adds to what’s here and never removes anything.</p>
      <div className="action-list">
        <button className="action-row" onClick={() => save('file')}><ActionRow icon={Download} label="Save backup" hint="As a file" /></button>
        <button className="action-row" onClick={() => save('copy')}><ActionRow icon={Copy} label="Copy backup" hint="To paste into Notes" /></button>
        <button className="action-row" onClick={() => file.current?.click()}><ActionRow icon={Upload} label="Restore from file" /></button>
        <button className="action-row" onClick={() => restore(() => navigator.clipboard.readText(), 'Copy your backup first, then tap Paste backup.')}><ActionRow icon={ClipboardPaste} label="Paste backup" hint="After copying it from Notes" /></button>
      </div>
      <input ref={file} type="file" accept=".json,.txt,application/json,text/plain" hidden aria-label="Choose a Leap backup" onChange={(e) => {
        const f = e.target.files?.[0]
        if (f) void restore(() => f.text(), 'Couldn’t open that file.')
        e.target.value = ''
      }} />
      <p className="small muted" role="status">{note}</p>
    </div>
  )
}
