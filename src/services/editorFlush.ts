let flushFn: (() => Promise<void>) | null = null

export function registerEditorFlush(fn: () => Promise<void>): () => void {
  flushFn = fn
  return () => {
    if (flushFn === fn) flushFn = null
  }
}

export async function flushPendingEditorSave(): Promise<void> {
  if (flushFn) {
    await flushFn()
  }
}
