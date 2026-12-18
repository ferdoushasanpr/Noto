import { randomUUID } from 'node:crypto'
import {
  EMPTY_DOC_JSON,
  type CreateNoteInput,
  type ListNotesParams,
  type Note,
  type SearchNotesParams,
  type SortDirection,
  type SortField,
  type Tag,
  type UpdateNoteInput,
} from '../../../shared/types'
import { extractPlainTextFromJson } from '../../services/noteSerializer'
import { getDatabase } from '../connection'

interface NoteRow {
  id: string
  title: string
  content_json: string
  content_text: string
  notebook_id: string | null
  color: string | null
  is_pinned: number
  is_deleted: number
  created_at: string
  updated_at: string
  deleted_at: string | null
}

function getOrderByClause(sortField?: SortField, sortDirection?: SortDirection): string {
  const field = sortField ?? 'updated_at'
  const dir = (sortDirection ?? 'desc') === 'asc' ? 'ASC' : 'DESC'
  switch (field) {
    case 'created_at':
      return `n.is_pinned DESC, n.created_at ${dir}`
    case 'title':
      return `n.is_pinned DESC, n.title COLLATE NOCASE ${dir}`
    case 'updated_at':
    default:
      return `n.is_pinned DESC, n.updated_at ${dir}`
  }
}

function attachTagsToNotes(rows: NoteRow[]): Note[] {
  if (rows.length === 0) return []
  const db = getDatabase()
  const noteIds = rows.map((r) => r.id)
  const placeholders = noteIds.map(() => '?').join(',')

  const tagRows = db
    .prepare(
      `
      SELECT
        nt.note_id,
        t.id,
        t.name,
        t.color,
        t.created_at
      FROM note_tags nt
      INNER JOIN tags t ON t.id = nt.tag_id
      WHERE nt.note_id IN (${placeholders})
      ORDER BY t.name COLLATE NOCASE ASC
      `
    )
    .all(...noteIds) as Array<{
      note_id: string
      id: string
      name: string
      color: string
      created_at: string
    }>

  const tagMap = new Map<string, Tag[]>()
  for (const row of tagRows) {
    const list = tagMap.get(row.note_id) ?? []
    list.push({
      id: row.id,
      name: row.name,
      color: row.color,
      created_at: row.created_at,
      note_count: 0,
    })
    tagMap.set(row.note_id, list)
  }

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    content_json: r.content_json,
    content_text: r.content_text,
    notebook_id: r.notebook_id,
    color: r.color,
    is_pinned: r.is_pinned === 1,
    is_deleted: r.is_deleted === 1,
    created_at: r.created_at,
    updated_at: r.updated_at,
    deleted_at: r.deleted_at,
    tags: tagMap.get(r.id) ?? [],
  }))
}

function syncFts(noteId: string, title: string, contentText: string): void {
  const db = getDatabase()
  db.prepare('DELETE FROM notes_fts WHERE note_id = ?').run(noteId)
  db.prepare('INSERT INTO notes_fts (note_id, title, content_text) VALUES (?, ?, ?)').run(
    noteId,
    title,
    contentText
  )
}

export function listNotes(params: ListNotesParams = {}): Note[] {
  const db = getDatabase()
  const filter = params.filter ?? 'all'
  const orderBy = getOrderByClause(params.sortField, params.sortDirection)

  let rows: NoteRow[]

  if (filter === 'trash') {
    rows = db
      .prepare(`SELECT n.* FROM notes n WHERE n.is_deleted = 1 ORDER BY n.deleted_at DESC, ${orderBy}`)
      .all() as NoteRow[]
  } else if (filter === 'notebook') {
    if (params.notebookId === null) {
      rows = db
        .prepare(`SELECT n.* FROM notes n WHERE n.is_deleted = 0 AND n.notebook_id IS NULL ORDER BY ${orderBy}`)
        .all() as NoteRow[]
    } else {
      rows = db
        .prepare(`SELECT n.* FROM notes n WHERE n.is_deleted = 0 AND n.notebook_id = ? ORDER BY ${orderBy}`)
        .all(params.notebookId) as NoteRow[]
    }
  } else if (filter === 'tag' && params.tagId) {
    rows = db
      .prepare(
        `
        SELECT n.* FROM notes n
        INNER JOIN note_tags nt ON nt.note_id = n.id
        WHERE n.is_deleted = 0 AND nt.tag_id = ?
        ORDER BY ${orderBy}
        `
      )
      .all(params.tagId) as NoteRow[]
  } else {
    rows = db
      .prepare(`SELECT n.* FROM notes n WHERE n.is_deleted = 0 ORDER BY ${orderBy}`)
      .all() as NoteRow[]
  }

  return attachTagsToNotes(rows)
}

export function getNoteById(id: string): Note | null {
  const db = getDatabase()
  const row = db.prepare('SELECT * FROM notes WHERE id = ?').get(id) as NoteRow | undefined
  if (!row) return null
  return attachTagsToNotes([row])[0]
}

export function createNote(input: CreateNoteInput = {}): Note {
  const db = getDatabase()
  const id = randomUUID()
  const now = new Date().toISOString()
  const title = input.title !== undefined ? input.title : 'New Note'
  const contentJson = input.content_json ?? EMPTY_DOC_JSON
  const contentText = extractPlainTextFromJson(contentJson)
  const notebookId = input.notebook_id ?? null
  const color = input.color ?? null
  const isPinned = input.is_pinned ? 1 : 0

  const tx = db.transaction(() => {
    db.prepare(
      `
      INSERT INTO notes (
        id, title, content_json, content_text, notebook_id,
        color, is_pinned, is_deleted, created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, NULL)
      `
    ).run(id, title, contentJson, contentText, notebookId, color, isPinned, now, now)

    syncFts(id, title, contentText)

    if (input.tag_ids && input.tag_ids.length > 0) {
      const insertTag = db.prepare(
        'INSERT OR IGNORE INTO note_tags (note_id, tag_id) VALUES (?, ?)'
      )
      for (const tagId of input.tag_ids) {
        insertTag.run(id, tagId)
      }
    }
  })
  tx()

  return getNoteById(id)!
}

export function updateNote(input: UpdateNoteInput): Note {
  const db = getDatabase()
  const existing = db.prepare('SELECT * FROM notes WHERE id = ?').get(input.id) as
    | NoteRow
    | undefined
  if (!existing) {
    throw new Error('Note not found.')
  }

  const nextTitle = input.title !== undefined ? input.title : existing.title
  const nextJson = input.content_json !== undefined ? input.content_json : existing.content_json
  const nextText =
    input.content_json !== undefined ? extractPlainTextFromJson(nextJson) : existing.content_text
  const nextNotebookId =
    input.notebook_id !== undefined ? input.notebook_id : existing.notebook_id
  const nextColor = input.color !== undefined ? input.color : existing.color
  const nextPinned =
    input.is_pinned !== undefined ? (input.is_pinned ? 1 : 0) : existing.is_pinned
  const now = new Date().toISOString()

  const tx = db.transaction(() => {
    db.prepare(
      `
      UPDATE notes
      SET title = ?, content_json = ?, content_text = ?,
          notebook_id = ?, color = ?, is_pinned = ?, updated_at = ?
      WHERE id = ?
      `
    ).run(nextTitle, nextJson, nextText, nextNotebookId, nextColor, nextPinned, now, input.id)

    if (input.title !== undefined || input.content_json !== undefined) {
      syncFts(input.id, nextTitle, nextText)
    }
  })
  tx()

  return getNoteById(input.id)!
}

export function softDeleteNote(id: string): Note {
  const db = getDatabase()
  const existing = getNoteById(id)
  if (!existing) throw new Error('Note not found.')
  const now = new Date().toISOString()
  db.prepare(
    'UPDATE notes SET is_deleted = 1, is_pinned = 0, deleted_at = ?, updated_at = ? WHERE id = ?'
  ).run(now, now, id)
  return getNoteById(id)!
}

export function restoreNote(id: string): Note {
  const db = getDatabase()
  const existing = getNoteById(id)
  if (!existing) throw new Error('Note not found.')
  const now = new Date().toISOString()
  db.prepare(
    'UPDATE notes SET is_deleted = 0, deleted_at = NULL, updated_at = ? WHERE id = ?'
  ).run(now, id)
  return getNoteById(id)!
}

export function permanentDeleteNote(id: string): boolean {
  const db = getDatabase()
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM notes_fts WHERE note_id = ?').run(id)
    const result = db.prepare('DELETE FROM notes WHERE id = ?').run(id)
    return result.changes > 0
  })
  return tx()
}

export function emptyTrash(): number {
  const db = getDatabase()
  const tx = db.transaction(() => {
    const ids = db
      .prepare('SELECT id FROM notes WHERE is_deleted = 1')
      .all() as Array<{ id: string }>
    const delFts = db.prepare('DELETE FROM notes_fts WHERE note_id = ?')
    for (const row of ids) {
      delFts.run(row.id)
    }
    const result = db.prepare('DELETE FROM notes WHERE is_deleted = 1').run()
    return result.changes
  })
  return tx()
}

export function duplicateNote(id: string): Note {
  const db = getDatabase()
  const existing = getNoteById(id)
  if (!existing) throw new Error('Note not found.')

  const newId = randomUUID()
  const now = new Date().toISOString()
  const baseTitle = existing.title.trim() || 'Untitled'
  const newTitle = baseTitle.endsWith('(Copy)') ? `${baseTitle} 2` : `${baseTitle} (Copy)`

  const tx = db.transaction(() => {
    db.prepare(
      `
      INSERT INTO notes (
        id, title, content_json, content_text, notebook_id,
        color, is_pinned, is_deleted, created_at, updated_at, deleted_at
      ) VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, ?, NULL)
      `
    ).run(
      newId,
      newTitle,
      existing.content_json,
      existing.content_text,
      existing.notebook_id,
      existing.color,
      now,
      now
    )
    syncFts(newId, newTitle, existing.content_text)

    const insertTag = db.prepare(
      'INSERT OR IGNORE INTO note_tags (note_id, tag_id) VALUES (?, ?)'
    )
    for (const tag of existing.tags) {
      insertTag.run(newId, tag.id)
    }
  })
  tx()

  return getNoteById(newId)!
}

export function assignTagToNote(noteId: string, tagId: string): Note {
  const db = getDatabase()
  const tx = db.transaction(() => {
    db.prepare('INSERT OR IGNORE INTO note_tags (note_id, tag_id) VALUES (?, ?)').run(
      noteId,
      tagId
    )
    db.prepare('UPDATE notes SET updated_at = ? WHERE id = ?').run(
      new Date().toISOString(),
      noteId
    )
  })
  tx()
  const note = getNoteById(noteId)
  if (!note) throw new Error('Note not found.')
  return note
}

export function removeTagFromNote(noteId: string, tagId: string): Note {
  const db = getDatabase()
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM note_tags WHERE note_id = ? AND tag_id = ?').run(noteId, tagId)
    db.prepare('UPDATE notes SET updated_at = ? WHERE id = ?').run(
      new Date().toISOString(),
      noteId
    )
  })
  tx()
  const note = getNoteById(noteId)
  if (!note) throw new Error('Note not found.')
  return note
}

export function searchNotes(params: SearchNotesParams): Note[] {
  const db = getDatabase()
  const rawQuery = params.query.trim()
  if (!rawQuery) {
    return listNotes({
      filter: params.includeTrash ? 'trash' : 'all',
      sortField: params.sortField,
      sortDirection: params.sortDirection,
    })
  }

  const orderBy = getOrderByClause(params.sortField, params.sortDirection)
  const deletedFilter = params.includeTrash ? 'n.is_deleted = 1' : 'n.is_deleted = 0'
  const likePattern = `%${rawQuery.replace(/[%_\\]/g, '\\$&')}%`

  // Combine LIKE matching across title, content_text, tags, and notebook names
  // for predictable substring matching, plus FTS5 prefix search for speed.
  const ftsQuery = rawQuery
    .split(/\s+/)
    .map((token) => token.replace(/["'^*()\-:]/g, '').trim())
    .filter(Boolean)
    .map((token) => `"${token}"*`)
    .join(' ')

  let rows: NoteRow[]
  if (ftsQuery) {
    try {
      rows = db
        .prepare(
          `
          SELECT DISTINCT n.*
          FROM notes n
          LEFT JOIN notes_fts fts ON fts.note_id = n.id AND notes_fts MATCH ?
          LEFT JOIN note_tags nt ON nt.note_id = n.id
          LEFT JOIN tags t ON t.id = nt.tag_id
          LEFT JOIN notebooks nb ON nb.id = n.notebook_id
          WHERE ${deletedFilter}
            AND (
              fts.note_id IS NOT NULL
              OR n.title LIKE ? ESCAPE '\\'
              OR n.content_text LIKE ? ESCAPE '\\'
              OR t.name LIKE ? ESCAPE '\\'
              OR nb.name LIKE ? ESCAPE '\\'
            )
          ORDER BY ${orderBy}
          `
        )
        .all(ftsQuery, likePattern, likePattern, likePattern, likePattern) as NoteRow[]
      return attachTagsToNotes(rows)
    } catch {
      // Fall through to pure LIKE search if FTS query syntax fails
    }
  }

  rows = db
    .prepare(
      `
      SELECT DISTINCT n.*
      FROM notes n
      LEFT JOIN note_tags nt ON nt.note_id = n.id
      LEFT JOIN tags t ON t.id = nt.tag_id
      LEFT JOIN notebooks nb ON nb.id = n.notebook_id
      WHERE ${deletedFilter}
        AND (
          n.title LIKE ? ESCAPE '\\'
          OR n.content_text LIKE ? ESCAPE '\\'
          OR t.name LIKE ? ESCAPE '\\'
          OR nb.name LIKE ? ESCAPE '\\'
        )
      ORDER BY ${orderBy}
      `
    )
    .all(likePattern, likePattern, likePattern, likePattern) as NoteRow[]

  return attachTagsToNotes(rows)
}

export function bulkDeleteNotes(ids: string[]): number {
  if (ids.length === 0) return 0
  const db = getDatabase()
  const now = new Date().toISOString()
  const placeholders = ids.map(() => '?').join(',')
  const result = db
    .prepare(
      `UPDATE notes SET is_deleted = 1, is_pinned = 0, deleted_at = ?, updated_at = ? WHERE id IN (${placeholders})`
    )
    .run(now, now, ...ids)
  return result.changes
}

export function bulkRestoreNotes(ids: string[]): number {
  if (ids.length === 0) return 0
  const db = getDatabase()
  const now = new Date().toISOString()
  const placeholders = ids.map(() => '?').join(',')
  const result = db
    .prepare(
      `UPDATE notes SET is_deleted = 0, deleted_at = NULL, updated_at = ? WHERE id IN (${placeholders})`
    )
    .run(now, ...ids)
  return result.changes
}

export function bulkPermanentDeleteNotes(ids: string[]): number {
  if (ids.length === 0) return 0
  const db = getDatabase()
  const tx = db.transaction(() => {
    const placeholders = ids.map(() => '?').join(',')
    db.prepare(`DELETE FROM notes_fts WHERE note_id IN (${placeholders})`).run(...ids)
    const result = db.prepare(`DELETE FROM notes WHERE id IN (${placeholders})`).run(...ids)
    return result.changes
  })
  return tx()
}

export function bulkMoveNotes(ids: string[], notebookId: string | null): number {
  if (ids.length === 0) return 0
  const db = getDatabase()
  const now = new Date().toISOString()
  const placeholders = ids.map(() => '?').join(',')
  const result = db
    .prepare(`UPDATE notes SET notebook_id = ?, updated_at = ? WHERE id IN (${placeholders})`)
    .run(notebookId, now, ...ids)
  return result.changes
}
