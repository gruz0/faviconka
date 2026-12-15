import { useDeferredValue, useMemo, useState } from 'react'
import { trackEvent } from './analytics'
import { Dropzone } from './components/dropzone'
import { FileList } from './components/file-list'
import { OptionsPanel } from './components/options-panel'
import { Previews } from './components/previews'
import { SiteFooter } from './components/site-footer'
import { SnippetBox } from './components/snippet-box'
import { type GeneratedFile, generate } from './core/generate'
import { inspectSvg } from './core/svg'
import { useRasterizer } from './hooks/use-rasterizer'
import { downloadBytes, slugify } from './lib/download'
import { type FormState, INITIAL_FORM, toGenerateOptions } from './lib/form'
import { SAMPLE_SVG } from './lib/sample'
import { zipFiles } from './lib/zip'

type Source = { svg: string; fileName: string }

export default function App() {
  const { rasterizer, error: rendererError } = useRasterizer()
  const [source, setSource] = useState<Source | null>(null)
  const [pasted, setPasted] = useState('')
  const [form, setForm] = useState<FormState>(INITIAL_FORM)
  const [problem, setProblem] = useState<string | null>(null)
  const deferredForm = useDeferredValue(form)

  const outcome = useMemo(() => {
    if (!rasterizer || !source) return null
    try {
      return { result: generate(source.svg, toGenerateOptions(deferredForm), rasterizer) }
    } catch (error) {
      return { error: error instanceof Error ? error.message : 'The icons could not be generated.' }
    }
  }, [rasterizer, source, deferredForm])

  function loadSvg(svg: string, fileName: string) {
    try {
      inspectSvg(svg)
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'That SVG could not be read.')
      return
    }
    setProblem(null)
    setSource({ svg, fileName })
    trackEvent('icons_generated')
  }

  function reset() {
    setSource(null)
    setProblem(null)
    setForm(INITIAL_FORM)
  }

  const result = outcome && 'result' in outcome ? outcome.result : null
  const failure = problem ?? (outcome && 'error' in outcome ? outcome.error : null)

  function downloadFile(file: GeneratedFile) {
    downloadBytes(file.name, file.bytes, file.mime)
    trackEvent('file_downloaded')
  }

  function downloadZip() {
    if (!result) return
    downloadBytes(`${slugify(result.resolved.name)}-favicons.zip`, zipFiles(result.files), 'application/zip')
    trackEvent('zip_downloaded')
  }

  return (
    <>
      <main className="page">
        <header className="hero">
          <h1>Faviconka</h1>
          <p>
            Drop one SVG. Get <code>favicon.ico</code>, the iPhone and Android icons, a web app manifest and the HTML
            tags to paste. It all runs in your browser and your file is never uploaded.
          </p>
        </header>

        {rendererError ? (
          <p className="alert" role="alert">
            The image renderer did not load: {rendererError} Reload the page to try again.
          </p>
        ) : null}

        <section className="panel" aria-labelledby="source-heading">
          <h2 id="source-heading">1. Your SVG</h2>
          {source ? (
            <div className="source-row">
              <p className="file-chip">
                {source.fileName}
                <button type="button" className="link-button" onClick={reset}>
                  Start over
                </button>
              </p>
              <Dropzone
                compact
                title="Choose another SVG"
                hint="drop it here or click"
                onSvg={loadSvg}
                onError={setProblem}
              />
            </div>
          ) : (
            <>
              <Dropzone onSvg={loadSvg} onError={setProblem} />
              <div className="source-alt">
                <button type="button" className="button secondary" onClick={() => loadSvg(SAMPLE_SVG, 'sample.svg')}>
                  Try a sample icon
                </button>
                <details>
                  <summary>Paste SVG code instead</summary>
                  <label className="visually-hidden" htmlFor="pasted-svg">
                    SVG code
                  </label>
                  <textarea
                    id="pasted-svg"
                    rows={6}
                    value={pasted}
                    placeholder="<svg viewBox=…"
                    spellCheck={false}
                    onChange={(event) => setPasted(event.target.value)}
                  />
                  <button
                    type="button"
                    className="button secondary"
                    disabled={!pasted.trim()}
                    onClick={() => loadSvg(pasted, 'pasted.svg')}
                  >
                    Use this code
                  </button>
                </details>
              </div>
            </>
          )}
          {failure ? (
            <p className="alert" role="alert">
              {failure}
            </p>
          ) : null}
          {source && !rasterizer && !rendererError ? <p className="status">Loading the renderer…</p> : null}
        </section>

        {source ? (
          <OptionsPanel
            form={form}
            resolved={result?.resolved ?? null}
            onChange={(patch) => setForm((current) => ({ ...current, ...patch }))}
            onError={setProblem}
          />
        ) : null}

        {result ? (
          <>
            {result.warnings.length > 0 ? (
              <ul className="alert warnings" role="status">
                {result.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            ) : null}

            <section className="panel" aria-labelledby="preview-heading">
              <h2 id="preview-heading">2. How it looks</h2>
              <Previews result={result} />
            </section>

            <section className="panel" aria-labelledby="files-heading">
              <div className="section-head">
                <h2 id="files-heading">3. Your files</h2>
                <button type="button" className="button" onClick={downloadZip}>
                  Download all (.zip)
                </button>
              </div>
              <p className="hint">Unpack them into the folder your site serves as is, such as the public folder.</p>
              <FileList files={result.files} onDownload={downloadFile} />
            </section>

            <section className="panel" aria-labelledby="snippet-heading">
              <h2 id="snippet-heading">4. Paste into your {'<head>'}</h2>
              <SnippetBox snippet={result.snippet} onCopied={() => trackEvent('snippet_copied')} />
            </section>
          </>
        ) : null}
      </main>
      <SiteFooter />
    </>
  )
}
