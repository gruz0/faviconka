import type { Rasterizer } from '../core/rasterize'
import { composeSquare, inspectSvg } from '../core/svg'

/**
 * Why an SVG cannot be used, in words for the person who chose it, or null when it can.
 * With the renderer at hand it is also test-drawn: the renderer's own errors point at
 * positions in the composed SVG and offer no way forward, so they are not shown.
 */
export function svgProblem(svg: string, rasterize: Rasterizer | null): string | null {
  try {
    const info = inspectSvg(svg)
    try {
      rasterize?.(composeSquare(svg, info), 16)
    } catch {
      return 'This SVG could not be drawn. Check that the file is complete and valid, then try again.'
    }
    return null
  } catch (error) {
    return error instanceof Error ? error.message : 'That SVG could not be read.'
  }
}
