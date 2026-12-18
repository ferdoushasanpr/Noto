export const IPC = {
  // Window controls
  WINDOW_CLOSE: 'window:close',
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_TOGGLE_MAXIMIZE: 'window:toggle-maximize',
  WINDOW_IS_MAXIMIZED: 'window:is-maximized',
  WINDOW_MAXIMIZED_CHANGED: 'window:maximized-changed',

  // Notes
  NOTES_LIST: 'notes:list',
  NOTES_GET: 'notes:get',
  NOTES_CREATE: 'notes:create',
  NOTES_UPDATE: 'notes:update',
  NOTES_DELETE: 'notes:delete', // soft delete to trash
  NOTES_RESTORE: 'notes:restore',
  NOTES_PERMANENT_DELETE: 'notes:permanent-delete',
  NOTES_EMPTY_TRASH: 'notes:empty-trash',
  NOTES_DUPLICATE: 'notes:duplicate',
  NOTES_SEARCH: 'notes:search',
  NOTES_BULK_DELETE: 'notes:bulk-delete',
  NOTES_BULK_RESTORE: 'notes:bulk-restore',
  NOTES_BULK_PERMANENT_DELETE: 'notes:bulk-permanent-delete',
  NOTES_BULK_MOVE: 'notes:bulk-move',

  // Tags
  TAGS_LIST: 'tags:list',
  TAGS_CREATE: 'tags:create',
  TAGS_UPDATE: 'tags:update',
  TAGS_DELETE: 'tags:delete',
  TAGS_ASSIGN: 'tags:assign',
  TAGS_REMOVE: 'tags:remove',

  // Notebooks
  NOTEBOOKS_LIST: 'notebooks:list',
  NOTEBOOKS_CREATE: 'notebooks:create',
  NOTEBOOKS_UPDATE: 'notebooks:update',
  NOTEBOOKS_DELETE: 'notebooks:delete',

  // Attachments (images)
  ATTACHMENTS_PICK_IMAGE: 'attachments:pick-image',
  ATTACHMENTS_SAVE_BUFFER: 'attachments:save-buffer',
  ATTACHMENTS_LIST_FOR_NOTE: 'attachments:list-for-note',
  ATTACHMENTS_DELETE: 'attachments:delete',

  // Settings
  SETTINGS_GET_ALL: 'settings:get-all',
  SETTINGS_UPDATE: 'settings:update',

  // Import / Export
  EXPORT_NOTE: 'export:note',
  IMPORT_NOTES: 'import:notes',

  // System / App
  SYSTEM_OPEN_EXTERNAL: 'system:open-external',
  SYSTEM_COPY_TEXT: 'system:copy-text',
  SYSTEM_GET_APP_INFO: 'system:get-app-info',
  SYSTEM_GET_THEME: 'system:get-theme',
  SYSTEM_THEME_CHANGED: 'system:theme-changed',
  SYSTEM_FLUSH_BEFORE_CLOSE: 'system:flush-before-close',
  SYSTEM_FLUSH_ACK: 'system:flush-ack',
} as const

export type IpcChannel = (typeof IPC)[keyof typeof IPC]
