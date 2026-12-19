import { useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { normalizeColor } from '../core/color'
import type { GenerateResult } from '../core/generate'
import type { BaseMode, FormState } from '../lib/form'
import { Dropzone } from './dropzone'

type Props = {
  form: FormState
  resolved: GenerateResult['resolved'] | null
  onChange: (patch: Partial<FormState>) => void
  /** Why an SVG cannot be used, or null when it can. */
  checkSvg: (svg: string) => string | null
}

type ColorFieldProps = {
  label: string
  value: string
  placeholder: string
  hint: string
  onChange: (value: string) => void
}

/** A hex colour input that says so beside itself when it cannot read the value. */
function ColorField({ label, value, placeholder, hint, onChange }: ColorFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  // Judged only once the field has been left, so a half-typed colour is not called wrong.
  const [left, setLeft] = useState(false)
  const invalid = left && value.trim() !== '' && !normalizeColor(value)

  return (
    <>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        value={value}
        placeholder={placeholder}
        spellCheck={false}
        aria-invalid={invalid || undefined}
        aria-describedby={hintId}
        onChange={(event) => onChange(event.target.value)}
        onBlur={() => setLeft(true)}
      />
      <p id={hintId} className={invalid ? 'hint is-error' : 'hint'} role="status">
        {invalid ? `Could not read "${value}". Use a hex colour such as #171717.` : hint}
      </p>
    </>
  )
}

export function OptionsPanel({ form, resolved, onChange, checkSvg }: Props) {
  const id = useId()
  const field = (name: string) => `${id}-${name}`
  const [smallProblem, setSmallProblem] = useState<string | null>(null)
  const smallField = useRef<HTMLDivElement>(null)
  const maskablePercent = `${Math.round(form.maskableScale * 100)}%`
  const applePercent = `${Math.round(form.appleScale * 100)}%`

  function acceptSmallSvg(svg: string, fileName: string) {
    const problem = checkSvg(svg)
    setSmallProblem(problem)
    if (!problem) onChange({ smallSvg: svg, smallSvgName: fileName })
  }

  function removeSmallSvg() {
    // The Remove button goes away with the file, so focus moves to what takes its place.
    flushSync(() => onChange({ smallSvg: null, smallSvgName: null }))
    smallField.current?.querySelector('input')?.focus()
  }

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
            aria-describedby={field('name-hint')}
            onChange={(event) => onChange({ name: event.target.value })}
          />
          <p id={field('name-hint')} className="hint">
            Goes in the manifest.
          </p>
        </div>

        <div className="field">
          <ColorField
            label="Tile colour"
            value={form.tileColor}
            placeholder={resolved ? `Auto: ${resolved.tileColor}` : 'Taken from the first filled rect'}
            hint="Behind the iPhone and Android icons. A hex colour such as #171717."
            onChange={(tileColor) => onChange({ tileColor })}
          />
        </div>

        <div className="field">
          <ColorField
            label="Theme colour"
            value={form.themeColor}
            placeholder={resolved ? `Auto: ${resolved.themeColor}` : 'Same as the tile colour'}
            hint="Goes in the manifest. A hex colour such as #171717."
            onChange={(themeColor) => onChange({ themeColor })}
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
            Android artwork size
            <span className="value" aria-hidden="true">
              : {maskablePercent}
            </span>
          </label>
          <input
            id={field('maskable')}
            type="range"
            min="0.5"
            max="1"
            step="0.05"
            value={form.maskableScale}
            aria-valuetext={maskablePercent}
            aria-describedby={field('maskable-hint')}
            onChange={(event) => onChange({ maskableScale: Number(event.target.value) })}
          />
          <p id={field('maskable-hint')} className="hint">
            Android crops this icon to a circle or a rounded square. 80% keeps the artwork safe.
          </p>
        </div>

        <div className="field">
          <label htmlFor={field('apple')}>
            iPhone artwork size
            <span className="value" aria-hidden="true">
              : {applePercent}
            </span>
          </label>
          <input
            id={field('apple')}
            type="range"
            min="0.5"
            max="1"
            step="0.05"
            value={form.appleScale}
            aria-valuetext={applePercent}
            aria-describedby={field('apple-hint')}
            onChange={(event) => onChange({ appleScale: Number(event.target.value) })}
          />
          <p id={field('apple-hint')} className="hint">
            100% fills the square. iOS rounds the corners itself.
          </p>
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

        <div className="field wide" ref={smallField}>
          <span className="field-label">Simpler icon for 16 px (optional)</span>
          {form.smallSvg ? (
            <p className="file-chip">
              <span>{form.smallSvgName}</span>
              <button
                type="button"
                className="link-button"
                aria-label={`Remove ${form.smallSvgName}`}
                onClick={removeSmallSvg}
              >
                Remove
              </button>
            </p>
          ) : (
            <Dropzone
              compact
              title="Drop a second SVG"
              hint="used only for the 16 px frame in favicon.ico"
              onError={setSmallProblem}
              onSvg={acceptSmallSvg}
            />
          )}
          {smallProblem ? (
            <p className="alert" role="alert">
              {smallProblem}
            </p>
          ) : null}
          <p className="hint">Fine detail disappears at 16 px. A bolder, simpler version of your icon survives it.</p>
        </div>
      </div>
    </details>
  )
}
