import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { generate } from '../src/core/generate'
import { createRasterizer } from '../src/core/rasterize'
import { parseCliArgs, USAGE } from './args'

async function readIfExists(file: string): Promise<Uint8Array | null> {
  try {
    return new Uint8Array(await readFile(file))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
}

function same(a: Uint8Array | null, b: Uint8Array): boolean {
  return a !== null && a.length === b.length && a.every((byte, index) => byte === b[index])
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2))
  if (args.help || !args.input) {
    console.log(USAGE)
    process.exit(args.help ? 0 : 1)
  }

  const input = path.resolve(args.input)
  const outDir = path.resolve(args.out ?? path.dirname(input))
  const svg = await readFile(input, 'utf8')
  const smallSvg = args.smallPath ? await readFile(path.resolve(args.smallPath), 'utf8') : undefined

  const wasm = await readFile(fileURLToPath(import.meta.resolve('@resvg/resvg-wasm/index_bg.wasm')))
  const result = generate(svg, { ...args.options, smallSvg }, await createRasterizer(wasm))

  for (const warning of result.warnings) console.error(`warning: ${warning}`)

  const stale: string[] = []
  for (const file of result.files) {
    const target = path.join(outDir, file.name)
    const current = await readIfExists(target)
    const unchanged = same(current, file.bytes)
    if (args.check) {
      if (!unchanged) stale.push(file.name)
      continue
    }
    if (!unchanged) {
      await mkdir(outDir, { recursive: true })
      await writeFile(target, file.bytes)
    }
    const relative = path.relative(process.cwd(), target)
    console.error(`${unchanged ? 'unchanged' : 'wrote    '} ${relative.startsWith('..') ? target : relative}`)
  }

  if (args.check) {
    if (stale.length === 0) {
      console.error(`Favicon files in ${outDir} are up to date.`)
      return
    }
    console.error(`Out of date in ${outDir}: ${stale.join(', ')}`)
    process.exit(1)
  }

  console.log(`\nPaste into <head>:\n\n${result.snippet}`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
