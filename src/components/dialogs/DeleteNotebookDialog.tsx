import { useNotoStore } from '../../stores/useNotoStore'
import { Modal } from '../common/Modal'

export function DeleteNotebookDialog() {
  const target = useNotoStore((s) => s.deleteNotebookTarget)
  const setTarget = useNotoStore((s) => s.setDeleteNotebookTarget)
  const deleteNotebook = useNotoStore((s) => s.deleteNotebook)

  if (!target) return null

  const close = () => setTarget(null)

  const handleMoveAndDelete = async () => {
    const id = target.id
    close()
    await deleteNotebook(id)
  }

  return (
    <Modal
      open={true}
      title={`Delete "${target.name}"?`}
      onClose={close}
      maxWidth="max-w-sm"
    >
      <p className="text-sm leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
        What should happen to the{' '}
        <strong style={{ color: 'var(--color-text-primary)' }}>
          {target.note_count} note{target.note_count === 1 ? '' : 's'}
        </strong>{' '}
        inside this notebook? Noto never deletes notes automatically when removing a notebook.
      </p>

      <div className="mt-5 flex flex-col gap-2">
        <button
          type="button"
          onClick={handleMoveAndDelete}
          className="w-full rounded-lg px-3.5 py-2 text-sm font-semibold transition-opacity hover:opacity-90"
          style={{
            backgroundColor: 'var(--color-danger)',
            color: '#FFFFFF',
          }}
        >
          Move notes to No Notebook &amp; delete
        </button>
        <button
          type="button"
          onClick={close}
          className="w-full rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors hover:bg-[var(--color-hover)]"
          style={{
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-primary)',
          }}
        >
          Cancel deletion
        </button>
      </div>
    </Modal>
  )
}
