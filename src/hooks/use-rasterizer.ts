import wasmUrl from '@resvg/resvg-wasm/index_bg.wasm?url'
import { useEffect, useState } from 'react'
import { createRasterizer, type Rasterizer } from '../core/rasterize'

type State = { rasterizer: Rasterizer | null; error: string | null }

/** Loads the SVG renderer once. Until it is ready `rasterizer` is null. */
export function useRasterizer(): State {
  const [state, setState] = useState<State>({ rasterizer: null, error: null })

  useEffect(() => {
    let cancelled = false
    createRasterizer(fetch(wasmUrl)).then(
      (rasterizer) => {
        if (!cancelled) setState({ rasterizer, error: null })
      },
      (error: unknown) => {
        if (!cancelled)
          setState({ rasterizer: null, error: error instanceof Error ? error.message : 'The renderer did not load.' })
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  return state
}
