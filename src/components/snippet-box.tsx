import { useState } from 'react'

type Props = {
  snippet: string
  onCopied: () => void
}

export function SnippetBox({ snippet, onCopied }: Props) {
  const [attempt, setAttempt] = useState<{ text: string; ok: boolean } | null>(null)
  // The result of a copy says nothing about tags that have changed since.
  const current = attempt?.text === snippet ? attempt : null

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet)
      setAttempt({ text: snippet, ok: true })
      onCopied()
    } catch {
      // Clipboard access can be blocked; the text stays selectable.
      setAttempt({ text: snippet, ok: false })
    }
  }

  return (
    <div className="snippet">
      <pre>
        <code>{snippet}</code>
      </pre>
      <div className="snippet-actions">
        <button type="button" className="button secondary" onClick={copy}>
          Copy tags
        </button>
        <span role="status" className="status">
          {current ? (current.ok ? 'Copied' : 'Could not copy. Select the text and copy it.') : ''}
        </span>
      </div>
    </div>
  )
}
