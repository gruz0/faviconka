import { normalizeColor } from './color'
import { createIco, type IconFrame } from './ico'
import { buildManifest } from './manifest'
import type { Rasterizer } from './rasterize'
import { buildSnippet } from './snippet'
import { composeSquare, inspectSvg } from './svg'

export type GenerateOptions = {
  /** App name for the manifest. Defaults to the SVG's `<title>`, then to "App". */
  name?: string
  /** Short name for the manifest. Left out when not given. */
  shortName?: string
  /** Colour behind the `apple-touch-icon` and the maskable icon. Defaults to the SVG's first filled `<rect>`, then white. */
  tileColor?: string
  /** Colour for the manifest and the optional `<meta name="theme-color">`. Defaults to the tile colour. */
  themeColor?: string
  /** Put `<meta name="theme-color">` in the snippet. Off by default: the app may already set one. */
  themeColorMeta?: boolean
  /** Share of the maskable icon the artwork covers. Android crops this icon to a shape. Default 0.8. */
  maskableScale?: number
  /** Share of the `apple-touch-icon` the artwork covers. Default 1. */
  appleScale?: number
  /** A simpler SVG for the 16px frame of the `.ico`, for artwork that turns to mush at that size. */
  smallSvg?: string
  /** URL prefix in the snippet. Default `/`; use `%BASE_URL%` in a Vite `index.html`. */
  baseUrl?: string
  /** Write `manifest.webmanifest` and its snippet line. Default true. */
  manifest?: boolean
}

export type GeneratedFile = {
  /** File name, relative to the folder the files go in. */
  name: string
  bytes: Uint8Array
  mime: string
  /** One line saying what the file is for. */
  purpose: string
}

export type GenerateResult = {
  files: GeneratedFile[]
  /** The tags to paste into `<head>`. */
  snippet: string
  /** The `.ico` frames, for previews. */
  icoFrames: IconFrame[]
  /** Things the person should know, such as a colour that could not be read. */
  warnings: string[]
  /** What the generator settled on after applying defaults. */
  resolved: { name: string; tileColor: string; themeColor: string }
}

const ICO_SIZES = [16, 32, 48]
const encoder = new TextEncoder()

function checkScale(value: number, label: string): number {
  if (!Number.isFinite(value) || value < 0.2 || value > 1) throw new Error(`${label} must be between 0.2 and 1.`)
  return value
}

/** Builds every favicon file for one SVG. Pure: the rasteriser is passed in, nothing touches disk or DOM. */
export function generate(svg: string, options: GenerateOptions, rasterize: Rasterizer): GenerateResult {
  const warnings: string[] = []
  const info = inspectSvg(svg)
  const smallInfo = options.smallSvg ? inspectSvg(options.smallSvg) : null

  const requestedTile = options.tileColor?.trim() ? normalizeColor(options.tileColor) : null
  if (options.tileColor?.trim() && !requestedTile) {
    warnings.push(`Could not read the tile colour "${options.tileColor}". Use a hex colour such as #171717.`)
  }
  let tileColor = requestedTile ?? info.tileColor
  if (!tileColor) {
    tileColor = '#ffffff'
    warnings.push(
      'No filled <rect> was found in the SVG, so the app icons use a white tile. Pass a tile colour to change it.',
    )
  }

  const requestedTheme = options.themeColor?.trim() ? normalizeColor(options.themeColor) : null
  if (options.themeColor?.trim() && !requestedTheme) {
    warnings.push(`Could not read the theme colour "${options.themeColor}". Use a hex colour such as #171717.`)
  }
  const themeColor = requestedTheme ?? tileColor

  const maskableScale = checkScale(options.maskableScale ?? 0.8, 'The maskable scale')
  const appleScale = checkScale(options.appleScale ?? 1, 'The apple icon scale')
  const name = options.name?.trim() || info.title || 'App'

  const transparent = (size: number) => rasterize(composeSquare(svg, info, {}), size)
  const icoFrames: IconFrame[] = ICO_SIZES.map((size) => {
    const small = size === 16 && options.smallSvg && smallInfo
    const png = small ? rasterize(composeSquare(options.smallSvg as string, smallInfo, {}), size) : transparent(size)
    return { size, png }
  })

  const png = (nameOfFile: string, bytes: Uint8Array, purpose: string): GeneratedFile => ({
    name: nameOfFile,
    bytes,
    mime: 'image/png',
    purpose,
  })

  const files: GeneratedFile[] = [
    {
      name: 'favicon.svg',
      bytes: encoder.encode(svg),
      mime: 'image/svg+xml',
      purpose: 'Your SVG, unchanged. Browsers that support it use this one.',
    },
    {
      name: 'favicon.ico',
      bytes: createIco(icoFrames),
      mime: 'image/x-icon',
      purpose: 'Fallback for browsers without SVG favicons. Holds 16, 32 and 48 pixel frames.',
    },
    png(
      'apple-touch-icon.png',
      rasterize(composeSquare(svg, info, { background: tileColor, scale: appleScale }), 180),
      'iPhone and iPad home screen, 180 pixels. Full square: iOS adds the rounded corners.',
    ),
    png('icon-192.png', transparent(192), 'Manifest icon, 192 pixels.'),
    png('icon-512.png', transparent(512), 'Manifest icon, 512 pixels.'),
    png(
      'icon-maskable-512.png',
      rasterize(composeSquare(svg, info, { background: tileColor, scale: maskableScale }), 512),
      'Android adaptive icon, 512 pixels. Android crops it, so the artwork is kept in the middle.',
    ),
  ]

  const wantManifest = options.manifest ?? true
  if (wantManifest) {
    files.push({
      name: 'manifest.webmanifest',
      bytes: encoder.encode(
        buildManifest({
          name,
          shortName: options.shortName?.trim() || undefined,
          themeColor,
          backgroundColor: tileColor,
        }),
      ),
      mime: 'application/manifest+json',
      purpose: 'Web app manifest: name, colours and the PNG icons.',
    })
  }

  const snippet = buildSnippet({
    baseUrl: options.baseUrl ?? '/',
    themeColor: options.themeColorMeta ? themeColor : undefined,
    manifest: wantManifest,
  })

  return { files, snippet, icoFrames, warnings, resolved: { name, tileColor, themeColor } }
}
