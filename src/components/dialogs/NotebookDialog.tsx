import { useState } from 'react'
import type { Notebook } from '../../../shared/types'
import { useNotoStore } from '../../stores/useNotoStore'
import { TAG_COLORS } from '../../utils/colors'
import { NOTEBOOK_ICONS } from '../../utils/icons'
import { ColorPicker } from '../common/ColorPicker'
import { Modal } from '../common/Modal'

function NotebookDialogForm({
  editingNb,
  onClose,
}: {
  editingNb: Notebook | null
  onClose: () => void
}) {
  const createNotebook = useNotoStore((s) => s.createNotebook)
  const updateNotebook = useNotoStore((s) => s.updateNotebook)

  const [name, setName] = useState(editingNb?.name ?? '')
  const [color, setColor] = useState<string>(editingNb?.color ?? '#F5CF55')
  const [icon, setIcon] = useState<string>(editingNb?.icon ?? 'folder')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) return
    if (editingNb) {
      const res = await updateNotebook(editingNb.id, { name: clean, color, icon })
      if (res) onClose()
    } else {
      const res = await createNotebook(clean, color, icon)
      if (res) onClose()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="nb-name-input"
          className="mb-1.5 block text-xs font-medium"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          Notebook name
        </label>
        <input
          id="nb-name-input"
          type="text"
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Journal, Projects, Reading"
          className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:border-[var(--color-accent)]"
          style={{
            backgroundColor: 'var(--color-input-bg)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-primary)',
          }}
        />
      </div>

      <div>
        <span
          className="mb-2 block text-xs font-medium"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          Color
        </span>
        <ColorPicker
          colors={TAG_COLORS.map((hex) => ({ name: hex, value: hex }))}
          selected={color}
          onChange={(c) => c && setColor(c)}
        />
      </div>

      <div>
        <span
          className="mb-2 block text-xs font-medium"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          Icon
        </span>
        <div className="grid grid-cols-10 gap-1.5">
          {NOTEBOOK_ICONS.map(({ id, label, Icon }) => {
            const active = icon === id
            return (
              <button
                key={id}
                type="button"
                title={label}
                aria-label={label}
                onClick={() => setIcon(id)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border transition-colors"
                style={{
                  borderColor: active ? color : 'transparent',
                  backgroundColor: active ? 'var(--color-card-bg)' : 'transparent',
                  color: active ? color : 'var(--color-text-secondary)',
                }}
              >
                <Icon className="h-4 w-4" />
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-[var(--color-hover)]"
          style={{
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-primary)',
          }}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!name.trim()}
          className="rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-45"
          style={{
            backgroundColor: 'var(--color-accent)',
            color: 'var(--color-accent-contrast)',
          }}
        >
          {editingNb ? 'Save Changes' : 'Create Notebook'}
        </button>
      </div>
    </form>
  )
}

export function NotebookDialog() {
  const openCreate = useNotoStore((s) => s.newNotebookDialogOpen)
  const editingNb = useNotoStore((s) => s.editingNotebookTarget)
  const setOpenCreate = useNotoStore((s) => s.setNewNotebookDialogOpen)
  const setEditingNb = useNotoStore((s) => s.setEditingNotebookTarget)

  const open = openCreate || Boolean(editingNb)
  const close = () => {
    setOpenCreate(false)
    setEditingNb(null)
  }

  return (
    <Modal
      open={open}
      title={editingNb ? 'Edit Notebook' : 'New Notebook'}
      subtitle="Group related notes into a clean notebook."
      onClose={close}
    >
      {open && (
        <NotebookDialogForm key={editingNb?.id ?? 'new'} editingNb={editingNb} onClose={close} />
      )}
    </Modal>
  )
}
