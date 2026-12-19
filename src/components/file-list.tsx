import type { GeneratedFile } from '../core/generate'
import { formatBytes } from '../lib/download'

type Props = {
  files: GeneratedFile[]
  onDownload: (file: GeneratedFile) => void
}

export function FileList({ files, onDownload }: Props) {
  return (
    <ul className="files">
      {files.map((file) => (
        <li key={file.name}>
          <div>
            <code>{file.name}</code>
            <span className="size">{formatBytes(file.bytes.length)}</span>
            <p>{file.purpose}</p>
          </div>
          <button
            type="button"
            className="button secondary"
            aria-label={`Download ${file.name}`}
            onClick={() => onDownload(file)}
          >
            Download
          </button>
        </li>
      ))}
    </ul>
  )
}
