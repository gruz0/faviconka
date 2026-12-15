import { describe, expect, it } from 'vitest'
import { createIco } from './ico'

describe('createIco', () => {
  const frames = [
    { size: 16, png: new Uint8Array([1, 2, 3]) },
    { size: 256, png: new Uint8Array([4, 5]) },
  ]
  const bytes = createIco(frames)
  const view = new DataView(bytes.buffer)

  it('writes the icon header and one directory entry per frame', () => {
    expect([view.getUint16(0, true), view.getUint16(2, true), view.getUint16(4, true)]).toEqual([0, 1, 2])
    expect(bytes.length).toBe(6 + 16 * 2 + 3 + 2)
  })

  it('points each entry at its image data', () => {
    const first = 6
    const second = 6 + 16
    expect(view.getUint8(first)).toBe(16)
    expect(view.getUint32(first + 8, true)).toBe(3)
    expect(Array.from(bytes.subarray(view.getUint32(first + 12, true), 38 + 3))).toEqual([1, 2, 3])
    expect(view.getUint8(second)).toBe(0) // 256 is written as 0
    expect(Array.from(bytes.subarray(view.getUint32(second + 12, true)))).toEqual([4, 5])
  })

  it('refuses empty and oversized input', () => {
    expect(() => createIco([])).toThrow()
    expect(() => createIco([{ size: 512, png: new Uint8Array(1) }])).toThrow(/512px/)
  })
})
