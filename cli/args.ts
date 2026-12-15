import { parseArgs } from 'node:util'
import type { GenerateOptions } from '../src/core/generate'

export const USAGE = `Usage: bun run faviconka <icon.svg> [options]

Writes favicon.ico, apple-touch-icon.png, icon-192.png, icon-512.png, icon-maskable-512.png,
manifest.webmanifest and a copy of the SVG as favicon.svg, then prints the <head> tags.

Options:
  --out <dir>            Where the files go. Default: the folder of the SVG.
  --base <prefix>        URL prefix in the printed tags. Default: /   (Vite index.html: %BASE_URL%)
  --name <text>          App name for the manifest. Default: the SVG <title>.
  --short-name <text>    Short name for the manifest.
  --tile-color <color>   Colour behind the apple-touch and maskable icons. Default: first filled <rect>.
  --theme-color <color>  Manifest theme colour. Default: the tile colour.
  --theme-color-meta     Also print <meta name="theme-color">.
  --maskable-scale <n>   Share of the maskable icon the artwork covers, 0.2 to 1. Default: 0.8.
  --apple-scale <n>      Share of the apple-touch icon the artwork covers, 0.2 to 1. Default: 1.
  --small <icon.svg>     A simpler SVG for the 16px frame of the .ico.
  --no-manifest          Skip manifest.webmanifest.
  --check                Write nothing; exit 1 if the files in --out differ from what would be written.
  -h, --help             Show this text.`

export type CliArgs = {
  help: boolean
  input: string | null
  out: string | null
  smallPath: string | null
  check: boolean
  options: GenerateOptions
}

function scale(value: string | undefined, flag: string): number | undefined {
  if (value === undefined) return undefined
  const number = Number(value)
  if (!Number.isFinite(number)) throw new Error(`${flag} needs a number, got "${value}".`)
  return number
}

export function parseCliArgs(argv: string[]): CliArgs {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      out: { type: 'string' },
      base: { type: 'string' },
      name: { type: 'string' },
      'short-name': { type: 'string' },
      'tile-color': { type: 'string' },
      'theme-color': { type: 'string' },
      'theme-color-meta': { type: 'boolean' },
      'maskable-scale': { type: 'string' },
      'apple-scale': { type: 'string' },
      small: { type: 'string' },
      'no-manifest': { type: 'boolean' },
      check: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  })

  if (positionals.length > 1) throw new Error(`Expected one SVG, got ${positionals.length}.`)

  return {
    help: values.help ?? false,
    input: positionals[0] ?? null,
    out: values.out ?? null,
    smallPath: values.small ?? null,
    check: values.check ?? false,
    options: {
      baseUrl: values.base,
      name: values.name,
      shortName: values['short-name'],
      tileColor: values['tile-color'],
      themeColor: values['theme-color'],
      themeColorMeta: values['theme-color-meta'],
      maskableScale: scale(values['maskable-scale'], '--maskable-scale'),
      appleScale: scale(values['apple-scale'], '--apple-scale'),
      manifest: values['no-manifest'] ? false : undefined,
    },
  }
}
