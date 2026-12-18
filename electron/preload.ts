import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/channels'
import type { NotoAPI, ResolvedTheme } from '../shared/types'

function readInitialThemeArg(): ResolvedTheme {
  const arg = process.argv.find((a) => a.startsWith('--noto-theme='))
  if (arg === '--noto-theme=dark') return 'dark'
  return 'light'
}

const initialTheme = readInitialThemeArg()

const api: NotoAPI = {
  initialTheme,

  window: {
    close: () => ipcRenderer.invoke(IPC.WINDOW_CLOSE),
    minimize: () => ipcRenderer.invoke(IPC.WINDOW_MINIMIZE),
    toggleMaximize: () => ipcRenderer.invoke(IPC.WINDOW_TOGGLE_MAXIMIZE),
    isMaximized: () => ipcRenderer.invoke(IPC.WINDOW_IS_MAXIMIZED),
    onMaximizedChanged: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, maximized: boolean) => cb(maximized)
      ipcRenderer.on(IPC.WINDOW_MAXIMIZED_CHANGED, listener)
      return () => ipcRenderer.removeListener(IPC.WINDOW_MAXIMIZED_CHANGED, listener)
    },
  },

  notes: {
    list: (params) => ipcRenderer.invoke(IPC.NOTES_LIST, params),
    get: (id) => ipcRenderer.invoke(IPC.NOTES_GET, id),
    create: (input) => ipcRenderer.invoke(IPC.NOTES_CREATE, input),
    update: (input) => ipcRenderer.invoke(IPC.NOTES_UPDATE, input),
    delete: (id) => ipcRenderer.invoke(IPC.NOTES_DELETE, id),
    restore: (id) => ipcRenderer.invoke(IPC.NOTES_RESTORE, id),
    permanentDelete: (id) => ipcRenderer.invoke(IPC.NOTES_PERMANENT_DELETE, id),
    emptyTrash: () => ipcRenderer.invoke(IPC.NOTES_EMPTY_TRASH),
    duplicate: (id) => ipcRenderer.invoke(IPC.NOTES_DUPLICATE, id),
    search: (params) => ipcRenderer.invoke(IPC.NOTES_SEARCH, params),
    bulkDelete: (ids) => ipcRenderer.invoke(IPC.NOTES_BULK_DELETE, ids),
    bulkRestore: (ids) => ipcRenderer.invoke(IPC.NOTES_BULK_RESTORE, ids),
    bulkPermanentDelete: (ids) => ipcRenderer.invoke(IPC.NOTES_BULK_PERMANENT_DELETE, ids),
    bulkMove: (ids, notebookId) => ipcRenderer.invoke(IPC.NOTES_BULK_MOVE, { ids, notebookId }),
  },

  tags: {
    list: () => ipcRenderer.invoke(IPC.TAGS_LIST),
    create: (input) => ipcRenderer.invoke(IPC.TAGS_CREATE, input),
    update: (input) => ipcRenderer.invoke(IPC.TAGS_UPDATE, input),
    delete: (id) => ipcRenderer.invoke(IPC.TAGS_DELETE, id),
    assign: (noteId, tagId) => ipcRenderer.invoke(IPC.TAGS_ASSIGN, { noteId, tagId }),
    remove: (noteId, tagId) => ipcRenderer.invoke(IPC.TAGS_REMOVE, { noteId, tagId }),
  },

  notebooks: {
    list: () => ipcRenderer.invoke(IPC.NOTEBOOKS_LIST),
    create: (input) => ipcRenderer.invoke(IPC.NOTEBOOKS_CREATE, input),
    update: (input) => ipcRenderer.invoke(IPC.NOTEBOOKS_UPDATE, input),
    delete: (input) => ipcRenderer.invoke(IPC.NOTEBOOKS_DELETE, input),
  },

  attachments: {
    pickImage: (noteId) => ipcRenderer.invoke(IPC.ATTACHMENTS_PICK_IMAGE, noteId),
    saveBuffer: (input) => ipcRenderer.invoke(IPC.ATTACHMENTS_SAVE_BUFFER, input),
    listForNote: (noteId) => ipcRenderer.invoke(IPC.ATTACHMENTS_LIST_FOR_NOTE, noteId),
    delete: (id) => ipcRenderer.invoke(IPC.ATTACHMENTS_DELETE, id),
  },

  settings: {
    getAll: () => ipcRenderer.invoke(IPC.SETTINGS_GET_ALL),
    update: (patch) => ipcRenderer.invoke(IPC.SETTINGS_UPDATE, patch),
  },

  io: {
    exportNote: (input) => ipcRenderer.invoke(IPC.EXPORT_NOTE, input),
    importNotes: (notebookId) => ipcRenderer.invoke(IPC.IMPORT_NOTES, notebookId),
  },

  system: {
    openExternal: (url) => ipcRenderer.invoke(IPC.SYSTEM_OPEN_EXTERNAL, url),
    copyText: (text) => ipcRenderer.invoke(IPC.SYSTEM_COPY_TEXT, text),
    getAppInfo: () => ipcRenderer.invoke(IPC.SYSTEM_GET_APP_INFO),
    getResolvedTheme: () => ipcRenderer.invoke(IPC.SYSTEM_GET_THEME),
    onSystemThemeChanged: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, theme: ResolvedTheme) => cb(theme)
      ipcRenderer.on(IPC.SYSTEM_THEME_CHANGED, listener)
      return () => ipcRenderer.removeListener(IPC.SYSTEM_THEME_CHANGED, listener)
    },
    onFlushBeforeClose: (cb) => {
      const listener = () => cb()
      ipcRenderer.on(IPC.SYSTEM_FLUSH_BEFORE_CLOSE, listener)
      return () => ipcRenderer.removeListener(IPC.SYSTEM_FLUSH_BEFORE_CLOSE, listener)
    },
    ackFlushBeforeClose: () => ipcRenderer.send(IPC.SYSTEM_FLUSH_ACK),
  },
}

contextBridge.exposeInMainWorld('noto', api)
