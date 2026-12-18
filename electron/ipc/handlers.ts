import { app, BrowserWindow, clipboard, ipcMain, nativeTheme, shell } from 'electron'
import type { z } from 'zod'
import { IPC } from '../../shared/channels'
import type { AppInfo, IpcResponse, ResolvedTheme } from '../../shared/types'
import { getDatabasePath } from '../database/connection'
import {
  createNotebook,
  deleteNotebook,
  listNotebooks,
  updateNotebook,
} from '../database/repositories/notebooksRepo'
import {
  assignTagToNote,
  bulkDeleteNotes,
  bulkMoveNotes,
  bulkPermanentDeleteNotes,
  bulkRestoreNotes,
  createNote,
  duplicateNote,
  emptyTrash,
  getNoteById,
  listNotes,
  permanentDeleteNote,
  removeTagFromNote,
  restoreNote,
  searchNotes,
  softDeleteNote,
  updateNote,
} from '../database/repositories/notesRepo'
import { getAllSettings, updateSettings } from '../database/repositories/settingsRepo'
import { createTag, deleteTag, listTags, updateTag } from '../database/repositories/tagsRepo'
import { isSafeExternalUrl } from '../security'
import {
  deleteAttachment,
  listNoteAttachments,
  pickAndSaveImage,
  saveImageFromBuffer,
} from '../services/attachmentService'
import { exportNoteToFile } from '../services/exportService'
import { importNotesFromDialog } from '../services/importService'
import {
  bulkIdsSchema,
  bulkMoveSchema,
  copyTextSchema,
  createNotebookInputSchema,
  createNoteInputSchema,
  createTagInputSchema,
  deleteNotebookInputSchema,
  exportNoteInputSchema,
  idParamSchema,
  listNotesParamsSchema,
  noteTagPairSchema,
  optionalNotebookIdSchema,
  saveImageBufferInputSchema,
  searchNotesParamsSchema,
  settingsPatchSchema,
  updateNotebookInputSchema,
  updateNoteInputSchema,
  updateTagInputSchema,
  urlStringSchema,
} from './validators'

function resolveTheme(mode: 'light' | 'dark' | 'system'): ResolvedTheme {
  if (mode === 'system') {
    return nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
  }
  return mode
}

function handleSafe<T>(
  channel: string,
  handler: (event: Electron.IpcMainInvokeEvent, ...args: unknown[]) => Promise<T> | T
): void {
  ipcMain.handle(channel, async (event, ...args): Promise<IpcResponse<T>> => {
    try {
      const data = await handler(event, ...args)
      return { ok: true, data }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred.'
      console.error(`[IPC:${channel}]`, err)
      return { ok: false, error: message }
    }
  })
}

function parseOrThrow<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) {
    const issue = result.error.issues[0]
    throw new Error(`Invalid input: ${issue?.path.join('.') || 'payload'} ${issue?.message ?? ''}`.trim())
  }
  return result.data
}

export function registerIpcHandlers(getMainWindow: () => BrowserWindow | null): void {
  // Window controls
  ipcMain.handle(IPC.WINDOW_CLOSE, (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) ?? getMainWindow()
    win?.close()
  })

  ipcMain.handle(IPC.WINDOW_MINIMIZE, (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) ?? getMainWindow()
    win?.minimize()
  })

  ipcMain.handle(IPC.WINDOW_TOGGLE_MAXIMIZE, (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) ?? getMainWindow()
    if (!win) return false
    if (win.isMaximized()) {
      win.unmaximize()
      return false
    } else {
      win.maximize()
      return true
    }
  })

  ipcMain.handle(IPC.WINDOW_IS_MAXIMIZED, (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) ?? getMainWindow()
    return win?.isMaximized() ?? false
  })

  // Notes
  handleSafe(IPC.NOTES_LIST, (_e, rawParams) => {
    const params = parseOrThrow(listNotesParamsSchema, rawParams)
    return listNotes(params)
  })

  handleSafe(IPC.NOTES_GET, (_e, rawId) => {
    const id = parseOrThrow(idParamSchema, rawId)
    return getNoteById(id)
  })

  handleSafe(IPC.NOTES_CREATE, (_e, rawInput) => {
    const input = parseOrThrow(createNoteInputSchema, rawInput)
    return createNote(input)
  })

  handleSafe(IPC.NOTES_UPDATE, (_e, rawInput) => {
    const input = parseOrThrow(updateNoteInputSchema, rawInput)
    return updateNote(input)
  })

  handleSafe(IPC.NOTES_DELETE, (_e, rawId) => {
    const id = parseOrThrow(idParamSchema, rawId)
    return softDeleteNote(id)
  })

  handleSafe(IPC.NOTES_RESTORE, (_e, rawId) => {
    const id = parseOrThrow(idParamSchema, rawId)
    return restoreNote(id)
  })

  handleSafe(IPC.NOTES_PERMANENT_DELETE, (_e, rawId) => {
    const id = parseOrThrow(idParamSchema, rawId)
    return permanentDeleteNote(id)
  })

  handleSafe(IPC.NOTES_EMPTY_TRASH, () => {
    return emptyTrash()
  })

  handleSafe(IPC.NOTES_DUPLICATE, (_e, rawId) => {
    const id = parseOrThrow(idParamSchema, rawId)
    return duplicateNote(id)
  })

  handleSafe(IPC.NOTES_SEARCH, (_e, rawParams) => {
    const params = parseOrThrow(searchNotesParamsSchema, rawParams)
    return searchNotes(params)
  })

  handleSafe(IPC.NOTES_BULK_DELETE, (_e, rawIds) => {
    const ids = parseOrThrow(bulkIdsSchema, rawIds)
    return bulkDeleteNotes(ids)
  })

  handleSafe(IPC.NOTES_BULK_RESTORE, (_e, rawIds) => {
    const ids = parseOrThrow(bulkIdsSchema, rawIds)
    return bulkRestoreNotes(ids)
  })

  handleSafe(IPC.NOTES_BULK_PERMANENT_DELETE, (_e, rawIds) => {
    const ids = parseOrThrow(bulkIdsSchema, rawIds)
    return bulkPermanentDeleteNotes(ids)
  })

  handleSafe(IPC.NOTES_BULK_MOVE, (_e, rawPayload) => {
    const payload = parseOrThrow(bulkMoveSchema, rawPayload)
    return bulkMoveNotes(payload.ids, payload.notebookId)
  })

  // Tags
  handleSafe(IPC.TAGS_LIST, () => listTags())

  handleSafe(IPC.TAGS_CREATE, (_e, rawInput) => {
    const input = parseOrThrow(createTagInputSchema, rawInput)
    return createTag(input)
  })

  handleSafe(IPC.TAGS_UPDATE, (_e, rawInput) => {
    const input = parseOrThrow(updateTagInputSchema, rawInput)
    return updateTag(input)
  })

  handleSafe(IPC.TAGS_DELETE, (_e, rawId) => {
    const id = parseOrThrow(idParamSchema, rawId)
    return deleteTag(id)
  })

  handleSafe(IPC.TAGS_ASSIGN, (_e, rawPayload) => {
    const pair = parseOrThrow(noteTagPairSchema, rawPayload)
    return assignTagToNote(pair.noteId, pair.tagId)
  })

  handleSafe(IPC.TAGS_REMOVE, (_e, rawPayload) => {
    const pair = parseOrThrow(noteTagPairSchema, rawPayload)
    return removeTagFromNote(pair.noteId, pair.tagId)
  })

  // Notebooks
  handleSafe(IPC.NOTEBOOKS_LIST, () => listNotebooks())

  handleSafe(IPC.NOTEBOOKS_CREATE, (_e, rawInput) => {
    const input = parseOrThrow(createNotebookInputSchema, rawInput)
    return createNotebook(input)
  })

  handleSafe(IPC.NOTEBOOKS_UPDATE, (_e, rawInput) => {
    const input = parseOrThrow(updateNotebookInputSchema, rawInput)
    return updateNotebook(input)
  })

  handleSafe(IPC.NOTEBOOKS_DELETE, (_e, rawInput) => {
    const input = parseOrThrow(deleteNotebookInputSchema, rawInput)
    return deleteNotebook(input)
  })

  // Attachments
  handleSafe(IPC.ATTACHMENTS_PICK_IMAGE, (event, rawNoteId) => {
    const noteId = parseOrThrow(idParamSchema, rawNoteId)
    const win = BrowserWindow.fromWebContents(event.sender) ?? getMainWindow()
    return pickAndSaveImage(win, noteId)
  })

  handleSafe(IPC.ATTACHMENTS_SAVE_BUFFER, (_e, rawInput) => {
    const input = parseOrThrow(saveImageBufferInputSchema, rawInput)
    return saveImageFromBuffer(input)
  })

  handleSafe(IPC.ATTACHMENTS_LIST_FOR_NOTE, (_e, rawNoteId) => {
    const noteId = parseOrThrow(idParamSchema, rawNoteId)
    return listNoteAttachments(noteId)
  })

  handleSafe(IPC.ATTACHMENTS_DELETE, (_e, rawId) => {
    const id = parseOrThrow(idParamSchema, rawId)
    return deleteAttachment(id)
  })

  // Settings
  handleSafe(IPC.SETTINGS_GET_ALL, () => getAllSettings())

  handleSafe(IPC.SETTINGS_UPDATE, (_e, rawPatch) => {
    const patch = parseOrThrow(settingsPatchSchema, rawPatch)
    const updated = updateSettings(patch)
    if (patch.theme !== undefined) {
      nativeTheme.themeSource = patch.theme
      const win = getMainWindow()
      if (win && !win.isDestroyed()) {
        const resolved = resolveTheme(updated.theme)
        win.setBackgroundColor(resolved === 'dark' ? '#171B1D' : '#E8E7E3')
      }
    }
    return updated
  })

  // Import / Export
  handleSafe(IPC.EXPORT_NOTE, (event, rawInput) => {
    const input = parseOrThrow(exportNoteInputSchema, rawInput)
    const win = BrowserWindow.fromWebContents(event.sender) ?? getMainWindow()
    return exportNoteToFile(win, input)
  })

  handleSafe(IPC.IMPORT_NOTES, (event, rawNotebookId) => {
    const notebookId = parseOrThrow(optionalNotebookIdSchema, rawNotebookId) ?? null
    const win = BrowserWindow.fromWebContents(event.sender) ?? getMainWindow()
    return importNotesFromDialog(win, notebookId)
  })

  // System / App
  handleSafe(IPC.SYSTEM_OPEN_EXTERNAL, async (_e, rawUrl) => {
    const url = parseOrThrow(urlStringSchema, rawUrl)
    if (!isSafeExternalUrl(url)) {
      throw new Error('Blocked unsafe URL protocol.')
    }
    await shell.openExternal(url)
    return true
  })

  handleSafe(IPC.SYSTEM_COPY_TEXT, (_e, rawText) => {
    const text = parseOrThrow(copyTextSchema, rawText)
    clipboard.writeText(text)
    return true
  })

  handleSafe(IPC.SYSTEM_GET_APP_INFO, (): AppInfo => {
    return {
      name: 'Noto',
      version: app.getVersion(),
      electronVersion: process.versions.electron ?? '',
      chromeVersion: process.versions.chrome ?? '',
      nodeVersion: process.versions.node ?? '',
      platform: process.platform,
      userDataPath: app.getPath('userData'),
      databasePath: getDatabasePath(),
    }
  })

  ipcMain.handle(IPC.SYSTEM_GET_THEME, () => {
    const settings = getAllSettings()
    return resolveTheme(settings.theme)
  })
}
