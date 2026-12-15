import { describe, expect, it } from 'vitest'
import { generate } from './generate'
import { buildSnippet, normalizeBaseUrl } from './snippet'
import { decodePng, isPng, rasterize } from './test-support'

// A rounded square: the four corners are transparent in the source.
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <title>Test App</title>
  <rect width="64" height="64" rx="18" fill="#e63312"/>
  <rect x="24" y="24" width="16" height="16" fill="#ffffff"/>
</svg>`

const byName = (result: ReturnType<typeof generate>) => new Map(result.files.map((file) => [file.name, file]))

describe('generate', () => {
  const result = generate(icon, {}, rasterize)
  const files = byName(result)

  it('produces the full set of files', () => {
    expect(result.files.map((file) => file.name)).toEqual([
      'favicon.svg',
      'favicon.ico',
      'apple-touch-icon.png',
      'icon-192.png',
      'icon-512.png',
      'icon-maskable-512.png',
      'manifest.webmanifest',
    ])
    expect(result.warnings).toEqual([])
  })

  it('keeps the source SVG byte for byte', () => {
    expect(new TextDecoder().decode(files.get('favicon.svg')?.bytes)).toBe(icon)
  })

  it('renders the PNGs at the right sizes', () => {
    const sizes = Object.fromEntries(
      ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'].map((name) => {
        const png = decodePng(files.get(name)?.bytes as Uint8Array)
        return [name, [png.width, png.height]]
      }),
    )
    expect(sizes).toEqual({
      'apple-touch-icon.png': [180, 180],
      'icon-192.png': [192, 192],
      'icon-512.png': [512, 512],
      'icon-maskable-512.png': [512, 512],
    })
  })

  it('keeps transparent corners on the plain icons and fills them on the app icons', () => {
    const alpha = (name: string) => decodePng(files.get(name)?.bytes as Uint8Array).pixel(0, 0)[3]
    expect(alpha('icon-512.png')).toBe(0)
    expect(alpha('apple-touch-icon.png')).toBe(255)
    expect(alpha('icon-maskable-512.png')).toBe(255)
    expect(
      decodePng(files.get('apple-touch-icon.png')?.bytes as Uint8Array)
        .pixel(0, 0)
        .slice(0, 3),
    ).toEqual([0xe6, 0x33, 0x12])
  })

  it('keeps the maskable artwork inside the safe area', () => {
    // The white square spans 37.5% to 62.5% of the icon, so it fits inside an 80% scale.
    const maskable = decodePng(files.get('icon-maskable-512.png')?.bytes as Uint8Array)
    expect(maskable.pixel(256, 256).slice(0, 3)).toEqual([255, 255, 255])
    expect(maskable.pixel(256, 70).slice(0, 3)).toEqual([0xe6, 0x33, 0x12])
  })

  it('packs three PNG frames into the .ico', () => {
    expect(result.icoFrames.map((frame) => frame.size)).toEqual([16, 32, 48])
    expect(result.icoFrames.every((frame) => isPng(frame.png))).toBe(true)
    const ico = files.get('favicon.ico')?.bytes as Uint8Array
    expect(new DataView(ico.buffer, ico.byteOffset).getUint16(4, true)).toBe(3)
  })

  it('names the app from the SVG title and the colours from the first rect', () => {
    expect(result.resolved).toEqual({ name: 'Test App', tileColor: '#e63312', themeColor: '#e63312' })
    const manifest = JSON.parse(new TextDecoder().decode(files.get('manifest.webmanifest')?.bytes))
    expect(manifest).toMatchObject({ name: 'Test App', theme_color: '#e63312', background_color: '#e63312' })
    expect(manifest.icons.map((entry: { src: string }) => entry.src)).toEqual([
      'icon-192.png',
      'icon-512.png',
      'icon-maskable-512.png',
    ])
    expect(manifest.icons[2].purpose).toBe('maskable')
    expect(manifest.short_name).toBeUndefined()
  })

  it('is deterministic', () => {
    const again = generate(icon, {}, rasterize)
    for (const file of result.files) expect(byName(again).get(file.name)?.bytes).toEqual(file.bytes)
  })
})

describe('generate options', () => {
  it('lets options override what it detected', () => {
    const result = generate(
      icon,
      { name: 'Custom', shortName: 'C', tileColor: '#000', themeColor: '#123456' },
      rasterize,
    )
    expect(result.resolved).toEqual({ name: 'Custom', tileColor: '#000000', themeColor: '#123456' })
    const manifest = JSON.parse(new TextDecoder().decode(byName(result).get('manifest.webmanifest')?.bytes))
    expect(manifest).toMatchObject({ short_name: 'C', theme_color: '#123456', background_color: '#000000' })
  })

  it('warns and falls back on colours it cannot read', () => {
    const result = generate(icon, { tileColor: 'chartreuse', themeColor: 'nope' }, rasterize)
    expect(result.warnings).toHaveLength(2)
    expect(result.resolved.tileColor).toBe('#e63312')
  })

  it('warns when there is no rect to take a tile colour from', () => {
    const result = generate('<svg viewBox="0 0 8 8"><circle cx="4" cy="4" r="3" fill="red"/></svg>', {}, rasterize)
    expect(result.resolved.tileColor).toBe('#ffffff')
    expect(result.warnings[0]).toMatch(/white tile/)
  })

  it('can leave out the manifest', () => {
    const result = generate(icon, { manifest: false }, rasterize)
    expect(result.files.map((file) => file.name)).not.toContain('manifest.webmanifest')
    expect(result.snippet).not.toContain('manifest')
  })

  it('uses the small SVG for the 16px frame only', () => {
    const plain = generate(icon, {}, rasterize)
    const small = generate(
      icon,
      { smallSvg: '<svg viewBox="0 0 8 8"><rect width="8" height="8" fill="#00ff00"/></svg>' },
      rasterize,
    )
    expect(small.icoFrames[0].png).not.toEqual(plain.icoFrames[0].png)
    expect(small.icoFrames[1].png).toEqual(plain.icoFrames[1].png)
    expect(decodePng(small.icoFrames[0].png).pixel(8, 8).slice(0, 3)).toEqual([0, 255, 0])
  })

  it('rejects scales that would break the icon', () => {
    expect(() => generate(icon, { maskableScale: 1.4 }, rasterize)).toThrow(/maskable scale/)
    expect(() => generate(icon, { appleScale: 0.05 }, rasterize)).toThrow(/apple icon scale/)
  })

  it('renders a non-square source into a square icon', () => {
    const wide = '<svg viewBox="0 0 64 32"><rect width="64" height="32" fill="#ff0000"/></svg>'
    const png = decodePng(byName(generate(wide, {}, rasterize)).get('icon-192.png')?.bytes as Uint8Array)
    expect([png.width, png.height]).toEqual([192, 192])
    expect(png.pixel(96, 96)[3]).toBe(255)
    expect(png.pixel(96, 10)[3]).toBe(0)
  })
})

describe('snippet', () => {
  it('prefixes every URL and keeps the .ico at 32x32 so browsers prefer the SVG', () => {
    expect(buildSnippet({ baseUrl: '%BASE_URL%' })).toBe(
      [
        '<link rel="icon" href="%BASE_URL%favicon.ico" sizes="32x32" />',
        '<link rel="icon" href="%BASE_URL%favicon.svg" type="image/svg+xml" />',
        '<link rel="apple-touch-icon" href="%BASE_URL%apple-touch-icon.png" />',
        '<link rel="manifest" href="%BASE_URL%manifest.webmanifest" />',
      ].join('\n'),
    )
  })

  it('adds a slash to a path prefix, but not to an empty one', () => {
    expect(normalizeBaseUrl('/docs')).toBe('/docs/')
    expect(normalizeBaseUrl('/docs/')).toBe('/docs/')
    expect(normalizeBaseUrl('')).toBe('')
    expect(normalizeBaseUrl('%BASE_URL%')).toBe('%BASE_URL%')
  })

  it('adds the theme-color meta tag only when asked', () => {
    expect(buildSnippet({ baseUrl: '/', themeColor: '#171717' })).toContain(
      '<meta name="theme-color" content="#171717" />',
    )
    expect(generate(icon, {}, rasterize).snippet).not.toContain('theme-color')
    expect(generate(icon, { themeColorMeta: true }, rasterize).snippet).toContain('content="#e63312"')
  })
})
