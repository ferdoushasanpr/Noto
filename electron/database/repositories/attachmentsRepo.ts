import { randomUUID } from 'node:crypto'
import type { Attachment } from '../../../shared/types'
import { getDatabase } from '../connection'

interface AttachmentRow {
  id: string
  note_id: string
  file_name: string
  file_path: string
  mime_type: string
  file_size: number
  created_at: string
}

function toDto(row: AttachmentRow): Attachment {
  return {
    ...row,
    url: `noto-asset://media/${encodeURIComponent(row.file_path)}`,
  }
}

export function createAttachmentRecord(input: {
  noteId: string
  fileName: string
  storedFileName: string
  mimeType: string
  fileSize: number
}): Attachment {
  const db = getDatabase()
  const id = randomUUID()
  const now = new Date().toISOString()

  db.prepare(
    `
    INSERT INTO attachments (id, note_id, file_name, file_path, mime_type, file_size, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    `
  ).run(id, input.noteId, input.fileName, input.storedFileName, input.mimeType, input.fileSize, now)

  return toDto({
    id,
    note_id: input.noteId,
    file_name: input.fileName,
    file_path: input.storedFileName,
    mime_type: input.mimeType,
    file_size: input.fileSize,
    created_at: now,
  })
}

export function listAttachmentsForNote(noteId: string): Attachment[] {
  const db = getDatabase()
  const rows = db
    .prepare('SELECT * FROM attachments WHERE note_id = ? ORDER BY created_at DESC')
    .all(noteId) as AttachmentRow[]
  return rows.map(toDto)
}

export function getAttachmentById(id: string): Attachment | null {
  const db = getDatabase()
  const row = db.prepare('SELECT * FROM attachments WHERE id = ?').get(id) as
    | AttachmentRow
    | undefined
  return row ? toDto(row) : null
}

export function deleteAttachmentRecord(id: string): Attachment | null {
  const db = getDatabase()
  const existing = getAttachmentById(id)
  if (!existing) return null
  db.prepare('DELETE FROM attachments WHERE id = ?').run(id)
  return existing
}
