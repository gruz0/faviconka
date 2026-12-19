import { normalizeColor } from '../core/color'
import type { GenerateOptions } from '../core/generate'
import { VITE_BASE_URL } from '../core/snippet'

export type BaseMode = 'root' | 'vite' | 'custom'

export type FormState = {
  name: string
  tileColor: string
  themeColor: string
  maskableScale: number
  appleScale: number
  baseMode: BaseMode
  customBase: string
  manifest: boolean
  themeColorMeta: boolean
  smallSvg: string | null
  smallSvgName: string | null
}

export const INITIAL_FORM: FormState = {
  name: '',
  tileColor: '',
  themeColor: '',
  maskableScale: 0.8,
  appleScale: 1,
  baseMode: 'root',
  customBase: '/',
  manifest: true,
  themeColorMeta: false,
  smallSvg: null,
  smallSvgName: null,
}

export function toGenerateOptions(form: FormState): GenerateOptions {
  const baseUrl = form.baseMode === 'vite' ? VITE_BASE_URL : form.baseMode === 'custom' ? form.customBase : '/'
  return {
    name: form.name,
    // An unreadable colour is reported beside its field, so it is not passed on to be warned about twice.
    tileColor: normalizeColor(form.tileColor) ?? '',
    themeColor: normalizeColor(form.themeColor) ?? '',
    themeColorMeta: form.themeColorMeta,
    maskableScale: form.maskableScale,
    appleScale: form.appleScale,
    smallSvg: form.smallSvg ?? undefined,
    baseUrl,
    manifest: form.manifest,
  }
}
