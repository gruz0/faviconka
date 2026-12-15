import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { createRasterizer } from './rasterize'

export const rasterize = await createRasterizer(
  readFileSync(new URL('../../node_modules/@resvg/resvg-wasm/index_bg.wasm', import.meta.url)),
)

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

export function isPng(bytes: Uint8Array): boolean {
  return SIGNATURE.every((byte, index) => bytes[index] === byte)
}

export type DecodedPng = {
  width: number
  height: number
  pixel: (x: number, y: number) => [number, number, number, number]
}

/** Decodes an 8-bit RGBA, non-interlaced PNG, which is what resvg writes. */
export function decodePng(bytes: Uint8Array): DecodedPng {
  if (!isPng(bytes)) throw new Error('not a PNG')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let width = 0
  let height = 0
  const data: Uint8Array[] = []
  for (let offset = 8; offset < bytes.length; ) {
    const length = view.getUint32(offset)
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8))
    const body = bytes.subarray(offset + 8, offset + 8 + length)
    if (type === 'IHDR') {
      width = view.getUint32(offset + 8)
      height = view.getUint32(offset + 12)
      if (bytes[offset + 16] !== 8 || bytes[offset + 17] !== 6 || bytes[offset + 20] !== 0) {
        throw new Error('only 8-bit RGBA, non-interlaced PNGs are supported')
      }
    }
    if (type === 'IDAT') data.push(body)
    offset += 12 + length
  }

  const raw = inflateSync(Buffer.concat(data))
  const stride = width * 4
  const pixels = new Uint8Array(stride * height)
  for (let row = 0; row < height; row += 1) {
    const filter = raw[row * (stride + 1)]
    const line = raw.subarray(row * (stride + 1) + 1, (row + 1) * (stride + 1))
    for (let i = 0; i < stride; i += 1) {
      const left = i >= 4 ? pixels[row * stride + i - 4] : 0
      const up = row > 0 ? pixels[(row - 1) * stride + i] : 0
      const upLeft = row > 0 && i >= 4 ? pixels[(row - 1) * stride + i - 4] : 0
      let predictor = 0
      if (filter === 1) predictor = left
      else if (filter === 2) predictor = up
      else if (filter === 3) predictor = (left + up) >> 1
      else if (filter === 4) {
        const estimate = left + up - upLeft
        const distances = [Math.abs(estimate - left), Math.abs(estimate - up), Math.abs(estimate - upLeft)]
        predictor = [left, up, upLeft][distances.indexOf(Math.min(...distances))]
      }
      pixels[row * stride + i] = (line[i] + predictor) & 0xff
    }
  }

  return {
    width,
    height,
    pixel: (x, y) => {
      const at = (y * width + x) * 4
      return [pixels[at], pixels[at + 1], pixels[at + 2], pixels[at + 3]]
    },
  }
}
