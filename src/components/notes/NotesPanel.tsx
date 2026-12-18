import {
  ArrowDownAZ,
  ArrowUpDown,
  FilePlus,
  FolderInput,
  LayoutGrid,
  List,
  PanelLeftOpen,
  Pin,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Note, SortField } from '../../../shared/types'
import { useNotoStore } from '../../stores/useNotoStore'
import { NOTE_COLORS } from '../../utils/colors'
import { formatNoteListTime } from '../../utils/dates'
import { getPreviewSnippet, highlightMatches } from '../../utils/text'
import { EmptyState } from '../common/EmptyState'
import { WindowControls } from '../layout/WindowControls'

interface NotesPanelProps {
  width: number
}

export function NotesPanel({ width }: NotesPanelProps) {
  const activeSection = useNotoStore((s) => s.activeSection)
  const activeNotebookId = useNotoStore((s) => s.activeNotebookId)
  const activeTagId = useNotoStore((s) => s.activeTagId)
  const notes = useNotoStore((s) => s.notes)
  const notebooks = useNotoStore((s) => s.notebooks)
  const tags = useNotoStore((s) => s.tags)
  const settings = useNotoStore((s) => s.settings)
  const searchQuery = useNotoStore((s) => s.searchQuery)
  const selectedNoteId = useNotoStore((s) => s.selectedNoteId)
  const selectedNoteIds = useNotoStore((s) => s.selectedNoteIds)
  const searchFocusToken = useNotoStore((s) => s.searchFocusToken)

  const setSearchQuery = useNotoStore((s) => s.setSearchQuery)
  const runSearch = useNotoStore((s) => s.runSearch)
  const selectNote = useNotoStore((s) => s.selectNote)
  const clearMultiSelect = useNotoStore((s) => s.clearMultiSelect)
  const createNote = useNotoStore((s) => s.createNote)
  const updateNote = useNotoStore((s) => s.updateNote)
  const deleteNote = useNotoStore((s) => s.deleteNote)
  const restoreNote = useNotoStore((s) => s.restoreNote)
  const permanentDeleteNote = useNotoStore((s) => s.permanentDeleteNote)
  const duplicateNote = useNotoStore((s) => s.duplicateNote)
  const emptyTrash = useNotoStore((s) => s.emptyTrash)
  const bulkDelete = useNotoStore((s) => s.bulkDelete)
  const bulkRestore = useNotoStore((s) => s.bulkRestore)
  const bulkPermanentDelete = useNotoStore((s) => s.bulkPermanentDelete)
  const bulkMove = useNotoStore((s) => s.bulkMove)
  const updateSettings = useNotoStore((s) => s.updateSettings)
  const setSort = useNotoStore((s) => s.setSort)
  const importNotes = useNotoStore((s) => s.importNotes)
  const openConfirm = useNotoStore((s) => s.openConfirm)
  const openContextMenu = useNotoStore((s) => s.openContextMenu)
  const copyNoteLink = useNotoStore((s) => s.copyNoteLink)

  const searchInputRef = useRef<HTMLInputElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [moveOpen, setMoveOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Focus search input when Ctrl+F is triggered
  useEffect(() => {
    if (searchFocusToken > 0) {
      searchInputRef.current?.focus()
      searchInputRef.current?.select()
    }
  }, [searchFocusToken])

  // Debounced dynamic search
  useEffect(() => {
    const timer = setTimeout(() => {
      void runSearch(searchQuery)
    }, 160)
    return () => clearTimeout(timer)
  }, [searchQuery, runSearch])

  // Close sort/view popover on outside click
  useEffect(() => {
    if (!menuOpen) return
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    window.addEventListener('mousedown', handleClick)
    return () => window.removeEventListener('mousedown', handleClick)
  }, [menuOpen])

  const sectionTitle = useMemo(() => {
    if (searchQuery.trim()) return 'Search Results'
    if (activeSection === 'trash') return 'Trash'
    if (activeSection === 'notebook') {
      const nb = notebooks.find((n) => n.id === activeNotebookId)
      return nb ? nb.name : 'No Notebook'
    }
    if (activeSection === 'tag') {
      const tag = tags.find((t) => t.id === activeTagId)
      return tag ? `#${tag.name}` : 'Tagged Notes'
    }
    return 'All Notes'
  }, [activeSection, activeNotebookId, activeTagId, notebooks, tags, searchQuery])

  const { pinnedNotes, regularNotes } = useMemo(() => {
    if (activeSection === 'trash') {
      return { pinnedNotes: [] as Note[], regularNotes: notes }
    }
    return {
      pinnedNotes: notes.filter((n) => n.is_pinned),
      regularNotes: notes.filter((n) => !n.is_pinned),
    }
  }, [notes, activeSection])

  const handleDeleteWithOptionalConfirm = (note: Note) => {
    if (activeSection === 'trash') {
      openConfirm({
        title: 'Delete permanently?',
        message: `"${note.title || 'Untitled Note'}" will be permanently deleted and cannot be recovered.`,
        confirmLabel: 'Delete Permanently',
        danger: true,
        onConfirm: () => permanentDeleteNote(note.id),
      })
      return
    }
    if (settings.confirmBeforeDelete) {
      openConfirm({
        title: 'Move note to Trash?',
        message: `"${note.title || 'Untitled Note'}" will be moved to Trash where you can restore it later.`,
        confirmLabel: 'Move to Trash',
        danger: true,
        onConfirm: () => deleteNote(note.id),
      })
    } else {
      void deleteNote(note.id)
    }
  }

  const handleNoteContextMenu = (e: React.MouseEvent, note: Note) => {
    e.preventDefault()
    if (activeSection === 'trash') {
      openContextMenu(e.clientX, e.clientY, [
        { id: 'restore', label: 'Restore note', onClick: () => void restoreNote(note.id) },
        {
          id: 'perm-del',
          label: 'Delete permanently',
          danger: true,
          dividerBefore: true,
          onClick: () => handleDeleteWithOptionalConfirm(note),
        },
      ])
      return
    }

    openContextMenu(e.clientX, e.clientY, [
      {
        id: 'pin',
        label: note.is_pinned ? 'Unpin note' : 'Pin to top',
        onClick: () => void updateNote({ id: note.id, is_pinned: !note.is_pinned }),
      },
      {
        id: 'duplicate',
        label: 'Duplicate note',
        onClick: () => void duplicateNote(note.id),
      },
      {
        id: 'copy-link',
        label: 'Copy note link',
        onClick: () => void copyNoteLink(note.id, note.title),
      },
      ...NOTE_COLORS.slice(0, 5).map((c, idx) => ({
        id: `color-${c.name}`,
        label: `Color: ${c.name}`,
        checked: (note.color ?? null) === c.value,
        dividerBefore: idx === 0,
        onClick: () => void updateNote({ id: note.id, color: c.value }),
      })),
      {
        id: 'delete',
        label: 'Move to Trash',
        shortcut: 'Del',
        danger: true,
        dividerBefore: true,
        onClick: () => handleDeleteWithOptionalConfirm(note),
      },
    ])
  }

  const renderNoteItem = (note: Note) => {
    const isSelected =
      selectedNoteIds.length > 0
        ? selectedNoteIds.includes(note.id)
        : selectedNoteId === note.id
    const isCompact = settings.notesLayout === 'compact'
    const nb = notebooks.find((b) => b.id === note.notebook_id)

    return (
      <button
        key={note.id}
        type="button"
        onClick={(e) => selectNote(note.id, { toggle: e.ctrlKey || e.metaKey })}
        onContextMenu={(e) => handleNoteContextMenu(e, note)}
        className={`group relative flex w-full flex-col rounded-xl text-left transition-all ${
          isCompact ? 'px-3 py-2' : 'px-3.5 py-3'
        }`}
        style={{
          backgroundColor: isSelected ? 'var(--color-selected-note)' : 'transparent',
          boxShadow: isSelected ? 'var(--shadow-note-selected)' : 'none',
        }}
        onMouseEnter={(e) => {
          if (!isSelected) e.currentTarget.style.backgroundColor = 'var(--color-hover)'
        }}
        onMouseLeave={(e) => {
          if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent'
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {note.color && (
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: note.color }}
                aria-hidden="true"
              />
            )}
            <span
              className="truncate text-[13.5px] font-semibold leading-snug"
              style={{ color: 'var(--color-text-primary)' }}
            >
              {highlightMatches(note.title || 'Untitled Note', searchQuery)}
            </span>
          </div>
          {note.is_pinned && !note.is_deleted && (
            <Pin
              className="mt-0.5 h-3 w-3 shrink-0 rotate-45"
              style={{ color: 'var(--color-accent)' }}
            />
          )}
        </div>

        {!isCompact && (
          <p
            className="mt-1 line-clamp-2 text-[12px] leading-relaxed"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            {highlightMatches(getPreviewSnippet(note.content_text, 105), searchQuery)}
          </p>
        )}

        <div
          className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${
            isCompact ? 'mt-0.5' : 'mt-2'
          }`}
        >
          <span
            className="text-[11px] tabular-nums"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {formatNoteListTime(note.is_deleted && note.deleted_at ? note.deleted_at : note.updated_at)}
          </span>
          {!isCompact && nb && (
            <span
              className="truncate text-[11px]"
              style={{ color: 'var(--color-text-muted)' }}
            >
              · {nb.name}
            </span>
          )}
          {!isCompact && note.tags.length > 0 && (
            <div className="flex min-w-0 flex-wrap gap-1">
              {note.tags.slice(0, 2).map((t) => (
                <span
                  key={t.id}
                  className="inline-flex max-w-[110px] items-center gap-1 truncate rounded-full px-1.5 py-0.5 text-[10px] font-medium"
                  style={{
                    backgroundColor: 'var(--color-card-bg)',
                    color: 'var(--color-text-secondary)',
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: t.color }}
                  />
                  <span className="truncate">{t.name}</span>
                </span>
              ))}
              {note.tags.length > 2 && (
                <span
                  className="text-[10px]"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  +{note.tags.length - 2}
                </span>
              )}
            </div>
          )}
        </div>
      </button>
    )
  }

  return (
    <section
      style={{
        width: `${width}px`,
        backgroundColor: 'var(--color-notes-panel)',
      }}
      className="relative flex h-full shrink-0 flex-col overflow-hidden"
    >
      {/* Collapsed sidebar header bar */}
      {settings.sidebarCollapsed && (
        <div className="app-drag flex h-10 shrink-0 items-center justify-between px-4">
          <WindowControls />
        </div>
      )}

      {/* Panel Header */}
      <div
        className={`app-drag flex shrink-0 items-center justify-between gap-2 px-4 pb-2.5 ${
          settings.sidebarCollapsed ? 'pt-0.5' : 'pt-4'
        }`}
      >
        <div className="app-no-drag flex min-w-0 items-center gap-2">
          {settings.sidebarCollapsed && (
            <button
              type="button"
              onClick={() => void updateSettings({ sidebarCollapsed: false })}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="rounded-lg p-1.5 transition-colors hover:bg-[var(--color-hover)]"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
          <h1
            className="truncate text-[17px] font-bold tracking-tight"
            style={{ color: 'var(--color-text-primary)' }}
          >
            {sectionTitle}
          </h1>
          <span
            className="shrink-0 text-xs font-medium tabular-nums"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {notes.length}
          </span>
        </div>

        <div className="app-no-drag relative flex items-center gap-1" ref={menuRef}>
          {activeSection === 'trash' && notes.length > 0 && (
            <button
              type="button"
              onClick={() =>
                openConfirm({
                  title: 'Empty Trash?',
                  message: `All ${notes.length} note${notes.length === 1 ? '' : 's'} in Trash will be permanently deleted. This cannot be undone.`,
                  confirmLabel: 'Empty Trash',
                  danger: true,
                  onConfirm: () => emptyTrash(),
                })
              }
              className="rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors hover:bg-[var(--color-danger-soft)]"
              style={{ color: 'var(--color-danger)' }}
            >
              Empty
            </button>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            title="View & sort options"
            aria-label="View and sort options"
            className="rounded-lg p-1.5 transition-colors hover:bg-[var(--color-hover)]"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>

          {menuOpen && (
            <div
              className="animate-pop-in absolute top-full right-0 z-40 mt-1 w-56 rounded-xl border p-1.5"
              style={{
                backgroundColor: 'var(--color-popover)',
                borderColor: 'var(--color-border)',
                boxShadow: 'var(--shadow-popover)',
              }}
            >
              <div
                className="px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase"
                style={{ color: 'var(--color-text-muted)' }}
              >
                Sort by
              </div>
              {(
                [
                  { field: 'updated_at', label: 'Last modified' },
                  { field: 'created_at', label: 'Date created' },
                  { field: 'title', label: 'Title (A–Z)' },
                ] as Array<{ field: SortField; label: string }>
              ).map(({ field, label }) => {
                const active = settings.sortField === field
                return (
                  <button
                    key={field}
                    type="button"
                    onClick={() => void setSort(field, settings.sortDirection)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] transition-colors hover:bg-[var(--color-hover)]"
                    style={{
                      color: active ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    <span className="flex items-center gap-2">
                      {field === 'title' ? (
                        <ArrowDownAZ className="h-3.5 w-3.5" />
                      ) : (
                        <ArrowUpDown className="h-3.5 w-3.5" />
                      )}
                      {label}
                    </span>
                    {active && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: 'var(--color-accent)' }}
                      />
                    )}
                  </button>
                )
              })}

              <div className="my-1 h-px" style={{ backgroundColor: 'var(--color-border)' }} />

              <div className="flex gap-1 p-1">
                <button
                  type="button"
                  onClick={() => void setSort(settings.sortField, 'desc')}
                  className="flex-1 rounded-md py-1 text-[11px] font-medium transition-colors"
                  style={{
                    backgroundColor:
                      settings.sortDirection === 'desc' ? 'var(--color-selected-note)' : 'transparent',
                    color:
                      settings.sortDirection === 'desc'
                        ? 'var(--color-text-primary)'
                        : 'var(--color-text-secondary)',
                  }}
                >
                  Descending
                </button>
                <button
                  type="button"
                  onClick={() => void setSort(settings.sortField, 'asc')}
                  className="flex-1 rounded-md py-1 text-[11px] font-medium transition-colors"
                  style={{
                    backgroundColor:
                      settings.sortDirection === 'asc' ? 'var(--color-selected-note)' : 'transparent',
                    color:
                      settings.sortDirection === 'asc'
                        ? 'var(--color-text-primary)'
                        : 'var(--color-text-secondary)',
                  }}
                >
                  Ascending
                </button>
              </div>

              <div className="my-1 h-px" style={{ backgroundColor: 'var(--color-border)' }} />

              <div
                className="px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase"
                style={{ color: 'var(--color-text-muted)' }}
              >
                Layout
              </div>
              <div className="flex gap-1 p-1">
                <button
                  type="button"
                  onClick={() => void updateSettings({ notesLayout: 'card' })}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-md py-1 text-[11px] font-medium"
                  style={{
                    backgroundColor:
                      settings.notesLayout === 'card' ? 'var(--color-selected-note)' : 'transparent',
                    color: 'var(--color-text-primary)',
                  }}
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> Cards
                </button>
                <button
                  type="button"
                  onClick={() => void updateSettings({ notesLayout: 'compact' })}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-md py-1 text-[11px] font-medium"
                  style={{
                    backgroundColor:
                      settings.notesLayout === 'compact' ? 'var(--color-selected-note)' : 'transparent',
                    color: 'var(--color-text-primary)',
                  }}
                >
                  <List className="h-3.5 w-3.5" /> Compact
                </button>
              </div>

              <div className="my-1 h-px" style={{ backgroundColor: 'var(--color-border)' }} />

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  void importNotes()
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px] transition-colors hover:bg-[var(--color-hover)]"
                style={{ color: 'var(--color-text-primary)' }}
              >
                <Upload className="h-3.5 w-3.5" />
                Import notes…
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Search bar */}
      <div className="shrink-0 px-3.5 pb-2.5">
        <div
          className="flex items-center gap-2 rounded-xl border px-3 py-2 transition-colors focus-within:border-[var(--color-accent)]"
          style={{
            backgroundColor: 'var(--color-input-bg)',
            borderColor: 'var(--color-border)',
          }}
        >
          <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-text-muted)' }} />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search all notes and tags"
            aria-label="Search all notes and tags"
            className="w-full bg-transparent text-[12.5px] outline-none placeholder:text-[var(--color-text-muted)]"
            style={{ color: 'var(--color-text-primary)' }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="rounded p-0.5 hover:bg-[var(--color-hover)]"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Multi-select action bar */}
      {selectedNoteIds.length > 0 && (
        <div
          className="mx-3.5 mb-2 flex shrink-0 items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs"
          style={{
            backgroundColor: 'var(--color-card-bg)',
            borderColor: 'var(--color-border)',
          }}
        >
          <span className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
            {selectedNoteIds.length} selected
          </span>
          <div className="relative flex items-center gap-1">
            {activeSection === 'trash' ? (
              <>
                <button
                  type="button"
                  onClick={() => void bulkRestore(selectedNoteIds)}
                  title="Restore selected"
                  className="rounded p-1 hover:bg-[var(--color-hover)]"
                  style={{ color: 'var(--color-success)' }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openConfirm({
                      title: `Delete ${selectedNoteIds.length} notes permanently?`,
                      message: 'This action cannot be undone.',
                      confirmLabel: 'Delete Permanently',
                      danger: true,
                      onConfirm: () => bulkPermanentDelete(selectedNoteIds),
                    })
                  }
                  title="Delete permanently"
                  className="rounded p-1 hover:bg-[var(--color-danger-soft)]"
                  style={{ color: 'var(--color-danger)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setMoveOpen((v) => !v)}
                  title="Move selected to notebook"
                  className="rounded p-1 hover:bg-[var(--color-hover)]"
                  style={{ color: 'var(--color-text-primary)' }}
                >
                  <FolderInput className="h-3.5 w-3.5" />
                </button>
                {moveOpen && (
                  <div
                    className="absolute top-full right-0 z-30 mt-1 w-44 rounded-xl border p-1"
                    style={{
                      backgroundColor: 'var(--color-popover)',
                      borderColor: 'var(--color-border)',
                      boxShadow: 'var(--shadow-popover)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setMoveOpen(false)
                        void bulkMove(selectedNoteIds, null)
                      }}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-[var(--color-hover)]"
                      style={{ color: 'var(--color-text-secondary)' }}
                    >
                      No Notebook
                    </button>
                    {notebooks.map((nb) => (
                      <button
                        key={nb.id}
                        type="button"
                        onClick={() => {
                          setMoveOpen(false)
                          void bulkMove(selectedNoteIds, nb.id)
                        }}
                        className="w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-[var(--color-hover)]"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        {nb.name}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => void bulkDelete(selectedNoteIds)}
                  title="Move selected to Trash"
                  className="rounded p-1 hover:bg-[var(--color-danger-soft)]"
                  style={{ color: 'var(--color-danger)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={clearMultiSelect}
              title="Clear selection"
              className="rounded p-1 hover:bg-[var(--color-hover)]"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Notes list */}
      <div className="flex-1 overflow-y-auto px-2.5 pb-20">
        {notes.length === 0 ? (
          searchQuery.trim() ? (
            <EmptyState
              compact
              icon={Search}
              title="No matching notes"
              description={`No notes matched "${searchQuery}". Try another keyword or tag.`}
              actionLabel="Clear Search"
              onAction={() => setSearchQuery('')}
            />
          ) : activeSection === 'trash' ? (
            <EmptyState
              compact
              icon={Trash2}
              title="Trash is empty"
              description="Deleted notes appear here so you can restore them anytime."
            />
          ) : (
            <EmptyState
              compact
              icon={FilePlus}
              title="No notes here yet"
              description="Capture a thought, outline a plan, or start a new page."
              actionLabel="New Note"
              onAction={() => void createNote()}
            />
          )
        ) : (
          <div className="space-y-1">
            {pinnedNotes.length > 0 && (
              <div className="mb-3">
                <div
                  className="mb-1 flex items-center gap-1.5 px-2.5 text-[10px] font-semibold tracking-wider uppercase"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  <Pin className="h-2.5 w-2.5" />
                  Pinned
                </div>
                <div className="space-y-1">{pinnedNotes.map(renderNoteItem)}</div>
              </div>
            )}

            {pinnedNotes.length > 0 && regularNotes.length > 0 && (
              <div
                className="mb-1 px-2.5 text-[10px] font-semibold tracking-wider uppercase"
                style={{ color: 'var(--color-text-muted)' }}
              >
                Notes
              </div>
            )}
            <div className="space-y-1">{regularNotes.map(renderNoteItem)}</div>
          </div>
        )}
      </div>

      {/* Floating Circular New Note Button */}
      {activeSection !== 'trash' && (
        <button
          type="button"
          onClick={() => void createNote()}
          title="New Note (Ctrl+N)"
          aria-label="New Note"
          className="absolute right-4 bottom-4 flex h-12 w-12 items-center justify-center rounded-full transition-transform hover:scale-105 active:scale-95"
          style={{
            backgroundColor: 'var(--color-accent)',
            color: 'var(--color-accent-contrast)',
            boxShadow: 'var(--shadow-fab)',
          }}
        >
          <Plus className="h-5 w-5" strokeWidth={2.5} />
        </button>
      )}
    </section>
  )
}
