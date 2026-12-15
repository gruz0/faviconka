export type IconFrame = {
  /** Width and height in pixels, at most 256. */
  size: number
  png: Uint8Array
}

const HEADER_SIZE = 6
const ENTRY_SIZE = 16

/** Packs PNG frames into an `.ico`. Every browser reads PNG-compressed frames. */
export function createIco(frames: IconFrame[]): Uint8Array {
  if (frames.length === 0) throw new Error('An .ico needs at least one frame.')

  const directorySize = HEADER_SIZE + ENTRY_SIZE * frames.length
  const total = directorySize + frames.reduce((sum, frame) => sum + frame.png.length, 0)
  const bytes = new Uint8Array(total)
  const view = new DataView(bytes.buffer)

  view.setUint16(0, 0, true) // reserved
  view.setUint16(2, 1, true) // type: icon
  view.setUint16(4, frames.length, true)

  let offset = directorySize
  frames.forEach(({ size, png }, index) => {
    if (size < 1 || size > 256) throw new Error(`An .ico frame cannot be ${size}px.`)
    const entry = HEADER_SIZE + index * ENTRY_SIZE
    // 0 means 256 in an icon directory.
    view.setUint8(entry, size === 256 ? 0 : size)
    view.setUint8(entry + 1, size === 256 ? 0 : size)
    view.setUint8(entry + 2, 0) // palette size
    view.setUint8(entry + 3, 0)
    view.setUint16(entry + 4, 1, true) // colour planes
    view.setUint16(entry + 6, 32, true) // bits per pixel
    view.setUint32(entry + 8, png.length, true)
    view.setUint32(entry + 12, offset, true)
    bytes.set(png, offset)
    offset += png.length
  })

  return bytes
}
