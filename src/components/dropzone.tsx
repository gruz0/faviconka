import { type DragEvent, useId, useState } from 'react'

const MAX_BYTES = 2 * 1024 * 1024

type Props = {
  onSvg: (svg: string, fileName: string) => void
  onError: (message: string) => void
  title?: string
  hint?: string
  compact?: boolean
}

export function Dropzone({
  onSvg,
  onError,
  title = 'Drop an SVG here',
  hint = 'or click to choose a file',
  compact = false,
}: Props) {
  const [dragging, setDragging] = useState(false)
  const inputId = useId()

  async function readFile(file: File | undefined) {
    if (!file) return
    if (!/\.svg$/i.test(file.name) && file.type !== 'image/svg+xml') {
      onError(`"${file.name}" is not an SVG. Choose a file that ends in .svg.`)
      return
    }
    if (file.size > MAX_BYTES) {
      onError('That file is over 2 MB. A favicon SVG should be a few kilobytes.')
      return
    }
    onSvg(await file.text(), file.name)
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setDragging(false)
    void readFile(event.dataTransfer.files[0])
  }

  return (
    <label
      htmlFor={inputId}
      className={`dropzone${dragging ? ' is-dragging' : ''}${compact ? ' is-compact' : ''}`}
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(event) => {
        // Moving over the text inside the zone is not leaving it.
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
      }}
      onDrop={onDrop}
    >
      <input
        id={inputId}
        type="file"
        accept=".svg,image/svg+xml"
        className="visually-hidden"
        onChange={(event) => {
          void readFile(event.target.files?.[0])
          // Choosing the same file again should still fire a change.
          event.target.value = ''
        }}
      />
      <strong>{title}</strong>
      <span>{hint}</span>
    </label>
  )
}
