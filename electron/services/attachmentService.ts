import { randomUUID } from 'node:crypto'
import { dialog, type BrowserWindow } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import type { Attachment, SaveImageBufferInput } from '../../shared/types'
import {
  createAttachmentRecord,
  deleteAttachmentRecord,
  listAttachmentsForNote,
} from '../database/repositories/attachmentsRepo'
import { resolveSafeAttachmentPath, sanitizeFileName } from '../security'

const MAX_IMAGE_SIZE_BYTES = 20 * 1024 * 1024 // 20 MB

const EXT_TO_MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.bmp': 'image/bmp',
  '.avif': 'image/avif',
}

const MIME_TO_EXT: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
  'image/bmp': '.bmp',
  'image/avif': '.avif',
}

let attachmentsDir = ''

export function initAttachmentsDir(userDataDir: string): string {
  attachmentsDir = path.join(userDataDir, 'attachments')
  fs.mkdirSync(attachmentsDir, { recursive: true })
  return attachmentsDir
}

export function getAttachmentsDir(): string {
  return attachmentsDir
}

export async function pickAndSaveImage(
  parentWindow: BrowserWindow | null,
  noteId: string
): Promise<Attachment | null> {
  const options: Electron.OpenDialogOptions = {
    title: 'Insert Image',
    properties: ['openFile'],
    filters: [
      { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'avif'] },
    ],
  }

  const result = parentWindow
    ? await dialog.showOpenDialog(parentWindow, options)
    : await dialog.showOpenDialog(options)

  if (result.canceled || result.filePaths.length === 0) {
    return null
  }

  const sourcePath = result.filePaths[0]
  const stat = fs.statSync(sourcePath)
  if (stat.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('Image exceeds the 20 MB size limit.')
  }

  const ext = path.extname(sourcePath).toLowerCase()
  const mimeType = EXT_TO_MIME[ext]
  if (!mimeType) {
    throw new Error('Unsupported image format.')
  }

  const originalName = sanitizeFileName(path.basename(sourcePath))
  const storedFileName = `${randomUUID()}${ext}`
  const destPath = path.join(attachmentsDir, storedFileName)
  fs.copyFileSync(sourcePath, destPath)

  return createAttachmentRecord({
    noteId,
    fileName: originalName,
    storedFileName,
    mimeType,
    fileSize: stat.size,
  })
}

export function saveImageFromBuffer(input: SaveImageBufferInput): Attachment {
  if (input.data.byteLength > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('Image exceeds the 20 MB size limit.')
  }
  const ext =
    MIME_TO_EXT[input.mimeType.toLowerCase()] ||
    path.extname(input.fileName).toLowerCase() ||
    '.png'
  const mimeType = EXT_TO_MIME[ext] || input.mimeType || 'image/png'
  if (!mimeType.startsWith('image/')) {
    throw new Error('Only image files are supported.')
  }

  const safeOriginal = sanitizeFileName(input.fileName || `image${ext}`)
  const storedFileName = `${randomUUID()}${ext}`
  const destPath = path.join(attachmentsDir, storedFileName)
  fs.writeFileSync(destPath, Buffer.from(input.data))

  return createAttachmentRecord({
    noteId: input.noteId,
    fileName: safeOriginal,
    storedFileName,
    mimeType,
    fileSize: input.data.byteLength,
  })
}

export function listNoteAttachments(noteId: string): Attachment[] {
  return listAttachmentsForNote(noteId)
}

export function deleteAttachment(id: string): boolean {
  const deleted = deleteAttachmentRecord(id)
  if (!deleted) return false
  const resolved = resolveSafeAttachmentPath(attachmentsDir, deleted.file_path)
  if (resolved && fs.existsSync(resolved)) {
    try {
      fs.unlinkSync(resolved)
    } catch {
      // File may already be missing; DB record is already removed
    }
  }
  return true
}

export function getMimeTypeForFile(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase()
  return EXT_TO_MIME[ext] ?? 'application/octet-stream'
}
