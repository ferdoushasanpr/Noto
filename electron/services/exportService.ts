import { BrowserWindow, dialog } from 'electron'
import fs from 'node:fs'
import type { ExportNoteInput, ExportResult } from '../../shared/types'
import { getNotebookById } from '../database/repositories/notebooksRepo'
import { getNoteById } from '../database/repositories/notesRepo'
import { resolveSafeAttachmentPath, sanitizeFileName } from '../security'
import { getAttachmentsDir, getMimeTypeForFile } from './attachmentService'
import {
  extractPlainTextFromJson,
  tiptapJsonToHtml,
  tiptapJsonToMarkdown,
} from './noteSerializer'

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function inlineLocalImagesForExport(html: string): string {
  const dir = getAttachmentsDir()
  return html.replace(/src="noto-asset:\/\/media\/([^"]+)"/g, (full, encodedName: string) => {
    try {
      const fileName = decodeURIComponent(encodedName)
      const safePath = resolveSafeAttachmentPath(dir, fileName)
      if (!safePath || !fs.existsSync(safePath)) return full
      const data = fs.readFileSync(safePath)
      const mime = getMimeTypeForFile(safePath)
      return `src="data:${mime};base64,${data.toString('base64')}"`
    } catch {
      return full
    }
  })
}

function buildStyledHtmlDocument(params: {
  title: string
  bodyHtml: string
  notebookName: string
  tags: string[]
  updatedAt: string
}): string {
  const tagsHtml = params.tags
    .map((t) => `<span class="tag">#${escapeHtml(t)}</span>`)
    .join(' ')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(params.title)}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #242424;
      background: #FFFFFF;
      max-width: 760px;
      margin: 48px auto;
      padding: 0 28px;
      line-height: 1.68;
      font-size: 15px;
    }
    h1.doc-title {
      font-size: 2rem;
      line-height: 1.25;
      margin: 0 0 10px 0;
      font-weight: 700;
      color: #242424;
    }
    .meta {
      font-size: 13px;
      color: #888780;
      padding-bottom: 18px;
      margin-bottom: 24px;
      border-bottom: 1px solid #E4E1D8;
    }
    .tag {
      display: inline-block;
      background: #F4F1E8;
      color: #55544E;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 12px;
      margin-right: 6px;
      margin-top: 6px;
    }
    h1, h2, h3 { color: #242424; margin-top: 1.5em; margin-bottom: 0.5em; }
    blockquote {
      border-left: 3px solid #F5CF55;
      margin: 1em 0;
      padding: 0.35em 1em;
      color: #5A5953;
      background: #FFFDF8;
    }
    pre {
      background: #F4F1E8;
      padding: 14px 16px;
      border-radius: 8px;
      overflow-x: auto;
      font-size: 13px;
    }
    code {
      background: #F4F1E8;
      padding: 2px 5px;
      border-radius: 4px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.9em;
    }
    pre code { background: none; padding: 0; }
    img { max-width: 100%; height: auto; border-radius: 8px; }
    ul.task-list { list-style: none; padding-left: 4px; }
    li.task-item { display: flex; align-items: flex-start; gap: 8px; margin: 4px 0; }
    a { color: #2563EB; text-decoration: underline; }
    hr { border: none; border-top: 1px solid #E4E1D8; margin: 24px 0; }
  </style>
</head>
<body>
  <h1 class="doc-title">${escapeHtml(params.title)}</h1>
  <div class="meta">
    <div>${escapeHtml(params.updatedAt)} &bull; ${escapeHtml(params.notebookName)}</div>
    ${tagsHtml ? `<div>${tagsHtml}</div>` : ''}
  </div>
  <main>${params.bodyHtml}</main>
</body>
</html>`
}

export async function exportNoteToFile(
  parentWindow: BrowserWindow | null,
  input: ExportNoteInput
): Promise<ExportResult> {
  const note = getNoteById(input.noteId)
  if (!note) {
    throw new Error('Note not found.')
  }

  const safeTitle = sanitizeFileName(note.title || 'Untitled Note')
  const filterMap: Record<ExportNoteInput['format'], Electron.FileFilter[]> = {
    md: [{ name: 'Markdown', extensions: ['md'] }],
    txt: [{ name: 'Plain Text', extensions: ['txt'] }],
    html: [{ name: 'HTML Document', extensions: ['html'] }],
    pdf: [{ name: 'PDF Document', extensions: ['pdf'] }],
  }

  const saveOptions: Electron.SaveDialogOptions = {
    title: 'Export Note',
    defaultPath: `${safeTitle}.${input.format}`,
    filters: filterMap[input.format],
  }

  const dialogResult = parentWindow
    ? await dialog.showSaveDialog(parentWindow, saveOptions)
    : await dialog.showSaveDialog(saveOptions)

  if (dialogResult.canceled || !dialogResult.filePath) {
    return { canceled: true }
  }

  const targetPath = dialogResult.filePath
  const notebook = note.notebook_id ? getNotebookById(note.notebook_id) : null
  const notebookName = notebook?.name ?? 'No Notebook'
  const updatedFormatted = new Date(note.updated_at).toLocaleString()

  if (input.format === 'md') {
    const mdBody = tiptapJsonToMarkdown(note.content_json)
    const tagLine =
      note.tags.length > 0 ? `\n\nTags: ${note.tags.map((t) => `#${t.name}`).join(' ')}` : ''
    const content = `# ${note.title}\n\n${mdBody}${tagLine}\n`
    fs.writeFileSync(targetPath, content, 'utf-8')
  } else if (input.format === 'txt') {
    const textBody = extractPlainTextFromJson(note.content_json)
    const content = `${note.title}\n${'='.repeat(Math.min(60, Math.max(8, note.title.length)))}\n${updatedFormatted} | ${notebookName}\n\n${textBody}\n`
    fs.writeFileSync(targetPath, content, 'utf-8')
  } else if (input.format === 'html') {
    const bodyHtml = inlineLocalImagesForExport(tiptapJsonToHtml(note.content_json))
    const html = buildStyledHtmlDocument({
      title: note.title,
      bodyHtml,
      notebookName,
      tags: note.tags.map((t) => t.name),
      updatedAt: updatedFormatted,
    })
    fs.writeFileSync(targetPath, html, 'utf-8')
  } else if (input.format === 'pdf') {
    const bodyHtml = inlineLocalImagesForExport(tiptapJsonToHtml(note.content_json))
    const html = buildStyledHtmlDocument({
      title: note.title,
      bodyHtml,
      notebookName,
      tags: note.tags.map((t) => t.name),
      updatedAt: updatedFormatted,
    })

    const printWindow = new BrowserWindow({
      show: false,
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
      },
    })
    try {
      await printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)
      const pdfBuffer = await printWindow.webContents.printToPDF({
        printBackground: true,
        pageSize: 'A4',
        margins: { top: 0.6, bottom: 0.6, left: 0.6, right: 0.6 },
      })
      fs.writeFileSync(targetPath, pdfBuffer)
    } finally {
      printWindow.destroy()
    }
  }

  return { canceled: false, filePath: targetPath }
}
