import { randomUUID } from 'node:crypto'
import type { CreateTagInput, Tag, UpdateTagInput } from '../../../shared/types'
import { getDatabase } from '../connection'

interface TagRow {
  id: string
  name: string
  color: string
  created_at: string
  note_count: number
}

export function listTags(): Tag[] {
  const db = getDatabase()
  const rows = db
    .prepare(
      `
      SELECT
        t.id,
        t.name,
        t.color,
        t.created_at,
        COUNT(CASE WHEN n.is_deleted = 0 THEN n.id ELSE NULL END) AS note_count
      FROM tags t
      LEFT JOIN note_tags nt ON nt.tag_id = t.id
      LEFT JOIN notes n ON n.id = nt.note_id
      GROUP BY t.id
      ORDER BY t.name COLLATE NOCASE ASC
      `
    )
    .all() as TagRow[]
  return rows
}

export function getTagById(id: string): Tag | null {
  const db = getDatabase()
  const row = db
    .prepare(
      `
      SELECT
        t.id,
        t.name,
        t.color,
        t.created_at,
        COUNT(CASE WHEN n.is_deleted = 0 THEN n.id ELSE NULL END) AS note_count
      FROM tags t
      LEFT JOIN note_tags nt ON nt.tag_id = t.id
      LEFT JOIN notes n ON n.id = nt.note_id
      WHERE t.id = ?
      GROUP BY t.id
      `
    )
    .get(id) as TagRow | undefined
  return row ?? null
}

export function createTag(input: CreateTagInput): Tag {
  const db = getDatabase()
  const trimmedName = input.name.trim().replace(/^#+/, '').trim()
  if (!trimmedName) {
    throw new Error('Tag name cannot be empty.')
  }

  const existing = db
    .prepare('SELECT id FROM tags WHERE name = ? COLLATE NOCASE')
    .get(trimmedName) as { id: string } | undefined
  if (existing) {
    throw new Error(`A tag named "#${trimmedName}" already exists.`)
  }

  const id = randomUUID()
  const now = new Date().toISOString()
  const color = input.color?.trim() || '#888780'

  db.prepare(
    'INSERT INTO tags (id, name, color, created_at) VALUES (?, ?, ?, ?)'
  ).run(id, trimmedName, color, now)

  return { id, name: trimmedName, color, created_at: now, note_count: 0 }
}

export function updateTag(input: UpdateTagInput): Tag {
  const db = getDatabase()
  const existing = getTagById(input.id)
  if (!existing) {
    throw new Error('Tag not found.')
  }

  let nextName = existing.name
  if (input.name !== undefined) {
    nextName = input.name.trim().replace(/^#+/, '').trim()
    if (!nextName) {
      throw new Error('Tag name cannot be empty.')
    }
    const conflict = db
      .prepare('SELECT id FROM tags WHERE name = ? COLLATE NOCASE AND id != ?')
      .get(nextName, input.id) as { id: string } | undefined
    if (conflict) {
      throw new Error(`A tag named "#${nextName}" already exists.`)
    }
  }

  const nextColor = input.color !== undefined ? input.color.trim() || '#888780' : existing.color

  db.prepare('UPDATE tags SET name = ?, color = ? WHERE id = ?').run(
    nextName,
    nextColor,
    input.id
  )

  return getTagById(input.id)!
}

export function deleteTag(id: string): boolean {
  const db = getDatabase()
  // Foreign key ON DELETE CASCADE clears note_tags without deleting notes
  const result = db.prepare('DELETE FROM tags WHERE id = ?').run(id)
  return result.changes > 0
}
