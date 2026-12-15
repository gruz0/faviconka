import { normalizeColor } from './color'

export type SvgInfo = {
  /** The viewBox as `[x, y, width, height]`, from `viewBox` or from `width` and `height`. */
  viewBox: [number, number, number, number]
  /** Text of the first `<title>`, if there is one. */
  title: string | null
  /** Fill of the first `<rect>` that has a usable colour, as `#rrggbb`. */
  tileColor: string | null
}

const ROOT_TAG = /<svg\b[^>]*>/i
const SIZE_ATTRIBUTES = /\s(?:width|height|x|y|viewBox)\s*=\s*(?:"[^"]*"|'[^']*')/gi

function attribute(tag: string, name: string): string | null {
  const match = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag)
  return match ? (match[1] ?? match[2] ?? null) : null
}

function decodeEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .trim()
}

function parseLength(value: string | null): number | null {
  if (!value) return null
  const number = Number.parseFloat(value)
  // Percentages and other relative units say nothing about the artwork's shape.
  if (!Number.isFinite(number) || number <= 0 || /%|em|ex$/i.test(value.trim())) return null
  return number
}

/** Reads what the generator needs from an SVG. Throws a readable error when the file is not usable. */
export function inspectSvg(svg: string): SvgInfo {
  const root = ROOT_TAG.exec(svg)
  if (!root) throw new Error('This does not look like an SVG: no <svg> element was found.')
  const tag = root[0]

  let viewBox: SvgInfo['viewBox'] | null = null
  const viewBoxText = attribute(tag, 'viewBox')
  if (viewBoxText) {
    const numbers = viewBoxText
      .trim()
      .split(/[\s,]+/)
      .map(Number)
    if (numbers.length === 4 && numbers.every(Number.isFinite) && numbers[2] > 0 && numbers[3] > 0) {
      viewBox = [numbers[0], numbers[1], numbers[2], numbers[3]]
    }
  }
  if (!viewBox) {
    const width = parseLength(attribute(tag, 'width'))
    const height = parseLength(attribute(tag, 'height'))
    if (width && height) viewBox = [0, 0, width, height]
  }
  if (!viewBox) throw new Error('The SVG needs a viewBox, or a width and a height in pixels, so it can be scaled.')

  const title = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(svg)
  let tileColor: string | null = null
  for (const rect of svg.matchAll(/<rect\b[^>]*>/gi)) {
    tileColor = normalizeColor(attribute(rect[0], 'fill'))
    if (tileColor) break
  }

  return { viewBox, title: title ? decodeEntities(title[1]) || null : null, tileColor }
}

/** Drops the XML declaration, doctype and comments so the SVG can sit inside another one. */
function stripProlog(svg: string): string {
  return svg
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim()
}

export type ComposeOptions = {
  /** Fills the whole square before the artwork. Omit for a transparent icon. */
  background?: string
  /** Share of the square the artwork covers, between 0 and 1. */
  scale?: number
}

const CANVAS = 1000

/**
 * Puts the artwork in the middle of a square canvas, so every icon is exactly square
 * whatever shape the source has, and so a tile colour or padding can be applied.
 * The source goes in as a nested `<svg>`: its own viewBox does the scaling.
 */
export function composeSquare(svg: string, info: SvgInfo, { background, scale = 1 }: ComposeOptions = {}): string {
  const clean = stripProlog(svg)
  const inner = clean.replace(ROOT_TAG, (tag) => {
    const stripped = tag.replace(SIZE_ATTRIBUTES, '')
    const [x, y, width, height] = info.viewBox
    const size = CANVAS * scale
    const offset = (CANVAS - size) / 2
    return stripped.replace(
      /<svg\b/i,
      `<svg x="${offset}" y="${offset}" width="${size}" height="${size}" viewBox="${x} ${y} ${width} ${height}"`,
    )
  })

  const fill = background ? `<rect width="${CANVAS}" height="${CANVAS}" fill="${background}"/>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS}" height="${CANVAS}" viewBox="0 0 ${CANVAS} ${CANVAS}">${fill}${inner}</svg>`
}
