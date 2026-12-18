export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS notebooks (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL COLLATE NOCASE UNIQUE,
  color TEXT NOT NULL DEFAULT '#F5CF55',
  icon TEXT NOT NULL DEFAULT 'folder',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL DEFAULT 'New Note',
  content_json TEXT NOT NULL,
  content_text TEXT NOT NULL DEFAULT '',
  notebook_id TEXT NULL,
  color TEXT NULL,
  is_pinned INTEGER NOT NULL DEFAULT 0,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT NULL,
  FOREIGN KEY (notebook_id) REFERENCES notebooks(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS tags (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL COLLATE NOCASE UNIQUE,
  color TEXT NOT NULL DEFAULT '#888780',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS note_tags (
  note_id TEXT NOT NULL,
  tag_id TEXT NOT NULL,
  PRIMARY KEY (note_id, tag_id),
  FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS attachments (
  id TEXT PRIMARY KEY NOT NULL,
  note_id TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  applied_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notes_deleted_pinned_updated
  ON notes(is_deleted, is_pinned DESC, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_notes_notebook_id
  ON notes(notebook_id);
CREATE INDEX IF NOT EXISTS idx_notes_created_at
  ON notes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notes_title
  ON notes(title COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_note_tags_tag_id
  ON note_tags(tag_id);
CREATE INDEX IF NOT EXISTS idx_note_tags_note_id
  ON note_tags(note_id);
CREATE INDEX IF NOT EXISTS idx_attachments_note_id
  ON attachments(note_id);
`
