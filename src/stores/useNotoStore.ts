import { create } from 'zustand'
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type CreateNoteInput,
  type ExportFormat,
  type NavSection,
  type Note,
  type Notebook,
  type ResolvedTheme,
  type SortDirection,
  type SortField,
  type Tag,
  type UpdateNoteInput,
} from '../../shared/types'
import { getApi, unwrap } from '../services/api'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

export interface ToastItem {
  id: string
  message: string
  type: 'info' | 'success' | 'error'
}

export interface ContextMenuItem {
  id: string
  label: string
  shortcut?: string
  danger?: boolean
  disabled?: boolean
  checked?: boolean
  dividerBefore?: boolean
  onClick?: () => void
}

export interface ContextMenuState {
  x: number
  y: number
  items: ContextMenuItem[]
}

export interface ConfirmState {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  onConfirm: () => void | Promise<void>
}

interface NotoState {
  initialized: boolean
  isLoading: boolean
  initError: string | null

  // Data
  notes: Note[]
  tags: Tag[]
  notebooks: Notebook[]
  settings: AppSettings
  systemTheme: ResolvedTheme

  // Navigation
  activeSection: NavSection
  activeNotebookId: string | null
  activeTagId: string | null
  searchQuery: string
  isSearching: boolean

  // Selection
  selectedNoteId: string | null
  selectedNoteIds: string[]
  focusTitleToken: number

  // Counts
  allNotesCount: number
  trashCount: number

  // Save state
  saveStatus: SaveStatus
  saveError: string | null

  // UI state
  toasts: ToastItem[]
  contextMenu: ContextMenuState | null
  confirmDialog: ConfirmState | null
  editingTags: boolean
  searchFocusToken: number
  newNotebookDialogOpen: boolean
  noteInfoOpen: boolean
  exportDialogOpen: boolean
  deleteNotebookTarget: Notebook | null
  editingTagTarget: Tag | null
  editingNotebookTarget: Notebook | null
  tagDialogOpen: boolean

  // Actions
  initialize: () => Promise<void>
  refreshMetadata: () => Promise<void>
  refreshNotes: () => Promise<void>
  setSection: (section: NavSection, options?: { notebookId?: string | null; tagId?: string | null }) => Promise<void>
  setSearchQuery: (query: string) => void
  runSearch: (query: string) => Promise<void>
  selectNote: (id: string | null, options?: { multi?: boolean; toggle?: boolean }) => void
  clearMultiSelect: () => void
  requestSearchFocus: () => void

  // Note mutations
  createNote: (input?: CreateNoteInput) => Promise<Note | null>
  updateNote: (input: UpdateNoteInput, options?: { silent?: boolean }) => Promise<Note | null>
  deleteNote: (id: string) => Promise<void>
  restoreNote: (id: string) => Promise<void>
  permanentDeleteNote: (id: string) => Promise<void>
  emptyTrash: () => Promise<void>
  duplicateNote: (id: string) => Promise<Note | null>
  bulkDelete: (ids: string[]) => Promise<void>
  bulkRestore: (ids: string[]) => Promise<void>
  bulkPermanentDelete: (ids: string[]) => Promise<void>
  bulkMove: (ids: string[], notebookId: string | null) => Promise<void>

  // Tag mutations
  createTag: (name: string, color?: string) => Promise<Tag | null>
  updateTag: (id: string, patch: { name?: string; color?: string }) => Promise<Tag | null>
  deleteTag: (id: string) => Promise<void>
  assignTag: (noteId: string, tagId: string) => Promise<void>
  removeTag: (noteId: string, tagId: string) => Promise<void>

  // Notebook mutations
  createNotebook: (name: string, color?: string, icon?: string) => Promise<Notebook | null>
  updateNotebook: (id: string, patch: { name?: string; color?: string; icon?: string }) => Promise<Notebook | null>
  deleteNotebook: (id: string) => Promise<void>

  // Settings
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>
  setSort: (sortField: SortField, sortDirection: SortDirection) => Promise<void>
  setSystemTheme: (theme: ResolvedTheme) => void

  // IO
  exportNote: (noteId: string, format: ExportFormat) => Promise<void>
  importNotes: () => Promise<void>

  // Save indicator
  setSaveStatus: (status: SaveStatus, error?: string | null) => void

  // UI helpers
  pushToast: (message: string, type?: ToastItem['type']) => void
  dismissToast: (id: string) => void
  openContextMenu: (x: number, y: number, items: ContextMenuItem[]) => void
  closeContextMenu: () => void
  openConfirm: (state: ConfirmState) => void
  closeConfirm: () => void
  setEditingTags: (editing: boolean) => void
  setNewNotebookDialogOpen: (open: boolean) => void
  setNoteInfoOpen: (open: boolean) => void
  setExportDialogOpen: (open: boolean) => void
  setDeleteNotebookTarget: (nb: Notebook | null) => void
  setEditingTagTarget: (tag: Tag | null) => void
  setEditingNotebookTarget: (nb: Notebook | null) => void
  setTagDialogOpen: (open: boolean) => void
  copyNoteLink: (noteId: string, title: string) => Promise<void>
}

let toastCounter = 0

export const useNotoStore = create<NotoState>((set, get) => ({
  initialized: false,
  isLoading: true,
  initError: null,

  notes: [],
  tags: [],
  notebooks: [],
  settings: DEFAULT_SETTINGS,
  systemTheme: window.noto?.initialTheme ?? 'light',

  activeSection: 'all',
  activeNotebookId: null,
  activeTagId: null,
  searchQuery: '',
  isSearching: false,

  selectedNoteId: null,
  selectedNoteIds: [],
  focusTitleToken: 0,

  allNotesCount: 0,
  trashCount: 0,

  saveStatus: 'idle',
  saveError: null,

  toasts: [],
  contextMenu: null,
  confirmDialog: null,
  editingTags: false,
  searchFocusToken: 0,
  newNotebookDialogOpen: false,
  noteInfoOpen: false,
  exportDialogOpen: false,
  deleteNotebookTarget: null,
  editingTagTarget: null,
  editingNotebookTarget: null,
  tagDialogOpen: false,

  initialize: async () => {
    try {
      const api = getApi()
      const [settingsRes, tagsRes, notebooksRes, allRes, trashRes, systemTheme] =
        await Promise.all([
          api.settings.getAll(),
          api.tags.list(),
          api.notebooks.list(),
          api.notes.list({ filter: 'all' }),
          api.notes.list({ filter: 'trash' }),
          api.system.getResolvedTheme(),
        ])

      const settings = unwrap(settingsRes)
      const tags = unwrap(tagsRes)
      const notebooks = unwrap(notebooksRes)
      const allNotes = unwrap(
        await api.notes.list({
          filter: 'all',
          sortField: settings.sortField,
          sortDirection: settings.sortDirection,
        })
      )
      const trashNotes = unwrap(trashRes)
      unwrap(allRes)

      let initialSelectedId: string | null = null
      if (settings.restoreLastOpenedNote && settings.lastOpenedNoteId) {
        const exists = allNotes.some((n) => n.id === settings.lastOpenedNoteId)
        if (exists) initialSelectedId = settings.lastOpenedNoteId
      }
      if (!initialSelectedId && allNotes.length > 0) {
        initialSelectedId = allNotes[0].id
      }

      set({
        initialized: true,
        isLoading: false,
        initError: null,
        settings,
        tags,
        notebooks,
        notes: allNotes,
        allNotesCount: allNotes.length,
        trashCount: trashNotes.length,
        selectedNoteId: initialSelectedId,
        systemTheme,
      })
    } catch (err) {
      set({
        initialized: true,
        isLoading: false,
        initError: err instanceof Error ? err.message : 'Failed to initialize Noto.',
      })
    }
  },

  refreshMetadata: async () => {
    const api = getApi()
    const [tagsRes, notebooksRes, allRes, trashRes] = await Promise.all([
      api.tags.list(),
      api.notebooks.list(),
      api.notes.list({ filter: 'all' }),
      api.notes.list({ filter: 'trash' }),
    ])
    set({
      tags: unwrap(tagsRes),
      notebooks: unwrap(notebooksRes),
      allNotesCount: unwrap(allRes).length,
      trashCount: unwrap(trashRes).length,
    })
  },

  refreshNotes: async () => {
    const { activeSection, activeNotebookId, activeTagId, searchQuery, settings } = get()
    const api = getApi()

    let notes: Note[]
    if (searchQuery.trim()) {
      notes = unwrap(
        await api.notes.search({
          query: searchQuery,
          includeTrash: activeSection === 'trash',
          sortField: settings.sortField,
          sortDirection: settings.sortDirection,
        })
      )
    } else if (activeSection === 'trash') {
      notes = unwrap(
        await api.notes.list({
          filter: 'trash',
          sortField: settings.sortField,
          sortDirection: settings.sortDirection,
        })
      )
    } else if (activeSection === 'notebook') {
      notes = unwrap(
        await api.notes.list({
          filter: 'notebook',
          notebookId: activeNotebookId,
          sortField: settings.sortField,
          sortDirection: settings.sortDirection,
        })
      )
    } else if (activeSection === 'tag' && activeTagId) {
      notes = unwrap(
        await api.notes.list({
          filter: 'tag',
          tagId: activeTagId,
          sortField: settings.sortField,
          sortDirection: settings.sortDirection,
        })
      )
    } else {
      notes = unwrap(
        await api.notes.list({
          filter: 'all',
          sortField: settings.sortField,
          sortDirection: settings.sortDirection,
        })
      )
    }

    const currentSelected = get().selectedNoteId
    const stillVisible =
      currentSelected && notes.some((n) => n.id === currentSelected)

    set({
      notes,
      isSearching: false,
      selectedNoteId: stillVisible ? currentSelected : notes[0]?.id ?? null,
    })
  },

  setSection: async (section, options) => {
    const prevQuery = get().searchQuery
    set({
      activeSection: section,
      activeNotebookId:
        section === 'notebook' ? (options?.notebookId ?? null) : null,
      activeTagId: section === 'tag' ? (options?.tagId ?? null) : null,
      searchQuery:
        section === 'settings' || section === 'help' || section === 'tags' || section === 'folders'
          ? ''
          : prevQuery && section !== get().activeSection
            ? ''
            : prevQuery,
      selectedNoteIds: [],
    })

    if (section === 'settings' || section === 'help' || section === 'tags' || section === 'folders') {
      return
    }
    await get().refreshNotes()
  },

  setSearchQuery: (query) => {
    set({ searchQuery: query, isSearching: Boolean(query.trim()) })
  },

  runSearch: async (query) => {
    const { activeSection, settings } = get()
    const api = getApi()
    if (!query.trim()) {
      await get().refreshNotes()
      return
    }
    const results = unwrap(
      await api.notes.search({
        query,
        includeTrash: activeSection === 'trash',
        sortField: settings.sortField,
        sortDirection: settings.sortDirection,
      })
    )
    const currentSelected = get().selectedNoteId
    const stillPresent = currentSelected && results.some((n) => n.id === currentSelected)
    set({
      notes: results,
      isSearching: false,
      selectedNoteId: stillPresent ? currentSelected : results[0]?.id ?? null,
    })
  },

  selectNote: (id, options) => {
    if (options?.toggle && id) {
      const current = get().selectedNoteIds
      const base = current.length > 0 ? current : get().selectedNoteId ? [get().selectedNoteId!] : []
      const exists = base.includes(id)
      const next = exists ? base.filter((x) => x !== id) : [...base, id]
      set({ selectedNoteIds: next, selectedNoteId: id })
      return
    }

    set({ selectedNoteId: id, selectedNoteIds: [] })
    if (id && get().settings.restoreLastOpenedNote) {
      void getApi().settings.update({ lastOpenedNoteId: id })
    }
  },

  clearMultiSelect: () => {
    set({ selectedNoteIds: [] })
  },

  requestSearchFocus: () => {
    set((s) => ({ searchFocusToken: s.searchFocusToken + 1 }))
  },

  createNote: async (input) => {
    try {
      const api = getApi()
      const { activeSection, activeNotebookId, activeTagId, settings } = get()
      const defaultNb =
        input?.notebook_id !== undefined
          ? input.notebook_id
          : activeSection === 'notebook'
            ? activeNotebookId
            : settings.defaultNotebookId

      const tagIds =
        input?.tag_ids ??
        (activeSection === 'tag' && activeTagId ? [activeTagId] : undefined)

      const note = unwrap(
        await api.notes.create({
          title: input?.title ?? 'New Note',
          content_json: input?.content_json,
          notebook_id: defaultNb,
          color: input?.color !== undefined ? input.color : settings.defaultNoteColor,
          is_pinned: input?.is_pinned,
          tag_ids: tagIds,
        })
      )

      // If we were in trash/settings/help/folders/tags, switch to All Notes
      const needsSwitch =
        activeSection === 'trash' ||
        activeSection === 'settings' ||
        activeSection === 'help' ||
        activeSection === 'tags' ||
        activeSection === 'folders'

      if (needsSwitch) {
        set({
          activeSection: 'all',
          activeNotebookId: null,
          activeTagId: null,
          searchQuery: '',
        })
      }

      await Promise.all([get().refreshNotes(), get().refreshMetadata()])
      set((s) => ({
        selectedNoteId: note.id,
        selectedNoteIds: [],
        focusTitleToken: s.focusTitleToken + 1,
        saveStatus: 'saved',
        saveError: null,
      }))
      void api.settings.update({ lastOpenedNoteId: note.id })
      return note
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to create note.', 'error')
      return null
    }
  },

  updateNote: async (input, options) => {
    try {
      const api = getApi()
      if (!options?.silent) {
        set({ saveStatus: 'saving', saveError: null })
      }
      const updated = unwrap(await api.notes.update(input))
      set((s) => ({
        notes: s.notes.map((n) => (n.id === updated.id ? updated : n)),
        saveStatus: 'saved',
        saveError: null,
      }))
      if (input.notebook_id !== undefined) {
        void get().refreshMetadata()
        if (get().activeSection === 'notebook') {
          void get().refreshNotes()
        }
      }
      if (input.is_pinned !== undefined) {
        void get().refreshNotes()
      }
      return updated
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save'
      set({ saveStatus: 'error', saveError: msg })
      if (!options?.silent) {
        get().pushToast(msg, 'error')
      }
      return null
    }
  },

  deleteNote: async (id) => {
    try {
      const api = getApi()
      unwrap(await api.notes.delete(id))
      await Promise.all([get().refreshNotes(), get().refreshMetadata()])
      get().pushToast('Note moved to Trash', 'info')
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to delete note.', 'error')
    }
  },

  restoreNote: async (id) => {
    try {
      const api = getApi()
      unwrap(await api.notes.restore(id))
      await Promise.all([get().refreshNotes(), get().refreshMetadata()])
      get().pushToast('Note restored', 'success')
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to restore note.', 'error')
    }
  },

  permanentDeleteNote: async (id) => {
    try {
      const api = getApi()
      unwrap(await api.notes.permanentDelete(id))
      await Promise.all([get().refreshNotes(), get().refreshMetadata()])
      get().pushToast('Note permanently deleted', 'info')
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to delete note.', 'error')
    }
  },

  emptyTrash: async () => {
    try {
      const api = getApi()
      const count = unwrap(await api.notes.emptyTrash())
      await Promise.all([get().refreshNotes(), get().refreshMetadata()])
      get().pushToast(`Deleted ${count} note${count === 1 ? '' : 's'} permanently`, 'info')
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to empty Trash.', 'error')
    }
  },

  duplicateNote: async (id) => {
    try {
      const api = getApi()
      const copy = unwrap(await api.notes.duplicate(id))
      await Promise.all([get().refreshNotes(), get().refreshMetadata()])
      set({ selectedNoteId: copy.id })
      get().pushToast('Note duplicated', 'success')
      return copy
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to duplicate note.', 'error')
      return null
    }
  },

  bulkDelete: async (ids) => {
    try {
      const count = unwrap(await getApi().notes.bulkDelete(ids))
      set({ selectedNoteIds: [] })
      await Promise.all([get().refreshNotes(), get().refreshMetadata()])
      get().pushToast(`Moved ${count} note${count === 1 ? '' : 's'} to Trash`, 'info')
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to delete notes.', 'error')
    }
  },

  bulkRestore: async (ids) => {
    try {
      const count = unwrap(await getApi().notes.bulkRestore(ids))
      set({ selectedNoteIds: [] })
      await Promise.all([get().refreshNotes(), get().refreshMetadata()])
      get().pushToast(`Restored ${count} note${count === 1 ? '' : 's'}`, 'success')
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to restore notes.', 'error')
    }
  },

  bulkPermanentDelete: async (ids) => {
    try {
      const count = unwrap(await getApi().notes.bulkPermanentDelete(ids))
      set({ selectedNoteIds: [] })
      await Promise.all([get().refreshNotes(), get().refreshMetadata()])
      get().pushToast(`Permanently deleted ${count} note${count === 1 ? '' : 's'}`, 'info')
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to delete notes.', 'error')
    }
  },

  bulkMove: async (ids, notebookId) => {
    try {
      const count = unwrap(await getApi().notes.bulkMove(ids, notebookId))
      set({ selectedNoteIds: [] })
      await Promise.all([get().refreshNotes(), get().refreshMetadata()])
      get().pushToast(`Moved ${count} note${count === 1 ? '' : 's'}`, 'success')
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to move notes.', 'error')
    }
  },

  createTag: async (name, color) => {
    try {
      const tag = unwrap(await getApi().tags.create({ name, color }))
      await get().refreshMetadata()
      get().pushToast(`Created tag #${tag.name}`, 'success')
      return tag
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to create tag.', 'error')
      return null
    }
  },

  updateTag: async (id, patch) => {
    try {
      const tag = unwrap(await getApi().tags.update({ id, ...patch }))
      await Promise.all([get().refreshMetadata(), get().refreshNotes()])
      return tag
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to update tag.', 'error')
      return null
    }
  },

  deleteTag: async (id) => {
    try {
      unwrap(await getApi().tags.delete(id))
      if (get().activeSection === 'tag' && get().activeTagId === id) {
        set({ activeSection: 'all', activeTagId: null })
      }
      await Promise.all([get().refreshMetadata(), get().refreshNotes()])
      get().pushToast('Tag deleted', 'info')
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to delete tag.', 'error')
    }
  },

  assignTag: async (noteId, tagId) => {
    try {
      const updated = unwrap(await getApi().tags.assign(noteId, tagId))
      set((s) => ({
        notes: s.notes.map((n) => (n.id === updated.id ? updated : n)),
      }))
      await get().refreshMetadata()
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to assign tag.', 'error')
    }
  },

  removeTag: async (noteId, tagId) => {
    try {
      const updated = unwrap(await getApi().tags.remove(noteId, tagId))
      set((s) => ({
        notes: s.notes.map((n) => (n.id === updated.id ? updated : n)),
      }))
      await get().refreshMetadata()
      if (get().activeSection === 'tag' && get().activeTagId === tagId) {
        await get().refreshNotes()
      }
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to remove tag.', 'error')
    }
  },

  createNotebook: async (name, color, icon) => {
    try {
      const nb = unwrap(await getApi().notebooks.create({ name, color, icon }))
      await get().refreshMetadata()
      get().pushToast(`Created notebook "${nb.name}"`, 'success')
      return nb
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to create notebook.', 'error')
      return null
    }
  },

  updateNotebook: async (id, patch) => {
    try {
      const nb = unwrap(await getApi().notebooks.update({ id, ...patch }))
      await get().refreshMetadata()
      return nb
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to update notebook.', 'error')
      return null
    }
  },

  deleteNotebook: async (id) => {
    try {
      unwrap(await getApi().notebooks.delete({ id, moveNotesToUnassigned: true }))
      if (get().activeSection === 'notebook' && get().activeNotebookId === id) {
        set({ activeSection: 'all', activeNotebookId: null })
      }
      await Promise.all([get().refreshMetadata(), get().refreshNotes()])
      get().pushToast('Notebook deleted. Notes moved to No Notebook.', 'info')
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to delete notebook.', 'error')
    }
  },

  updateSettings: async (patch) => {
    set((s) => ({ settings: { ...s.settings, ...patch } }))
    try {
      const updated = unwrap(await getApi().settings.update(patch))
      set({ settings: updated })
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to save settings.', 'error')
    }
  },

  setSort: async (sortField, sortDirection) => {
    await get().updateSettings({ sortField, sortDirection })
    await get().refreshNotes()
  },

  setSystemTheme: (theme) => set({ systemTheme: theme }),

  exportNote: async (noteId, format) => {
    try {
      const res = unwrap(await getApi().io.exportNote({ noteId, format }))
      if (!res.canceled) {
        get().pushToast(`Exported note as .${format}`, 'success')
      }
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Export failed.', 'error')
    }
  },

  importNotes: async () => {
    try {
      const { activeSection, activeNotebookId } = get()
      const nbId = activeSection === 'notebook' ? activeNotebookId : null
      const res = unwrap(await getApi().io.importNotes(nbId))
      if (res.canceled) return
      if (res.notes.length > 0) {
        await Promise.all([get().refreshNotes(), get().refreshMetadata()])
        set({ selectedNoteId: res.notes[0].id })
        get().pushToast(
          `Imported ${res.notes.length} note${res.notes.length === 1 ? '' : 's'}`,
          'success'
        )
      }
      if (res.errors.length > 0) {
        get().pushToast(res.errors[0], 'error')
      }
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Import failed.', 'error')
    }
  },

  setSaveStatus: (status, error = null) => set({ saveStatus: status, saveError: error }),

  pushToast: (message, type = 'info') => {
    const id = `toast-${++toastCounter}`
    set((s) => ({ toasts: [...s.toasts, { id, message, type }] }))
    setTimeout(() => {
      get().dismissToast(id)
    }, 3200)
  },

  dismissToast: (id) => {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
  },

  openContextMenu: (x, y, items) => set({ contextMenu: { x, y, items } }),
  closeContextMenu: () => set({ contextMenu: null }),

  openConfirm: (state) => set({ confirmDialog: state }),
  closeConfirm: () => set({ confirmDialog: null }),

  setEditingTags: (editing) => set({ editingTags: editing }),
  setNewNotebookDialogOpen: (open) => set({ newNotebookDialogOpen: open }),
  setNoteInfoOpen: (open) => set({ noteInfoOpen: open }),
  setExportDialogOpen: (open) => set({ exportDialogOpen: open }),
  setDeleteNotebookTarget: (nb) => set({ deleteNotebookTarget: nb }),
  setEditingTagTarget: (tag) => set({ editingTagTarget: tag }),
  setEditingNotebookTarget: (nb) => set({ editingNotebookTarget: nb }),
  setTagDialogOpen: (open) => set({ tagDialogOpen: open }),

  copyNoteLink: async (noteId, title) => {
    try {
      const link = `noto://note/${noteId}`
      unwrap(await getApi().system.copyText(link))
      get().pushToast(`Copied link to "${title || 'Untitled'}"`, 'success')
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Failed to copy link.', 'error')
    }
  },
}))
