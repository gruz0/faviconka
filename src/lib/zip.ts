import { zipSync } from 'fflate'
import type { GeneratedFile } from '../core/generate'

/** Every file in one archive, flat, so it unpacks straight into a `public/` folder. */
export function zipFiles(files: GeneratedFile[]): Uint8Array {
  const entries: Record<string, Uint8Array> = {}
  for (const file of files) entries[file.name] = file.bytes
  // PNGs and the .ico are already compressed; level 6 only helps the SVG and the manifest.
  return zipSync(entries, { level: 6 })
}
