import { useId } from 'react'
import type { GenerateResult } from '../core/generate'
import type { BaseMode, FormState } from '../lib/form'
import { Dropzone } from './dropzone'

type Props = {
  form: FormState
  resolved: GenerateResult['resolved'] | null
  onChange: (patch: Partial<FormState>) => void
  onError: (message: string) => void
}

export function OptionsPanel({ form, resolved, onChange, onError }: Props) {
  const id = useId()
  const field = (name: string) => `${id}-${name}`

  return (
    <details className="panel options">
      <summary>Options</summary>
      <div className="options-grid">
        <div className="field">
          <label htmlFor={field('name')}>App name</label>
          <input
            id={field('name')}
            value={form.name}
            placeholder={resolved ? `Auto: ${resolved.name}` : 'Taken from the SVG title'}
            onChange={(event) => onChange({ name: event.target.value })}
          />
          <p className="hint">Goes in the manifest.</p>
        </div>

        <div className="field">
          <label htmlFor={field('tile')}>Tile colour</label>
          <input
            id={field('tile')}
            value={form.tileColor}
            placeholder={resolved ? `Auto: ${resolved.tileColor}` : 'Taken from the first filled rect'}
            spellCheck={false}
            onChange={(event) => onChange({ tileColor: event.target.value })}
          />
          <p className="hint">Behind the iPhone and Android icons. A hex colour such as #171717.</p>
        </div>

        <div className="field">
          <label htmlFor={field('theme')}>Theme colour</label>
          <input
            id={field('theme')}
            value={form.themeColor}
            placeholder={resolved ? `Auto: ${resolved.themeColor}` : 'Same as the tile colour'}
            spellCheck={false}
            onChange={(event) => onChange({ themeColor: event.target.value })}
          />
          <label className="check">
            <input
              type="checkbox"
              checked={form.themeColorMeta}
              onChange={(event) => onChange({ themeColorMeta: event.target.checked })}
            />
            Add a theme-color meta tag to the HTML
          </label>
        </div>

        <div className="field">
          <label htmlFor={field('maskable')}>
            Android icon padding: artwork fills <output>{Math.round(form.maskableScale * 100)}%</output>
          </label>
          <input
            id={field('maskable')}
            type="range"
            min="0.5"
            max="1"
            step="0.05"
            value={form.maskableScale}
            onChange={(event) => onChange({ maskableScale: Number(event.target.value) })}
          />
          <p className="hint">Android crops this icon to a circle or a rounded square. 80% keeps the artwork safe.</p>
        </div>

        <div className="field">
          <label htmlFor={field('apple')}>
            iPhone icon padding: artwork fills <output>{Math.round(form.appleScale * 100)}%</output>
          </label>
          <input
            id={field('apple')}
            type="range"
            min="0.5"
            max="1"
            step="0.05"
            value={form.appleScale}
            onChange={(event) => onChange({ appleScale: Number(event.target.value) })}
          />
          <p className="hint">100% fills the square. iOS rounds the corners itself.</p>
        </div>

        <div className="field">
          <label htmlFor={field('base')}>Where the files are served</label>
          <select
            id={field('base')}
            value={form.baseMode}
            onChange={(event) => onChange({ baseMode: event.target.value as BaseMode })}
          >
            <option value="root">Site root (/)</option>
            <option value="vite">Vite index.html (%BASE_URL%)</option>
            <option value="custom">Another folder</option>
          </select>
          {form.baseMode === 'custom' ? (
            <input
              aria-label="Folder the files are served from"
              value={form.customBase}
              placeholder="/my-app/"
              spellCheck={false}
              onChange={(event) => onChange({ customBase: event.target.value })}
            />
          ) : null}
          <label className="check">
            <input
              type="checkbox"
              checked={form.manifest}
              onChange={(event) => onChange({ manifest: event.target.checked })}
            />
            Include a web app manifest
          </label>
        </div>

        <div className="field wide">
          <span className="field-label">Simpler icon for 16 px (optional)</span>
          {form.smallSvg ? (
            <p className="file-chip">
              {form.smallSvgName}
              <button
                type="button"
                className="link-button"
                onClick={() => onChange({ smallSvg: null, smallSvgName: null })}
              >
                Remove
              </button>
            </p>
          ) : (
            <Dropzone
              compact
              title="Drop a second SVG"
              hint="used only for the 16 px frame in favicon.ico"
              onError={onError}
              onSvg={(svg, fileName) => onChange({ smallSvg: svg, smallSvgName: fileName })}
            />
          )}
          <p className="hint">Fine detail disappears at 16 px. A bolder, simpler version of your icon survives it.</p>
        </div>
      </div>
    </details>
  )
}
