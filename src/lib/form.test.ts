import { describe, expect, it } from 'vitest'
import { INITIAL_FORM, toGenerateOptions } from './form'

describe('toGenerateOptions', () => {
  it('passes on colours it can read and drops the ones it cannot', () => {
    const options = toGenerateOptions({ ...INITIAL_FORM, tileColor: ' #ABC ', themeColor: 'zzz' })
    expect(options.tileColor).toBe('#aabbcc')
    expect(options.themeColor).toBe('')
  })
})
