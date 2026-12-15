const NAMED: Record<string, string> = {
  black: '#000000',
  white: '#ffffff',
}

function toHex(value: number): string {
  return Math.max(0, Math.min(255, Math.round(value)))
    .toString(16)
    .padStart(2, '0')
}

/**
 * Turns a CSS colour into `#rrggbb`. Understands `#rgb`, `#rrggbb`, `rgb()` with
 * integers and the names black and white. Anything else, including alpha and
 * `none`, is `null`, so the caller can fall back and warn.
 */
export function normalizeColor(input: string | null | undefined): string | null {
  if (!input) return null
  const value = input.trim().toLowerCase()

  if (value in NAMED) return NAMED[value]

  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(value)
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`

  if (/^#[0-9a-f]{6}$/.test(value)) return value

  const rgb = /^rgb\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*\)$/.exec(value)
  if (rgb) {
    const channels = [rgb[1], rgb[2], rgb[3]].map(Number)
    if (channels.every((channel) => channel <= 255)) return `#${channels.map(toHex).join('')}`
  }

  return null
}
