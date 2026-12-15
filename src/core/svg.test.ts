import { describe, expect, it } from 'vitest'
import { composeSquare, inspectSvg } from './svg'

const icon = `<?xml version="1.0"?>
<!-- generated -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <title>Dubai &amp; Co</title>
  <rect width="64" height="64" rx="18" fill="#171717"/>
  <rect x="16" y="34" width="8" height="14" fill="#fafafa"/>
</svg>`

describe('inspectSvg', () => {
  it('reads the viewBox, the title and the first rect fill', () => {
    expect(inspectSvg(icon)).toEqual({ viewBox: [0, 0, 64, 64], title: 'Dubai & Co', tileColor: '#171717' })
  })

  it('falls back to width and height when there is no viewBox', () => {
    expect(inspectSvg('<svg width="32" height="16"></svg>').viewBox).toEqual([0, 0, 32, 16])
  })

  it('skips rects whose fill is not a plain colour', () => {
    const svg = '<svg viewBox="0 0 8 8"><rect fill="url(#g)"/><rect fill="none"/><rect fill="#abc"/></svg>'
    expect(inspectSvg(svg).tileColor).toBe('#aabbcc')
  })

  it('has no tile colour when no rect is filled', () => {
    expect(inspectSvg('<svg viewBox="0 0 8 8"><circle r="4"/></svg>').tileColor).toBeNull()
  })

  it('explains what is wrong with an unusable file', () => {
    expect(() => inspectSvg('<html></html>')).toThrow(/no <svg> element/)
    expect(() => inspectSvg('<svg width="100%" height="100%"></svg>')).toThrow(/needs a viewBox/)
  })
})

describe('composeSquare', () => {
  const info = inspectSvg(icon)

  it('nests the artwork and drops the prolog and its own size attributes', () => {
    const composed = composeSquare(icon, info, {})
    expect(composed).not.toContain('<?xml')
    expect(composed).not.toContain('generated')
    expect(composed.match(/<svg\b/g)).toHaveLength(2)
    expect(composed).toContain('<svg x="0" y="0" width="1000" height="1000" viewBox="0 0 64 64"')
    expect(composed).not.toMatch(/<svg[^>]*width="64"/)
  })

  it('adds a background and centres the artwork when scaled down', () => {
    const composed = composeSquare(icon, info, { background: '#171717', scale: 0.8 })
    expect(composed).toContain('<rect width="1000" height="1000" fill="#171717"/>')
    expect(composed).toContain('<svg x="100" y="100" width="800" height="800"')
  })
})
