import { useNotoStore } from '../../stores/useNotoStore'
import { Modal } from './Modal'

export function ConfirmDialog() {
  const confirm = useNotoStore((s) => s.confirmDialog)
  const closeConfirm = useNotoStore((s) => s.closeConfirm)

  if (!confirm) return null

  const handleConfirm = async () => {
    const fn = confirm.onConfirm
    closeConfirm()
    await fn()
  }

  return (
    <Modal open={true} title={confirm.title} onClose={closeConfirm} maxWidth="max-w-sm">
      <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
        {confirm.message}
      </p>
      <div className="mt-5 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={closeConfirm}
          className="rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-[var(--color-hover)]"
          style={{
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-primary)',
          }}
        >
          {confirm.cancelLabel ?? 'Cancel'}
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          className="rounded-lg px-3.5 py-1.5 text-sm font-medium transition-opacity hover:opacity-90"
          style={{
            backgroundColor: confirm.danger ? 'var(--color-danger)' : 'var(--color-accent)',
            color: confirm.danger ? '#FFFFFF' : 'var(--color-accent-contrast)',
          }}
        >
          {confirm.confirmLabel ?? 'Confirm'}
        </button>
      </div>
    </Modal>
  )
}
