import { FileCode, FileText, FileType, Printer } from 'lucide-react'
import type { ExportFormat } from '../../../shared/types'
import { useNotoStore } from '../../stores/useNotoStore'
import { Modal } from '../common/Modal'

const FORMATS: Array<{
  format: ExportFormat
  label: string
  ext: string
  desc: string
  icon: typeof FileText
}> = [
  {
    format: 'md',
    label: 'Markdown',
    ext: '.md',
    desc: 'Great for Git, docs, and portable plain-text editing.',
    icon: FileText,
  },
  {
    format: 'pdf',
    label: 'PDF Document',
    ext: '.pdf',
    desc: 'Print-ready formatted document with embedded images.',
    icon: Printer,
  },
  {
    format: 'html',
    label: 'HTML Webpage',
    ext: '.html',
    desc: 'Styled standalone HTML file viewable in any browser.',
    icon: FileCode,
  },
  {
    format: 'txt',
    label: 'Plain Text',
    ext: '.txt',
    desc: 'Clean unformatted text without markup.',
    icon: FileType,
  },
]

export function ExportDialog() {
  const open = useNotoStore((s) => s.exportDialogOpen)
  const setOpen = useNotoStore((s) => s.setExportDialogOpen)
  const selectedNoteId = useNotoStore((s) => s.selectedNoteId)
  const exportNote = useNotoStore((s) => s.exportNote)

  if (!open || !selectedNoteId) return null

  const handleExport = async (format: ExportFormat) => {
    setOpen(false)
    await exportNote(selectedNoteId, format)
  }

  return (
    <Modal
      open={open}
      title="Export Note"
      subtitle="Choose a format and pick where to save the file."
      onClose={() => setOpen(false)}
      maxWidth="max-w-md"
    >
      <div className="space-y-2">
        {FORMATS.map(({ format, label, ext, desc, icon: Icon }) => (
          <button
            key={format}
            type="button"
            onClick={() => void handleExport(format)}
            className="flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors hover:bg-[var(--color-hover)]"
            style={{ borderColor: 'var(--color-border)' }}
          >
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{
                backgroundColor: 'var(--color-card-bg)',
                color: 'var(--color-text-primary)',
              }}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span
                  className="text-sm font-semibold"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  {label}
                </span>
                <span
                  className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                  style={{
                    backgroundColor: 'var(--color-card-bg)',
                    color: 'var(--color-text-secondary)',
                  }}
                >
                  {ext}
                </span>
              </div>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                {desc}
              </p>
            </div>
          </button>
        ))}
      </div>
    </Modal>
  )
}
