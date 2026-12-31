import { describe, expect, it, vi } from 'vitest'
vi.hoisted(() => {
  vi.stubGlobal('indexedDB', { open: () => ({}) })
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined })
})
import { lock, unlock } from './cloudSync'

const key = (n: number) => btoa(String.fromCharCode(...new Uint8Array(32).fill(n))).replace(/=+$/, '')
const secret = key(7)

describe('sync lock', () => {
  it('opens with the same secret and not another', async () => {
    const blob = JSON.parse(await lock('my songs', secret))
    expect(blob.data).not.toContain('songs')
    expect(await unlock(blob, secret)).toBe('my songs')
    await expect(unlock(blob, key(8))).rejects.toThrow('doesn’t match')
  })
})
