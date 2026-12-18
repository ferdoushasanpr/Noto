import { dialog, type BrowserWindow } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import type { ImportNotesResult, Note } from '../../shared/types'
import { createNote } from '../database/repositories/notesRepo'
import {
  htmlToTiptapJson,
  markdownToTiptapJson,
  plainTextToTiptapJson,
} from './noteSerializer'

export async function importNotesFromDialog(
  parentWindow: BrowserWindow | null,
  notebookId: string | null = null
): Promise<ImportNotesResult> {
  const options: Electron.OpenDialogOptions = {
    title: 'Import Notes',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Supported Notes', extensions: ['md', 'markdown', 'txt', 'html', 'htm'] },
      { name: 'Markdown', extensions: ['md', 'markdown'] },
      { name: 'Plain Text', extensions: ['txt'] },
      { name: 'HTML', extensions: ['html', 'htm'] },
    ],
  }

  const result = parentWindow
    ? await dialog.showOpenDialog(parentWindow, options)
    : await dialog.showOpenDialog(options)

  if (result.canceled || result.filePaths.length === 0) {
    return { canceled: true, notes: [], errors: [] }
  }

  const importedNotes: Note[] = []
  const errors: string[] = []

  for (const filePath of result.filePaths) {
    try {
      const ext = path.extname(filePath).toLowerCase()
      const raw = fs.readFileSync(filePath, 'utf-8')
      let title = path.basename(filePath, ext).trim() || 'Imported Note'
      let contentJson: string

      if (ext === '.md' || ext === '.markdown') {
        const headingMatch = raw.match(/^\s*#\s+(.+)\s*(?:\r?\n|$)/)
        const body = headingMatch ? raw.slice(headingMatch[0].length) : raw
        if (headingMatch) {
          title = headingMatch[1].trim()
        }
        contentJson = markdownToTiptapJson(body)
      } else if (ext === '.html' || ext === '.htm') {
        const titleMatch = raw.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
        if (titleMatch && titleMatch[1].trim()) {
          title = titleMatch[1].trim()
        }
        contentJson = htmlToTiptapJson(raw)
      } else {
        contentJson = plainTextToTiptapJson(raw)
      }

      const note = createNote({
        title,
        content_json: contentJson,
        notebook_id: notebookId,
      })
      importedNotes.push(note)
    } catch (err) {
      errors.push(
        `${path.basename(filePath)}: ${err instanceof Error ? err.message : 'Failed to import'}`
      )
    }
  }

  return { canceled: false, notes: importedNotes, errors }
}
