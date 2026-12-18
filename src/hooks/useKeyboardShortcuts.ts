import { useEffect } from 'react'
import { flushPendingEditorSave } from '../services/editorFlush'
import { useNotoStore } from '../stores/useNotoStore'

export function useKeyboardShortcuts() {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      const key = e.key.toLowerCase()
      const state = useNotoStore.getState()

      // Ignore global Delete when user is typing inside an input/textarea/editor
      const activeEl = document.activeElement
      const isEditingText =
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        (activeEl instanceof HTMLElement && activeEl.isContentEditable)

      if (mod && !e.shiftKey && key === 'n') {
        e.preventDefault()
        void state.createNote()
        return
      }

      if (mod && e.shiftKey && key === 'n') {
        e.preventDefault()
        state.setNewNotebookDialogOpen(true)
        return
      }

      if (mod && !e.shiftKey && key === 'f') {
        e.preventDefault()
        if (
          state.activeSection === 'settings' ||
          state.activeSection === 'help' ||
          state.activeSection === 'tags' ||
          state.activeSection === 'folders'
        ) {
          void state.setSection('all').then(() => state.requestSearchFocus())
        } else {
          state.requestSearchFocus()
        }
        return
      }

      if (mod && !e.shiftKey && key === 's') {
        e.preventDefault()
        void flushPendingEditorSave().then(() => {
          state.pushToast('All changes saved', 'success')
        })
        return
      }

      if (mod && key === ',') {
        e.preventDefault()
        void state.setSection('settings')
        return
      }

      if (e.key === 'Escape') {
        if (state.contextMenu) {
          state.closeContextMenu()
          return
        }
        if (state.confirmDialog) {
          state.closeConfirm()
          return
        }
        if (state.selectedNoteIds.length > 0) {
          state.clearMultiSelect()
        }
        return
      }

      if (e.key === 'Delete' && !isEditingText && !mod && state.selectedNoteId) {
        const note = state.notes.find((n) => n.id === state.selectedNoteId)
        if (!note) return
        e.preventDefault()
        if (note.is_deleted) {
          state.openConfirm({
            title: 'Delete permanently?',
            message: `"${note.title || 'Untitled Note'}" will be permanently deleted.`,
            confirmLabel: 'Delete Permanently',
            danger: true,
            onConfirm: () => state.permanentDeleteNote(note.id),
          })
        } else if (state.settings.confirmBeforeDelete) {
          state.openConfirm({
            title: 'Move note to Trash?',
            message: `"${note.title || 'Untitled Note'}" will be moved to Trash.`,
            confirmLabel: 'Move to Trash',
            danger: true,
            onConfirm: () => state.deleteNote(note.id),
          })
        } else {
          void state.deleteNote(note.id)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])
}
