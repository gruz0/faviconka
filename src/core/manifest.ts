export type ManifestOptions = {
  name: string
  shortName?: string
  themeColor: string
  backgroundColor: string
}

/** The web app manifest: names, colours and the three PNG icons. Paths are relative to the manifest. */
export function buildManifest({ name, shortName, themeColor, backgroundColor }: ManifestOptions): string {
  const manifest = {
    name,
    ...(shortName ? { short_name: shortName } : {}),
    icons: [
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    theme_color: themeColor,
    background_color: backgroundColor,
  }
  return `${JSON.stringify(manifest, null, 2)}\n`
}
