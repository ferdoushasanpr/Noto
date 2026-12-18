import Database from 'better-sqlite3'
import fs from 'node:fs'
import path from 'node:path'

let dbInstance: Database.Database | null = null
let dbPathCurrent: string | null = null

export function initDatabase(userDataDir: string): Database.Database {
  if (dbInstance) {
    return dbInstance
  }

  const dataDir = path.join(userDataDir, 'data')
  fs.mkdirSync(dataDir, { recursive: true })

  const dbPath = path.join(dataDir, 'noto.sqlite')
  const db = new Database(dbPath)

  // Reliability & performance pragmas
  db.pragma('journal_mode = WAL')
  db.pragma('synchronous = NORMAL')
  db.pragma('foreign_keys = ON')
  db.pragma('busy_timeout = 5000')
  db.pragma('temp_store = MEMORY')

  dbInstance = db
  dbPathCurrent = dbPath
  return db
}

export function getDatabase(): Database.Database {
  if (!dbInstance) {
    throw new Error('Database has not been initialized yet.')
  }
  return dbInstance
}

export function getDatabasePath(): string {
  return dbPathCurrent ?? ''
}

export function closeDatabase(): void {
  if (dbInstance) {
    try {
      dbInstance.pragma('optimize')
      dbInstance.close()
    } finally {
      dbInstance = null
      dbPathCurrent = null
    }
  }
}

export function runInTransaction<T>(fn: (db: Database.Database) => T): T {
  const db = getDatabase()
  const tx = db.transaction(() => fn(db))
  return tx()
}
