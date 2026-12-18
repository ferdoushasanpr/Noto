import { FolderOpen, PanelLeftOpen, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNotoStore } from '../../stores/useNotoStore'
import { getNotebookIcon } from '../../utils/icons'
import { EmptyState } from '../common/EmptyState'
import { WindowControls } from '../layout/WindowControls'

export function FoldersView() {
  const notebooks = useNotoStore((s) => s.notebooks)
  const settings = useNotoStore((s) => s.settings)
  const updateSettings = useNotoStore((s) => s.updateSettings)
  const setSection = useNotoStore((s) => s.setSection)
  const setNewNotebookDialogOpen = useNotoStore((s) => s.setNewNotebookDialogOpen)
  const setEditingNotebookTarget = useNotoStore((s) => s.setEditingNotebookTarget)
  const setDeleteNotebookTarget = useNotoStore((s) => s.setDeleteNotebookTarget)

  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return notebooks
    return notebooks.filter((nb) => nb.name.toLowerCase().includes(q))
  }, [notebooks, query])

  return (
    <main
      className="flex h-full flex-1 flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--color-editor)' }}
    >
      {settings.sidebarCollapsed && (
        <div className="app-drag flex h-10 shrink-0 items-center px-4">
          <WindowControls />
        </div>
      )}

      <header className="app-drag flex shrink-0 items-center justify-between border-b px-8 py-5" style={{ borderColor: 'var(--color-border-subtle)' }}>
        <div className="app-no-drag flex items-center gap-3">
          {settings.sidebarCollapsed && (
            <button
              type="button"
              onClick={() => void updateSettings({ sidebarCollapsed: false })}
              className="rounded-lg p-1.5 hover:bg-[var(--color-hover)]"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
          <div>
            <h1 className="text-xl font-bold tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
              Notebooks
            </h1>
            <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
              {notebooks.length} notebook{notebooks.length === 1 ? '' : 's'} in your library
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setNewNotebookDialogOpen(true)}
          className="app-no-drag flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
          style={{
            backgroundColor: 'var(--color-accent)',
            color: 'var(--color-accent-contrast)',
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          New Notebook
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-3xl">
          <div
            className="mb-5 flex items-center gap-2 rounded-xl border px-3 py-2"
            style={{
              backgroundColor: 'var(--color-input-bg)',
              borderColor: 'var(--color-border)',
            }}
          >
            <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--color-text-muted)' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notebooks..."
              className="w-full bg-transparent text-sm outline-none"
              style={{ color: 'var(--color-text-primary)' }}
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} style={{ color: 'var(--color-text-muted)' }}>
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={FolderOpen}
              title={notebooks.length === 0 ? 'No notebooks yet' : 'No matching notebooks'}
              description={
                notebooks.length === 0
                  ? 'Create notebooks to organize notes by project, topic, or area of life.'
                  : `No notebooks matched "${query}".`
              }
              actionLabel={notebooks.length === 0 ? 'Create Notebook' : 'Clear Search'}
              onAction={
                notebooks.length === 0 ? () => setNewNotebookDialogOpen(true) : () => setQuery('')
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filtered.map((nb) => {
                const NbIcon = getNotebookIcon(nb.icon)
                return (
                  <div
                    key={nb.id}
                    className="group flex items-center justify-between rounded-2xl border p-4 transition-colors hover:bg-[var(--color-hover)]"
                    style={{
                      backgroundColor: 'var(--color-notes-panel)',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => void setSection('notebook', { notebookId: nb.id })}
                      className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                    >
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: `${nb.color}22`, color: nb.color }}
                      >
                        <NbIcon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                          {nb.name}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                          {nb.note_count} note{nb.note_count === 1 ? '' : 's'}
                        </div>
                      </div>
                    </button>
                    <div className="ml-2 flex items-center gap-1 opacity-70 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => setEditingNotebookTarget(nb)}
                        title="Edit notebook"
                        className="rounded-lg p-1.5 hover:bg-[var(--color-card-bg)]"
                        style={{ color: 'var(--color-text-secondary)' }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteNotebookTarget(nb)}
                        title="Delete notebook"
                        className="rounded-lg p-1.5 hover:bg-[var(--color-danger-soft)]"
                        style={{ color: 'var(--color-danger)' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
