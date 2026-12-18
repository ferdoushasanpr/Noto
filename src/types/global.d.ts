import type { NotoAPI } from '../../shared/types'

declare global {
  interface Window {
    noto: NotoAPI
  }
}

export {}
