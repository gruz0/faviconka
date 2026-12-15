import { type InitInput, initWasm, Resvg } from '@resvg/resvg-wasm'

/** Renders an SVG to a PNG that is `size` pixels wide. */
export type Rasterizer = (svg: string, size: number) => Uint8Array

let initialization: Promise<void> | null = null

/**
 * Starts resvg once. The `.wasm` comes from the caller because a browser fetches it
 * from a URL and Bun reads it from disk.
 */
export async function createRasterizer(wasm: Promise<InitInput> | InitInput): Promise<Rasterizer> {
  initialization ??= initWasm(wasm)
  try {
    await initialization
  } catch (error) {
    // A failed start must not stay cached, or every later call would fail with it.
    initialization = null
    throw error
  }
  return (svg, size) => new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng()
}
