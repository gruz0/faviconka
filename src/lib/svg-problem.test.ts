import { describe, expect, it } from 'vitest'
import { rasterize } from '../core/test-support'
import { svgProblem } from './svg-problem'

const good = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>'
const truncated = '<svg viewBox="0 0 10 10"><rect width="10" height="10"'

describe('svgProblem', () => {
  it('accepts an SVG that can be drawn', () => {
    expect(svgProblem(good, rasterize)).toBeNull()
  })

  it('says how to recover from an SVG the renderer rejects', () => {
    expect(svgProblem(truncated, rasterize)).toBe(
      'This SVG could not be drawn. Check that the file is complete and valid, then try again.',
    )
  })

  it('keeps the reason when the file cannot be read at all', () => {
    expect(svgProblem('<p>not an icon</p>', rasterize)).toMatch(/no <svg> element/)
    expect(svgProblem('<svg></svg>', null)).toMatch(/needs a viewBox/)
  })
})
