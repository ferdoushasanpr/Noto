import { ExternalLink, FileText, Link2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNotoStore } from '../../stores/useNotoStore'
import { Modal } from '../common/Modal'

interface LinkDialogProps {
  open: boolean
  initialUrl: string
  onClose: () => void
  onSubmit: (url: string) => void
  onRemove?: () => void
}

function LinkDialogForm({
  initialUrl,
  onClose,
  onSubmit,
  onRemove,
}: Omit<LinkDialogProps, 'open'>) {
  const notes = useNotoStore((s) => s.notes)
  const [tab, setTab] = useState<'external' | 'note'>(
    initialUrl.startsWith('noto://note/') ? 'note' : 'external'
  )
  const [url, setUrl] = useState(initialUrl)
  const [noteQuery, setNoteQuery] = useState('')

  const filteredNotes = notes.filter(
    (n) => !n.is_deleted && n.title.toLowerCase().includes(noteQuery.trim().toLowerCase())
  )

  const handleExternalSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = url.trim()
    if (!trimmed) return
    const normalized =
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('mailto:') ||
      trimmed.startsWith('noto://note/')
        ? trimmed
        : `https://${trimmed}`
    onSubmit(normalized)
    onClose()
  }

  return (
    <>
      <div
        className="mb-4 flex rounded-lg p-1"
        style={{ backgroundColor: 'var(--color-card-bg)' }}
      >
        <button
          type="button"
          onClick={() => setTab('external')}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors"
          style={{
            backgroundColor: tab === 'external' ? 'var(--color-popover)' : 'transparent',
            color: tab === 'external' ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
          }}
        >
          <ExternalLink className="h-3.5 w-3.5" />
          External URL
        </button>
        <button
          type="button"
          onClick={() => setTab('note')}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors"
          style={{
            backgroundColor: tab === 'note' ? 'var(--color-popover)' : 'transparent',
            color: tab === 'note' ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
          }}
        >
          <FileText className="h-3.5 w-3.5" />
          Internal Note
        </button>
      </div>

      {tab === 'external' ? (
        <form onSubmit={handleExternalSubmit} className="space-y-4">
          <div
            className="flex items-center gap-2 rounded-lg border px-3 py-2 focus-within:border-[var(--color-accent)]"
            style={{
              backgroundColor: 'var(--color-input-bg)',
              borderColor: 'var(--color-border)',
            }}
          >
            <Link2 className="h-4 w-4 shrink-0" style={{ color: 'var(--color-text-muted)' }} />
            <input
              type="text"
              autoFocus
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full bg-transparent text-sm outline-none"
              style={{ color: 'var(--color-text-primary)' }}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              {initialUrl && onRemove && (
                <button
                  type="button"
                  onClick={() => {
                    onRemove()
                    onClose()
                  }}
                  className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--color-danger-soft)]"
                  style={{ color: 'var(--color-danger)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove link
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border px-3.5 py-1.5 text-sm font-medium hover:bg-[var(--color-hover)]"
                style={{
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text-primary)',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!url.trim()}
                className="rounded-lg px-3.5 py-1.5 text-sm font-semibold hover:opacity-90 disabled:opacity-45"
                style={{
                  backgroundColor: 'var(--color-accent)',
                  color: 'var(--color-accent-contrast)',
                }}
              >
                Apply
              </button>
            </div>
          </div>
        </form>
      ) : (
        <div className="space-y-3">
          <input
            type="text"
            autoFocus
            value={noteQuery}
            onChange={(e) => setNoteQuery(e.target.value)}
            placeholder="Search notes to link..."
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
            style={{
              backgroundColor: 'var(--color-input-bg)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text-primary)',
            }}
          />
          <div className="max-h-56 space-y-0.5 overflow-y-auto">
            {filteredNotes.length === 0 ? (
              <p className="py-6 text-center text-xs" style={{ color: 'var(--color-text-muted)' }}>
                No matching notes
              </p>
            ) : (
              filteredNotes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    onSubmit(`noto://note/${n.id}`)
                    onClose()
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--color-hover)]"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  <FileText className="h-4 w-4 shrink-0" style={{ color: 'var(--color-text-secondary)' }} />
                  <span className="truncate">{n.title || 'Untitled Note'}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </>
  )
}

export function LinkDialog({ open, initialUrl, onClose, onSubmit, onRemove }: LinkDialogProps) {
  return (
    <Modal
      open={open}
      title="Insert Link"
      subtitle="Link to a webpage or another note inside Noto."
      onClose={onClose}
      maxWidth="max-w-md"
    >
      {open && (
        <LinkDialogForm
          key={initialUrl}
          initialUrl={initialUrl}
          onClose={onClose}
          onSubmit={onSubmit}
          onRemove={onRemove}
        />
      )}
    </Modal>
  )
}
