import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useNotoStore } from '../../stores/useNotoStore'

export function ToastContainer() {
  const toasts = useNotoStore((s) => s.toasts)
  const dismiss = useNotoStore((s) => s.dismissToast)

  if (toasts.length === 0) return null

  return (
    <div className="pointer-events-none fixed right-5 bottom-12 z-[70] flex flex-col gap-2">
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? AlertCircle
              : Info
        const iconColor =
          toast.type === 'success'
            ? 'var(--color-success)'
            : toast.type === 'error'
              ? 'var(--color-danger)'
              : 'var(--color-accent)'

        return (
          <div
            key={toast.id}
            className="animate-fade-in pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-[13px]"
            style={{
              backgroundColor: 'var(--color-popover)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text-primary)',
              boxShadow: 'var(--shadow-popover)',
            }}
          >
            <Icon className="h-4 w-4 shrink-0" style={{ color: iconColor }} />
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 transition-colors hover:bg-[var(--color-hover)]"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
