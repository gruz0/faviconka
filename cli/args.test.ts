import { describe, expect, it } from 'vitest'
import { parseCliArgs } from './args'

describe('parseCliArgs', () => {
  it('reads the SVG and every option', () => {
    const args = parseCliArgs([
      '../app/public/favicon.svg',
      '--out',
      'public',
      '--base',
      '%BASE_URL%',
      '--name',
      'My App',
      '--tile-color',
      '#171717',
      '--maskable-scale',
      '0.7',
      '--small',
      'small.svg',
      '--theme-color-meta',
      '--no-manifest',
      '--check',
    ])
    expect(args).toMatchObject({
      input: '../app/public/favicon.svg',
      out: 'public',
      smallPath: 'small.svg',
      check: true,
      help: false,
    })
    expect(args.options).toMatchObject({
      baseUrl: '%BASE_URL%',
      name: 'My App',
      tileColor: '#171717',
      maskableScale: 0.7,
      themeColorMeta: true,
      manifest: false,
    })
  })

  it('leaves unset options undefined so the defaults apply', () => {
    const { options } = parseCliArgs(['icon.svg'])
    expect(options.manifest).toBeUndefined()
    expect(options.maskableScale).toBeUndefined()
  })

  it('rejects unknown flags, extra files and non-numeric scales', () => {
    expect(() => parseCliArgs(['icon.svg', '--nope'])).toThrow()
    expect(() => parseCliArgs(['a.svg', 'b.svg'])).toThrow(/one SVG/)
    expect(() => parseCliArgs(['a.svg', '--apple-scale', 'big'])).toThrow(/--apple-scale/)
  })
})
