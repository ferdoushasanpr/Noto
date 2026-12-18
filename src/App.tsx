import { AlertTriangle, Loader2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ConfirmDialog } from './components/common/ConfirmDialog'
import { ContextMenu } from './components/common/ContextMenu'
import { ToastContainer } from './components/common/ToastContainer'
import { DeleteNotebookDialog } from './components/dialogs/DeleteNotebookDialog'
import { ExportDialog } from './components/dialogs/ExportDialog'
import { NotebookDialog } from './components/dialogs/NotebookDialog'
import { NoteInfoDialog } from './components/dialogs/NoteInfoDialog'
import { TagDialog } from './components/dialogs/TagDialog'
import { EditorPanel } from './components/editor/EditorPanel'
import { ResizableDivider } from './components/layout/ResizableDivider'
import { NotesPanel } from './components/notes/NotesPanel'
import { Sidebar } from './components/sidebar/Sidebar'
import { AllTagsView } from './components/views/AllTagsView'
import { FoldersView } from './components/views/FoldersView'
import { HelpView } from './components/views/HelpView'
import { SettingsView } from './components/views/SettingsView'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { useTheme } from './hooks/useTheme'
import { flushPendingEditorSave } from './services/editorFlush'
import { useNotoStore } from './stores/useNotoStore'

const MIN_SIDEBAR = 190
const MAX_SIDEBAR = 380
const MIN_NOTES_PANEL = 240
const MAX_NOTES_PANEL = 480

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val))
}

export default function App() {
  useTheme()
  useKeyboardShortcuts()

  const initialize = useNotoStore((s) => s.initialize)
  const initialized = useNotoStore((s) => s.initialized)
  const initError = useNotoStore((s) => s.initError)
  const activeSection = useNotoStore((s) => s.activeSection)
  const settings = useNotoStore((s) => s.settings)
  const updateSettings = useNotoStore((s) => s.updateSettings)

  const [sidebarDragWidth, setSidebarDragWidth] = useState<number | null>(null)
  const [notesDragWidth, setNotesDragWidth] = useState<number | null>(null)
  const sidebarWidth = sidebarDragWidth ?? settings.sidebarWidth
  const notesPanelWidth = notesDragWidth ?? settings.notesPanelWidth
  const sidebarWidthRef = useRef(sidebarWidth)
  const notesPanelWidthRef = useRef(notesPanelWidth)

  useEffect(() => {
    sidebarWidthRef.current = sidebarWidth
  }, [sidebarWidth])

  useEffect(() => {
    notesPanelWidthRef.current = notesPanelWidth
  }, [notesPanelWidth])

  useEffect(() => {
    void initialize()
  }, [initialize])

  // Flush any pending auto-saves cleanly when the Electron window is closing
  useEffect(() => {
    if (!window.noto) return
    return window.noto.system.onFlushBeforeClose(() => {
      void flushPendingEditorSave().finally(() => {
        window.noto.system.ackFlushBeforeClose()
      })
    })
  }, [])

  if (!initialized) {
    return (
      <div
        className="flex h-full w-full items-center justify-center"
        style={{ backgroundColor: 'var(--color-app-bg)', color: 'var(--color-text-secondary)' }}
      >
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    )
  }

  if (initError) {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center gap-3 p-8 text-center"
        style={{ backgroundColor: 'var(--color-app-bg)', color: 'var(--color-text-primary)' }}
      >
        <AlertTriangle className="h-8 w-8" style={{ color: 'var(--color-danger)' }} />
        <h1 className="text-lg font-bold">Could not start Noto</h1>
        <p className="max-w-md text-sm" style={{ color: 'var(--color-text-secondary)' }}>
          {initError}
        </p>
      </div>
    )
  }

  const isFullPaneView =
    activeSection === 'settings' ||
    activeSection === 'help' ||
    activeSection === 'tags' ||
    activeSection === 'folders'

  return (
    <div
      className="flex h-full w-full overflow-hidden"
      style={{ backgroundColor: 'var(--color-app-bg)' }}
    >
      {/* Left Sidebar */}
      {!settings.sidebarCollapsed && (
        <>
          <Sidebar width={sidebarWidth} />
          <ResizableDivider
            ariaLabel="Resize sidebar"
            onResize={(dx) =>
              setSidebarDragWidth((w) =>
                clamp((w ?? settings.sidebarWidth) + dx, MIN_SIDEBAR, MAX_SIDEBAR)
              )
            }
            onResizeEnd={() => {
              const next = sidebarWidthRef.current
              setSidebarDragWidth(null)
              void updateSettings({ sidebarWidth: next })
            }}
          />
        </>
      )}

      {/* Middle + Right Panels or Full View */}
      {isFullPaneView ? (
        activeSection === 'settings' ? (
          <SettingsView />
        ) : activeSection === 'help' ? (
          <HelpView />
        ) : activeSection === 'tags' ? (
          <AllTagsView />
        ) : (
          <FoldersView />
        )
      ) : (
        <>
          <NotesPanel width={notesPanelWidth} />
          <ResizableDivider
            ariaLabel="Resize notes panel"
            onResize={(dx) =>
              setNotesDragWidth((w) =>
                clamp((w ?? settings.notesPanelWidth) + dx, MIN_NOTES_PANEL, MAX_NOTES_PANEL)
              )
            }
            onResizeEnd={() => {
              const next = notesPanelWidthRef.current
              setNotesDragWidth(null)
              void updateSettings({ notesPanelWidth: next })
            }}
          />
          <EditorPanel />
        </>
      )}

      {/* Global Overlays */}
      <TagDialog />
      <NotebookDialog />
      <DeleteNotebookDialog />
      <NoteInfoDialog />
      <ExportDialog />
      <ConfirmDialog />
      <ContextMenu />
      <ToastContainer />
    </div>
  )
}
