import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { trackEvent } from './analytics'
import { Dropzone } from './components/dropzone'
import { FileList } from './components/file-list'
import { OptionsPanel } from './components/options-panel'
import { Previews } from './components/previews'
import { SiteFooter } from './components/site-footer'
import { SnippetBox } from './components/snippet-box'
import { type GeneratedFile, generate } from './core/generate'
import { useRasterizer } from './hooks/use-rasterizer'
import { downloadBytes, slugify } from './lib/download'
import { type FormState, INITIAL_FORM, toGenerateOptions } from './lib/form'
import { SAMPLE_SVG } from './lib/sample'
import { svgProblem } from './lib/svg-problem'
import { zipFiles } from './lib/zip'

type Source = { svg: string; fileName: string }

export default function App() {
  const { rasterizer, error: rendererError } = useRasterizer()
  const [source, setSource] = useState<Source | null>(null)
  const [pasted, setPasted] = useState('')
  const [form, setForm] = useState<FormState>(INITIAL_FORM)
  const [problem, setProblem] = useState<string | null>(null)
  const [cleared, setCleared] = useState<{ source: Source; form: FormState } | null>(null)
  const sourceHeading = useRef<HTMLHeadingElement>(null)
  const undoButton = useRef<HTMLButtonElement>(null)
  const deferredForm = useDeferredValue(form)

  const outcome = useMemo(() => {
    if (!rasterizer || !source) return null
    try {
      return { result: generate(source.svg, toGenerateOptions(deferredForm), rasterizer) }
    } catch {
      // An SVG chosen before the renderer was ready has not been test-drawn yet.
      return {
        error: svgProblem(source.svg, rasterizer) ?? 'The icons could not be made. Reload the page and try again.',
      }
    }
  }, [rasterizer, source, deferredForm])

  // A file dropped beside a dropzone would otherwise replace the app with that file.
  useEffect(() => {
    function refuseStrayFile(event: DragEvent) {
      if (event.defaultPrevented || !event.dataTransfer?.types.includes('Files')) return
      event.preventDefault()
      event.dataTransfer.dropEffect = 'none'
    }
    window.addEventListener('dragover', refuseStrayFile)
    window.addEventListener('drop', refuseStrayFile)
    return () => {
      window.removeEventListener('dragover', refuseStrayFile)
      window.removeEventListener('drop', refuseStrayFile)
    }
  }, [])

  const checkSvg = (svg: string) => svgProblem(svg, rasterizer)

  function loadSvg(svg: string, fileName: string) {
    const found = checkSvg(svg)
    if (found) {
      setProblem(found)
      return
    }
    const wasEmpty = !source
    flushSync(() => {
      setProblem(null)
      setCleared(null)
      setSource({ svg, fileName })
    })
    // The controls that loaded the first file go away with the empty state.
    if (wasEmpty) sourceHeading.current?.focus()
    trackEvent('icons_generated')
  }

  function reset() {
    flushSync(() => {
      if (source) setCleared({ source, form })
      setSource(null)
      setProblem(null)
      setForm(INITIAL_FORM)
    })
    undoButton.current?.focus()
  }

  function undoReset() {
    if (!cleared) return
    flushSync(() => {
      setSource(cleared.source)
      setForm(cleared.form)
      setProblem(null)
      setCleared(null)
    })
    sourceHeading.current?.focus()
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
            The image renderer did not load, so no icons can be made. Check your connection and reload the page.
          </p>
        ) : null}

        <section className="panel" aria-labelledby="source-heading">
          <h2 id="source-heading" ref={sourceHeading} tabIndex={-1}>
            1. Your SVG
          </h2>
          {/* Always in the page, so that what appears further down is announced. */}
          <p className="visually-hidden" role="status">
            {source && result ? [`Icons ready for ${source.fileName}.`, ...result.warnings].join(' ') : ''}
          </p>
          {source ? (
            <div className="source-row">
              <p className="file-chip">
                <span>{source.fileName}</span>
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
              {cleared ? (
                <div className="source-row cleared">
                  <p className="file-chip">
                    <span>Cleared {cleared.source.fileName} and your options.</span>
                    <button ref={undoButton} type="button" className="link-button" onClick={undoReset}>
                      Undo
                    </button>
                  </p>
                </div>
              ) : null}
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
            checkSvg={checkSvg}
          />
        ) : null}

        {result ? (
          <>
            {result.warnings.length > 0 ? (
              <ul className="alert warnings">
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
