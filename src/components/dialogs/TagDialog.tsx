import { useState } from 'react'
import type { Tag } from '../../../shared/types'
import { useNotoStore } from '../../stores/useNotoStore'
import { TAG_COLORS } from '../../utils/colors'
import { ColorPicker } from '../common/ColorPicker'
import { Modal } from '../common/Modal'

function TagDialogForm({ editingTag, onClose }: { editingTag: Tag | null; onClose: () => void }) {
  const createTag = useNotoStore((s) => s.createTag)
  const updateTag = useNotoStore((s) => s.updateTag)

  const [name, setName] = useState(editingTag?.name ?? '')
  const [color, setColor] = useState<string>(editingTag?.color ?? TAG_COLORS[0])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = name.trim().replace(/^#+/, '').trim()
    if (!clean) return
    if (editingTag) {
      const res = await updateTag(editingTag.id, { name: clean, color })
      if (res) onClose()
    } else {
      const res = await createTag(clean, color)
      if (res) onClose()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="tag-name-input"
          className="mb-1.5 block text-xs font-medium"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          Tag name
        </label>
        <div
          className="flex items-center rounded-lg border px-3 py-2 focus-within:border-[var(--color-accent)]"
          style={{
            backgroundColor: 'var(--color-input-bg)',
            borderColor: 'var(--color-border)',
          }}
        >
          <span className="mr-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
            #
          </span>
          <input
            id="tag-name-input"
            type="text"
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Ideas, Research"
            className="w-full bg-transparent text-sm outline-none"
            style={{ color: 'var(--color-text-primary)' }}
          />
        </div>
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
          {editingTag ? 'Save' : 'Create Tag'}
        </button>
      </div>
    </form>
  )
}

export function TagDialog() {
  const openCreate = useNotoStore((s) => s.tagDialogOpen)
  const editingTag = useNotoStore((s) => s.editingTagTarget)
  const setOpenCreate = useNotoStore((s) => s.setTagDialogOpen)
  const setEditingTag = useNotoStore((s) => s.setEditingTagTarget)

  const open = openCreate || Boolean(editingTag)
  const close = () => {
    setOpenCreate(false)
    setEditingTag(null)
  }

  return (
    <Modal
      open={open}
      title={editingTag ? 'Edit Tag' : 'Create Tag'}
      subtitle="Organize notes across notebooks with color-coded tags."
      onClose={close}
      maxWidth="max-w-sm"
    >
      {open && <TagDialogForm key={editingTag?.id ?? 'new'} editingTag={editingTag} onClose={close} />}
    </Modal>
  )
}
