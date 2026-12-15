import { useState } from 'react'

type Props = {
  snippet: string
  onCopied: () => void
}

export function SnippetBox({ snippet, onCopied }: Props) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet)
      setStatus('copied')
      onCopied()
    } catch {
      // Clipboard access can be blocked; the text stays selectable.
      setStatus('failed')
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
          {status === 'copied' ? 'Copied' : status === 'failed' ? 'Could not copy. Select the text and copy it.' : ''}
        </span>
      </div>
    </div>
  )
}
