import {
  FileText,
  FolderOpen,
  Hash,
  HelpCircle,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import type { NavSection, Notebook, Tag } from '../../../shared/types'
import { useNotoStore } from '../../stores/useNotoStore'
import { getNotebookIcon } from '../../utils/icons'
import { NotoLogo } from '../common/NotoLogo'
import { WindowControls } from '../layout/WindowControls'

interface SidebarProps {
  width: number
}

export function Sidebar({ width }: SidebarProps) {
  const activeSection = useNotoStore((s) => s.activeSection)
  const activeNotebookId = useNotoStore((s) => s.activeNotebookId)
  const activeTagId = useNotoStore((s) => s.activeTagId)
  const tags = useNotoStore((s) => s.tags)
  const notebooks = useNotoStore((s) => s.notebooks)
  const allNotesCount = useNotoStore((s) => s.allNotesCount)
  const trashCount = useNotoStore((s) => s.trashCount)
  const editingTags = useNotoStore((s) => s.editingTags)
  const settings = useNotoStore((s) => s.settings)

  const setSection = useNotoStore((s) => s.setSection)
  const updateSettings = useNotoStore((s) => s.updateSettings)
  const setEditingTags = useNotoStore((s) => s.setEditingTags)
  const setTagDialogOpen = useNotoStore((s) => s.setTagDialogOpen)
  const setEditingTagTarget = useNotoStore((s) => s.setEditingTagTarget)
  const setNewNotebookDialogOpen = useNotoStore((s) => s.setNewNotebookDialogOpen)
  const setEditingNotebookTarget = useNotoStore((s) => s.setEditingNotebookTarget)
  const setDeleteNotebookTarget = useNotoStore((s) => s.setDeleteNotebookTarget)
  const deleteTag = useNotoStore((s) => s.deleteTag)
  const openConfirm = useNotoStore((s) => s.openConfirm)
  const openContextMenu = useNotoStore((s) => s.openContextMenu)
  const importNotes = useNotoStore((s) => s.importNotes)
  const createNote = useNotoStore((s) => s.createNote)
  const emptyTrash = useNotoStore((s) => s.emptyTrash)

  const [tagFilter, setTagFilter] = useState('')
  const [nbFilter, setNbFilter] = useState('')
  const [showTagSearch, setShowTagSearch] = useState(false)
  const [showNbSearch, setShowNbSearch] = useState(false)

  const filteredTags = useMemo(() => {
    const q = tagFilter.trim().toLowerCase()
    if (!q) return tags
    return tags.filter((t) => t.name.toLowerCase().includes(q))
  }, [tags, tagFilter])

  const filteredNotebooks = useMemo(() => {
    const q = nbFilter.trim().toLowerCase()
    if (!q) return notebooks
    return notebooks.filter((nb) => nb.name.toLowerCase().includes(q))
  }, [notebooks, nbFilter])

  const densityPad = settings.interfaceDensity === 'compact' ? 'py-1' : 'py-1.5'

  const navItems: Array<{
    section: NavSection
    label: string
    icon: typeof FileText
    badge?: number
  }> = [
    { section: 'all', label: 'All Notes', icon: FileText, badge: allNotesCount },
    { section: 'settings', label: 'Settings', icon: Settings },
    { section: 'tags', label: 'All Tags', icon: Hash, badge: tags.length },
    { section: 'folders', label: 'Folders', icon: FolderOpen, badge: notebooks.length },
    { section: 'help', label: 'Help & Support', icon: HelpCircle },
    { section: 'trash', label: 'Trash', icon: Trash2, badge: trashCount > 0 ? trashCount : undefined },
  ]

  const handleTagContextMenu = (e: React.MouseEvent, tag: Tag) => {
    e.preventDefault()
    openContextMenu(e.clientX, e.clientY, [
      {
        id: 'filter',
        label: `View notes with #${tag.name}`,
        onClick: () => void setSection('tag', { tagId: tag.id }),
      },
      {
        id: 'edit',
        label: 'Rename / Change color',
        dividerBefore: true,
        onClick: () => setEditingTagTarget(tag),
      },
      {
        id: 'delete',
        label: 'Delete tag',
        danger: true,
        dividerBefore: true,
        onClick: () =>
          openConfirm({
            title: `Delete tag "#${tag.name}"?`,
            message:
              'This tag will be removed from all notes. The notes themselves will not be deleted.',
            confirmLabel: 'Delete Tag',
            danger: true,
            onConfirm: () => deleteTag(tag.id),
          }),
      },
    ])
  }

  const handleNotebookContextMenu = (e: React.MouseEvent, nb: Notebook) => {
    e.preventDefault()
    openContextMenu(e.clientX, e.clientY, [
      {
        id: 'new-note',
        label: `New note in ${nb.name}`,
        onClick: () => void createNote({ notebook_id: nb.id }),
      },
      {
        id: 'rename',
        label: 'Edit notebook',
        dividerBefore: true,
        onClick: () => setEditingNotebookTarget(nb),
      },
      {
        id: 'delete',
        label: 'Delete notebook',
        danger: true,
        dividerBefore: true,
        onClick: () => setDeleteNotebookTarget(nb),
      },
    ])
  }

  const handleNavContextMenu = (e: React.MouseEvent, section: NavSection) => {
    e.preventDefault()
    if (section === 'all') {
      openContextMenu(e.clientX, e.clientY, [
        { id: 'new', label: 'New Note', shortcut: 'Ctrl+N', onClick: () => void createNote() },
        { id: 'import', label: 'Import Notes…', onClick: () => void importNotes() },
      ])
    } else if (section === 'trash' && trashCount > 0) {
      openContextMenu(e.clientX, e.clientY, [
        {
          id: 'empty',
          label: 'Empty Trash',
          danger: true,
          onClick: () =>
            openConfirm({
              title: 'Empty Trash?',
              message: `All ${trashCount} note${trashCount === 1 ? '' : 's'} in Trash will be permanently deleted. This cannot be undone.`,
              confirmLabel: 'Empty Trash',
              danger: true,
              onConfirm: () => emptyTrash(),
            }),
        },
      ])
    } else if (section === 'folders') {
      openContextMenu(e.clientX, e.clientY, [
        {
          id: 'new-nb',
          label: 'New Notebook',
          shortcut: 'Ctrl+Shift+N',
          onClick: () => setNewNotebookDialogOpen(true),
        },
      ])
    } else if (section === 'tags') {
      openContextMenu(e.clientX, e.clientY, [
        {
          id: 'new-tag',
          label: 'New Tag',
          onClick: () => setTagDialogOpen(true),
        },
      ])
    }
  }

  return (
    <aside
      style={{
        width: `${width}px`,
        backgroundColor: 'var(--color-sidebar)',
      }}
      className="flex h-full shrink-0 flex-col overflow-hidden select-none"
    >
      {/* Window controls drag bar */}
      <div className="app-drag flex h-10 shrink-0 items-center justify-between px-4">
        <WindowControls />
      </div>

      {/* App header */}
      <div className="app-drag flex items-center justify-between px-4 pb-3 pt-0.5">
        <button
          type="button"
          onClick={() => void setSection('all')}
          className="app-no-drag flex items-center gap-2.5 rounded-lg py-0.5 pr-2 transition-opacity hover:opacity-85"
        >
          <NotoLogo size={22} />
          <span
            className="text-[16px] font-bold tracking-tight"
            style={{ color: 'var(--color-text-primary)' }}
          >
            Noto
          </span>
        </button>
        <button
          type="button"
          onClick={() => void updateSettings({ sidebarCollapsed: true })}
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
          className="app-no-drag rounded-lg p-1.5 transition-colors hover:bg-[var(--color-hover)]"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable sidebar content */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-4">
        {/* Main navigation */}
        <nav className="space-y-0.5" aria-label="Main navigation">
          {navItems.map(({ section, label, icon: Icon, badge }) => {
            const isActive = activeSection === section
            return (
              <button
                key={section}
                type="button"
                onClick={() => void setSection(section)}
                onContextMenu={(e) => handleNavContextMenu(e, section)}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 ${densityPad} text-[13px] font-medium transition-colors`}
                style={{
                  backgroundColor: isActive ? 'var(--color-selected-note)' : 'transparent',
                  color: isActive ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = 'var(--color-hover)'
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = 'transparent'
                }}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon
                    className="h-4 w-4 shrink-0"
                    style={{
                      color:
                        isActive && section === 'trash'
                          ? 'var(--color-danger)'
                          : isActive
                            ? 'var(--color-text-primary)'
                            : 'var(--color-text-secondary)',
                    }}
                  />
                  <span className="truncate">{label}</span>
                </span>
                {badge !== undefined && (
                  <span
                    className="ml-2 shrink-0 text-[11px] font-medium tabular-nums"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* TAGS Section */}
        <div className="mt-6">
          <div className="mb-1.5 flex items-center justify-between px-2.5">
            <span
              className="text-[11px] font-semibold tracking-wider uppercase"
              style={{ color: 'var(--color-text-muted)' }}
            >
              Tags
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowTagSearch((v) => !v)}
                title="Search tags"
                aria-label="Search tags"
                className="rounded p-0.5 transition-colors hover:bg-[var(--color-hover)]"
                style={{
                  color: showTagSearch ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
                }}
              >
                <Search className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setEditingTags(!editingTags)}
                className="rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wide transition-colors hover:bg-[var(--color-hover)]"
                style={{
                  color: editingTags ? 'var(--color-accent-contrast)' : 'var(--color-text-secondary)',
                  backgroundColor: editingTags ? 'var(--color-accent)' : 'transparent',
                }}
              >
                {editingTags ? 'DONE' : 'EDIT'}
              </button>
              <button
                type="button"
                onClick={() => setTagDialogOpen(true)}
                title="Add tag"
                aria-label="Add tag"
                className="rounded p-0.5 transition-colors hover:bg-[var(--color-hover)]"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {showTagSearch && (
            <div className="mb-2 px-1.5">
              <div
                className="flex items-center gap-1.5 rounded-lg border px-2 py-1"
                style={{
                  backgroundColor: 'var(--color-input-bg)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <Search className="h-3 w-3 shrink-0" style={{ color: 'var(--color-text-muted)' }} />
                <input
                  type="text"
                  value={tagFilter}
                  onChange={(e) => setTagFilter(e.target.value)}
                  placeholder="Filter tags..."
                  className="w-full bg-transparent text-xs outline-none"
                  style={{ color: 'var(--color-text-primary)' }}
                />
                {tagFilter && (
                  <button
                    type="button"
                    onClick={() => setTagFilter('')}
                    aria-label="Clear tag filter"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          )}

          {filteredTags.length === 0 ? (
            <p className="px-2.5 py-1.5 text-xs" style={{ color: 'var(--color-text-muted)' }}>
              {tags.length === 0 ? 'No tags yet' : 'No matching tags'}
            </p>
          ) : (
            <div className="space-y-0.5">
              {filteredTags.map((tag) => {
                const isActive = activeSection === 'tag' && activeTagId === tag.id
                return (
                  <div
                    key={tag.id}
                    onContextMenu={(e) => handleTagContextMenu(e, tag)}
                    className={`group flex items-center justify-between rounded-lg px-2.5 ${densityPad} text-[13px] transition-colors`}
                    style={{
                      backgroundColor: isActive ? 'var(--color-selected-note)' : 'transparent',
                      color: isActive ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) e.currentTarget.style.backgroundColor = 'var(--color-hover)'
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) e.currentTarget.style.backgroundColor = 'transparent'
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => void setSection('tag', { tagId: tag.id })}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: tag.color }}
                      />
                      <span className="truncate">#{tag.name}</span>
                    </button>
                    {editingTags ? (
                      <div className="ml-1 flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => setEditingTagTarget(tag)}
                          title="Edit tag"
                          aria-label={`Edit ${tag.name}`}
                          className="rounded p-0.5 hover:bg-[var(--color-card-bg)]"
                          style={{ color: 'var(--color-text-secondary)' }}
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openConfirm({
                              title: `Delete tag "#${tag.name}"?`,
                              message:
                                'Its associations will be removed from notes without deleting the notes.',
                              confirmLabel: 'Delete',
                              danger: true,
                              onConfirm: () => deleteTag(tag.id),
                            })
                          }
                          title="Delete tag"
                          aria-label={`Delete ${tag.name}`}
                          className="rounded p-0.5 hover:bg-[var(--color-danger-soft)]"
                          style={{ color: 'var(--color-danger)' }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <span
                        className="ml-2 shrink-0 text-[11px] tabular-nums"
                        style={{ color: 'var(--color-text-muted)' }}
                      >
                        {tag.note_count}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* NOTEBOOKS Section */}
        <div className="mt-6">
          <div className="mb-1.5 flex items-center justify-between px-2.5">
            <span
              className="text-[11px] font-semibold tracking-wider uppercase"
              style={{ color: 'var(--color-text-muted)' }}
            >
              Notebooks
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowNbSearch((v) => !v)}
                title="Search notebooks"
                aria-label="Search notebooks"
                className="rounded p-0.5 transition-colors hover:bg-[var(--color-hover)]"
                style={{
                  color: showNbSearch ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
                }}
              >
                <Search className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => setNewNotebookDialogOpen(true)}
                title="New notebook (Ctrl+Shift+N)"
                aria-label="New notebook"
                className="rounded p-0.5 transition-colors hover:bg-[var(--color-hover)]"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {showNbSearch && (
            <div className="mb-2 px-1.5">
              <div
                className="flex items-center gap-1.5 rounded-lg border px-2 py-1"
                style={{
                  backgroundColor: 'var(--color-input-bg)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <Search className="h-3 w-3 shrink-0" style={{ color: 'var(--color-text-muted)' }} />
                <input
                  type="text"
                  value={nbFilter}
                  onChange={(e) => setNbFilter(e.target.value)}
                  placeholder="Filter notebooks..."
                  className="w-full bg-transparent text-xs outline-none"
                  style={{ color: 'var(--color-text-primary)' }}
                />
                {nbFilter && (
                  <button
                    type="button"
                    onClick={() => setNbFilter('')}
                    aria-label="Clear notebook filter"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          )}

          {filteredNotebooks.length === 0 ? (
            <p className="px-2.5 py-1.5 text-xs" style={{ color: 'var(--color-text-muted)' }}>
              {notebooks.length === 0 ? 'No notebooks yet' : 'No matching notebooks'}
            </p>
          ) : (
            <div className="space-y-0.5">
              {filteredNotebooks.map((nb) => {
                const isActive = activeSection === 'notebook' && activeNotebookId === nb.id
                const NbIcon = getNotebookIcon(nb.icon)
                return (
                  <button
                    key={nb.id}
                    type="button"
                    onClick={() => void setSection('notebook', { notebookId: nb.id })}
                    onContextMenu={(e) => handleNotebookContextMenu(e, nb)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 ${densityPad} text-[13px] transition-colors`}
                    style={{
                      backgroundColor: isActive ? 'var(--color-selected-note)' : 'transparent',
                      color: isActive ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) e.currentTarget.style.backgroundColor = 'var(--color-hover)'
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) e.currentTarget.style.backgroundColor = 'transparent'
                    }}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <NbIcon className="h-3.5 w-3.5 shrink-0" style={{ color: nb.color }} />
                      <span className="truncate">{nb.name}</span>
                    </span>
                    <span
                      className="ml-2 shrink-0 text-[11px] tabular-nums"
                      style={{ color: 'var(--color-text-muted)' }}
                    >
                      {nb.note_count}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
