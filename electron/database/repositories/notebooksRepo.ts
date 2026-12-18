import { randomUUID } from 'node:crypto'
import type {
  CreateNotebookInput,
  DeleteNotebookInput,
  Notebook,
  UpdateNotebookInput,
} from '../../../shared/types'
import { getDatabase } from '../connection'

interface NotebookRow {
  id: string
  name: string
  color: string
  icon: string
  created_at: string
  updated_at: string
  note_count: number
}

export function listNotebooks(): Notebook[] {
  const db = getDatabase()
  const rows = db
    .prepare(
      `
      SELECT
        nb.id,
        nb.name,
        nb.color,
        nb.icon,
        nb.created_at,
        nb.updated_at,
        COUNT(CASE WHEN n.is_deleted = 0 THEN n.id ELSE NULL END) AS note_count
      FROM notebooks nb
      LEFT JOIN notes n ON n.notebook_id = nb.id
      GROUP BY nb.id
      ORDER BY nb.name COLLATE NOCASE ASC
      `
    )
    .all() as NotebookRow[]
  return rows
}

export function getNotebookById(id: string): Notebook | null {
  const db = getDatabase()
  const row = db
    .prepare(
      `
      SELECT
        nb.id,
        nb.name,
        nb.color,
        nb.icon,
        nb.created_at,
        nb.updated_at,
        COUNT(CASE WHEN n.is_deleted = 0 THEN n.id ELSE NULL END) AS note_count
      FROM notebooks nb
      LEFT JOIN notes n ON n.notebook_id = nb.id
      WHERE nb.id = ?
      GROUP BY nb.id
      `
    )
    .get(id) as NotebookRow | undefined
  return row ?? null
}

export function createNotebook(input: CreateNotebookInput): Notebook {
  const db = getDatabase()
  const trimmedName = input.name.trim()
  if (!trimmedName) {
    throw new Error('Notebook name cannot be empty.')
  }

  const existing = db
    .prepare('SELECT id FROM notebooks WHERE name = ? COLLATE NOCASE')
    .get(trimmedName) as { id: string } | undefined
  if (existing) {
    throw new Error(`A notebook named "${trimmedName}" already exists.`)
  }

  const id = randomUUID()
  const now = new Date().toISOString()
  const color = input.color?.trim() || '#F5CF55'
  const icon = input.icon?.trim() || 'folder'

  db.prepare(
    `
    INSERT INTO notebooks (id, name, color, icon, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    `
  ).run(id, trimmedName, color, icon, now, now)

  return {
    id,
    name: trimmedName,
    color,
    icon,
    created_at: now,
    updated_at: now,
    note_count: 0,
  }
}

export function updateNotebook(input: UpdateNotebookInput): Notebook {
  const db = getDatabase()
  const existing = getNotebookById(input.id)
  if (!existing) {
    throw new Error('Notebook not found.')
  }

  let nextName = existing.name
  if (input.name !== undefined) {
    nextName = input.name.trim()
    if (!nextName) {
      throw new Error('Notebook name cannot be empty.')
    }
    const conflict = db
      .prepare('SELECT id FROM notebooks WHERE name = ? COLLATE NOCASE AND id != ?')
      .get(nextName, input.id) as { id: string } | undefined
    if (conflict) {
      throw new Error(`A notebook named "${nextName}" already exists.`)
    }
  }

  const nextColor = input.color?.trim() || existing.color
  const nextIcon = input.icon?.trim() || existing.icon
  const now = new Date().toISOString()

  db.prepare(
    `
    UPDATE notebooks
    SET name = ?, color = ?, icon = ?, updated_at = ?
    WHERE id = ?
    `
  ).run(nextName, nextColor, nextIcon, now, input.id)

  return getNotebookById(input.id)!
}

export function deleteNotebook(input: DeleteNotebookInput): boolean {
  const db = getDatabase()
  if (!input.moveNotesToUnassigned) {
    return false
  }

  const tx = db.transaction(() => {
    const now = new Date().toISOString()
    // Explicitly move all notes (including trashed ones) to No Notebook
    db.prepare(
      'UPDATE notes SET notebook_id = NULL, updated_at = ? WHERE notebook_id = ?'
    ).run(now, input.id)
    const result = db.prepare('DELETE FROM notebooks WHERE id = ?').run(input.id)
    return result.changes > 0
  })

  return tx()
}
