import { describe, expect, it } from 'vitest'
import { normalizeColor } from './color'

describe('normalizeColor', () => {
  it('lowercases and expands hex colours', () => {
    expect(normalizeColor('#0B0F0A')).toBe('#0b0f0a')
    expect(normalizeColor('#fa0')).toBe('#ffaa00')
  })

  it('reads rgb() and the names black and white', () => {
    expect(normalizeColor('rgb(23, 23, 23)')).toBe('#171717')
    expect(normalizeColor('white')).toBe('#ffffff')
  })

  it('rejects what it cannot place exactly', () => {
    for (const value of [
      'none',
      'url(#gradient)',
      '#12345',
      'rgb(300, 0, 0)',
      'rgba(0, 0, 0, .5)',
      '#11223344',
      '',
      null,
      undefined,
    ]) {
      expect(normalizeColor(value)).toBeNull()
    }
  })
})
