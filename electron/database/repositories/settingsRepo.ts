import { DEFAULT_SETTINGS, type AppSettings } from '../../../shared/types'
import { getDatabase } from '../connection'

const ALLOWED_KEYS = new Set<keyof AppSettings>(
  Object.keys(DEFAULT_SETTINGS) as Array<keyof AppSettings>
)

export function getAllSettings(): AppSettings {
  const db = getDatabase()
  const rows = db.prepare('SELECT key, value FROM settings').all() as Array<{
    key: string
    value: string
  }>

  const merged: AppSettings = { ...DEFAULT_SETTINGS }

  for (const row of rows) {
    if (!ALLOWED_KEYS.has(row.key as keyof AppSettings)) {
      continue
    }
    try {
      const parsed = JSON.parse(row.value)
      ;(merged as unknown as Record<string, unknown>)[row.key] = parsed
    } catch {
      // Skip malformed values and keep default
    }
  }

  return merged
}

export function updateSettings(patch: Partial<AppSettings>): AppSettings {
  const db = getDatabase()
  const upsert = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')

  const tx = db.transaction(() => {
    for (const [key, value] of Object.entries(patch)) {
      if (!ALLOWED_KEYS.has(key as keyof AppSettings) || value === undefined) {
        continue
      }
      upsert.run(key, JSON.stringify(value))
    }
  })
  tx()

  return getAllSettings()
}

export function getSettingValue<K extends keyof AppSettings>(key: K): AppSettings[K] {
  const db = getDatabase()
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as
    | { value: string }
    | undefined
  if (!row) return DEFAULT_SETTINGS[key]
  try {
    return JSON.parse(row.value) as AppSettings[K]
  } catch {
    return DEFAULT_SETTINGS[key]
  }
}
