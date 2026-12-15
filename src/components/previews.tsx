import { useEffect, useState } from 'react'
import type { GenerateResult } from '../core/generate'

type Urls = {
  source: string
  tab16: string
  tab32: string
  apple: string
  maskable: string
}

function objectUrl(bytes: Uint8Array, type: string): string {
  return URL.createObjectURL(new Blob([bytes as BlobPart], { type }))
}

function buildUrls(result: GenerateResult): Urls {
  const file = (name: string) => result.files.find((entry) => entry.name === name)
  const png = (name: string) => objectUrl((file(name) as { bytes: Uint8Array }).bytes, 'image/png')
  return {
    source: objectUrl((file('favicon.svg') as { bytes: Uint8Array }).bytes, 'image/svg+xml'),
    tab16: objectUrl(result.icoFrames[0].png, 'image/png'),
    tab32: objectUrl(result.icoFrames[1].png, 'image/png'),
    apple: png('apple-touch-icon.png'),
    maskable: png('icon-maskable-512.png'),
  }
}

type Props = { result: GenerateResult }

/** How the icons look where people will meet them. Images are the generated files themselves. */
export function Previews({ result }: Props) {
  const [urls, setUrls] = useState<Urls | null>(null)

  useEffect(() => {
    const next = buildUrls(result)
    setUrls(next)
    return () => {
      for (const url of Object.values(next)) URL.revokeObjectURL(url)
    }
  }, [result])

  if (!urls) return null
  const title = result.resolved.name

  return (
    <div className="previews">
      <figure className="preview wide">
        <figcaption>Browser tab</figcaption>
        <div className="tabs">
          {(['light', 'dark'] as const).map((scheme) => (
            <div key={scheme} className={`tab-strip ${scheme}`}>
              <div className="tab">
                {/* The 16 px frame at its real size, then the 32 px frame as a high-density screen shows it. */}
                <img src={urls.tab16} width={16} height={16} alt="" />
                <img src={urls.tab32} width={16} height={16} alt="" />
                <span>{title}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="zoom">
          <img src={urls.tab16} width={96} height={96} alt={`The 16 pixel icon for ${title}, enlarged`} />
          <span>16 px, enlarged</span>
        </div>
      </figure>

      <figure className="preview">
        <figcaption>iPhone home screen</figcaption>
        <img className="mask-squircle" src={urls.apple} width={96} height={96} alt={`Home screen icon for ${title}`} />
      </figure>

      <figure className="preview">
        <figcaption>Android</figcaption>
        <div className="android">
          <div className="android-mask is-circle">
            <img src={urls.maskable} width={96} height={96} alt={`Android icon for ${title}, cropped to a circle`} />
          </div>
          <div className="android-mask is-squircle">
            <img
              src={urls.maskable}
              width={96}
              height={96}
              alt={`Android icon for ${title}, cropped to a rounded square`}
            />
          </div>
        </div>
      </figure>
    </div>
  )
}
