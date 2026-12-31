import { makeBackup, restoreBackup } from './fullBackup'

const API = 'https://jsonblob.com/api/jsonBlob'
const KEY = 'leap-sync-code'

const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const aes = (secret: string) => crypto.subtle.importKey('raw', unb64(secret), 'AES-GCM', false, ['encrypt', 'decrypt'])

/** A sync code is the place the data lives, a dot, then the secret that locks it. Only people with the code can read it */
export const getCode = () => localStorage.getItem(KEY)
export const forgetCode = () => localStorage.removeItem(KEY)
const split = (code: string) => {
  const [id, secret] = code.trim().split('.')
  if (!id || !secret || !/^[\w-]+$/.test(id + secret)) throw new Error('That isn’t a sync code.')
  return { id, secret }
}

export async function lock(text: string, secret: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(secret), new TextEncoder().encode(text))
  return JSON.stringify({ leap: 1, iv: b64(iv), data: b64(data) })
}

export async function unlock(blob: { iv: string; data: string }, secret: string): Promise<string> {
  try {
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(blob.iv) }, await aes(secret), unb64(blob.data)))
  } catch {
    throw new Error('That sync code doesn’t match. Copy it again from your other device.')
  }
}

const down = new Error('Couldn’t reach the sync service. Check your connection and try again.')
const send = async (url: string, method: string, body?: string) => {
  try {
    return await fetch(url, { method, body, headers: { 'Content-Type': 'application/json', Accept: 'application/json' } })
  } catch {
    throw down
  }
}

/** Starts syncing on this device and returns the code to enter on the others */
export async function startSync(): Promise<string> {
  const text = makeBackup()
  if (!text) throw new Error('Your songs are still loading. Try again in a moment.')
  const secret = b64(crypto.getRandomValues(new Uint8Array(32)))
  const res = await send(API, 'POST', await lock(text, secret))
  const id = res.headers.get('X-jsonblob') ?? res.headers.get('Location')?.split('/').pop()
  if (!res.ok || !id) throw res.ok ? new Error('The sync service didn’t give back a code. Try again later.') : down
  const code = `${id}.${secret}`
  localStorage.setItem(KEY, code)
  return code
}

/** Joins an existing sync from another device, then syncs */
export async function joinSync(code: string): Promise<string> {
  split(code)
  localStorage.setItem(KEY, code.trim())
  try {
    return await syncNow()
  } catch (e) {
    forgetCode()
    throw e
  }
}

/** Brings in what the other devices saved, then saves everything back. Nothing is ever removed */
export async function syncNow(): Promise<string> {
  const code = getCode()
  if (!code) throw new Error('Sync isn’t turned on yet.')
  const { id, secret } = split(code)
  const res = await send(`${API}/${id}`, 'GET')
  if (!res.ok) throw new Error(res.status === 404 ? 'That sync code wasn’t found. Start sync again on your phone.' : down.message)
  const message = restoreBackup(await unlock(await res.json(), secret))
  const text = makeBackup()
  if (!text) throw new Error('Your songs are still loading. Try again in a moment.')
  const put = await send(`${API}/${id}`, 'PUT', await lock(text, secret))
  if (!put.ok) throw down
  return message.replace('Restored.', 'Synced.')
}
