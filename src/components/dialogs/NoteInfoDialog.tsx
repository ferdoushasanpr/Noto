import { useNotoStore } from '../../stores/useNotoStore'
import { formatFullDateTime } from '../../utils/dates'
import { countCharacters, countWords, estimateReadingTimeMinutes } from '../../utils/text'
import { Modal } from '../common/Modal'

export function NoteInfoDialog() {
  const open = useNotoStore((s) => s.noteInfoOpen)
  const setOpen = useNotoStore((s) => s.setNoteInfoOpen)
  const selectedNoteId = useNotoStore((s) => s.selectedNoteId)
  const notes = useNotoStore((s) => s.notes)
  const notebooks = useNotoStore((s) => s.notebooks)

  const note = notes.find((n) => n.id === selectedNoteId) ?? null
  if (!open || !note) return null

  const nb = notebooks.find((n) => n.id === note.notebook_id)
  const words = countWords(note.content_text)
  const chars = countCharacters(note.content_text)
  const readMins = estimateReadingTimeMinutes(note.content_text)

  const rows = [
    { label: 'Title', value: note.title || 'Untitled Note' },
    { label: 'Notebook', value: nb ? nb.name : 'No Notebook' },
    { label: 'Created', value: formatFullDateTime(note.created_at) },
    { label: 'Last modified', value: formatFullDateTime(note.updated_at) },
    { label: 'Words', value: String(words) },
    { label: 'Characters', value: String(chars) },
    { label: 'Reading time', value: words === 0 ? '—' : `~${readMins} min` },
    { label: 'Tags', value: note.tags.length > 0 ? note.tags.map((t) => `#${t.name}`).join(', ') : 'None' },
    { label: 'Pinned', value: note.is_pinned ? 'Yes' : 'No' },
    { label: 'Note ID', value: note.id },
  ]

  return (
    <Modal
      open={open}
      title="Note Information"
      subtitle="Details and writing statistics"
      onClose={() => setOpen(false)}
      maxWidth="max-w-md"
    >
      <dl className="divide-y" style={{ borderColor: 'var(--color-border)' }}>
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-start justify-between gap-4 py-2.5 text-[13px]"
            style={{ borderColor: 'var(--color-border-subtle)' }}
          >
            <dt className="shrink-0 font-medium" style={{ color: 'var(--color-text-secondary)' }}>
              {row.label}
            </dt>
            <dd
              className="text-right break-all"
              style={{ color: 'var(--color-text-primary)' }}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </Modal>
  )
}
