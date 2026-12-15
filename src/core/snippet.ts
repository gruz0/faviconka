export type SnippetOptions = {
  /** Prefix for every URL: `/` by default, `%BASE_URL%` in a Vite `index.html`, or a full path. */
  baseUrl: string
  /** Adds a `<meta name="theme-color">` line when given. */
  themeColor?: string
  /** Include the manifest link. Default true. */
  manifest?: boolean
}

/** Vite's own placeholder: it is replaced with the base, which already ends in a slash. */
export const VITE_BASE_URL = '%BASE_URL%'

/** Adds the trailing slash a prefix needs, unless it is empty (relative paths) or Vite's placeholder. */
export function normalizeBaseUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim()
  return trimmed === '' || trimmed === VITE_BASE_URL || trimmed.endsWith('/') ? trimmed : `${trimmed}/`
}

/**
 * The tags to paste into `<head>`. The `.ico` carries `sizes="32x32"` on purpose: with
 * `sizes="any"` Chrome picks the `.ico` over the SVG, and the SVG is the better icon.
 */
export function buildSnippet({ baseUrl, themeColor, manifest = true }: SnippetOptions): string {
  const base = normalizeBaseUrl(baseUrl)
  return [
    `<link rel="icon" href="${base}favicon.ico" sizes="32x32" />`,
    `<link rel="icon" href="${base}favicon.svg" type="image/svg+xml" />`,
    `<link rel="apple-touch-icon" href="${base}apple-touch-icon.png" />`,
    ...(manifest ? [`<link rel="manifest" href="${base}manifest.webmanifest" />`] : []),
    ...(themeColor ? [`<meta name="theme-color" content="${themeColor}" />`] : []),
  ].join('\n')
}
