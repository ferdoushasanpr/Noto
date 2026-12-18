import type Database from 'better-sqlite3'
import { SCHEMA_SQL } from '../schema'

interface Migration {
  version: number
  name: string
  up: (db: Database.Database) => void
}

const migrations: Migration[] = [
  {
    version: 1,
    name: 'initial_schema',
    up: (db) => {
      db.exec(SCHEMA_SQL)
    },
  },
  {
    version: 2,
    name: 'fts5_notes_search',
    up: (db) => {
      db.exec(`
        CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(
          note_id UNINDEXED,
          title,
          content_text,
          tokenize = 'unicode61 remove_diacritics 2'
        );

        INSERT INTO notes_fts(note_id, title, content_text)
        SELECT id, title, content_text FROM notes;
      `)
    },
  },
]

export function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `)

  const appliedRows = db
    .prepare('SELECT version FROM schema_migrations')
    .all() as Array<{ version: number }>
  const applied = new Set(appliedRows.map((r) => r.version))

  const insertMigration = db.prepare(
    'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)'
  )

  for (const migration of migrations) {
    if (applied.has(migration.version)) {
      continue
    }
    const tx = db.transaction(() => {
      migration.up(db)
      insertMigration.run(migration.version, migration.name, new Date().toISOString())
    })
    tx()
  }
}
