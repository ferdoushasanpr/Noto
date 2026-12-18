import type { IpcResponse, NotoAPI } from '../../shared/types'

export function unwrap<T>(res: IpcResponse<T>): T {
  if (!res.ok) {
    throw new Error(res.error || 'Operation failed.')
  }
  return res.data
}

export function getApi(): NotoAPI {
  if (!window.noto) {
    throw new Error('Noto desktop bridge is unavailable. Please launch inside Electron.')
  }
  return window.noto
}
