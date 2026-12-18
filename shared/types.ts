export type ThemeMode = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'
export type AccentColor = 'yellow' | 'green' | 'blue' | 'purple' | 'coral'
export type EditorFontFamily = 'sans' | 'serif' | 'mono'
export type InterfaceDensity = 'comfortable' | 'compact'
export type SortField = 'updated_at' | 'created_at' | 'title'
export type SortDirection = 'asc' | 'desc'
export type NotesLayout = 'card' | 'compact'
export type ExportFormat = 'md' | 'txt' | 'html' | 'pdf'

export type NavSection =
  | 'all'
  | 'tags'
  | 'folders'
  | 'settings'
  | 'help'
  | 'trash'
  | 'notebook'
  | 'tag'

export interface Tag {
  id: string
  name: string
  color: string
  created_at: string
  note_count: number
}

export interface Notebook {
  id: string
  name: string
  color: string
  icon: string
  created_at: string
  updated_at: string
  note_count: number
}

export interface Note {
  id: string
  title: string
  content_json: string
  content_text: string
  notebook_id: string | null
  color: string | null
  is_pinned: boolean
  is_deleted: boolean
  created_at: string
  updated_at: string
  deleted_at: string | null
  tags: Tag[]
}

export interface Attachment {
  id: string
  note_id: string
  file_name: string
  file_path: string
  mime_type: string
  file_size: number
  created_at: string
  url: string
}

export interface AppSettings {
  theme: ThemeMode
  accentColor: AccentColor
  fontSize: number
  editorFontFamily: EditorFontFamily
  editorLineHeight: number
  interfaceDensity: InterfaceDensity
  defaultHeadingStyle: 'paragraph' | 'h1' | 'h2'
  spellcheck: boolean
  markdownShortcuts: boolean
  autoSave: boolean
  autoSaveIntervalMs: number
  defaultNotebookId: string | null
  defaultNoteColor: string | null
  sortField: SortField
  sortDirection: SortDirection
  notesLayout: NotesLayout
  startMaximized: boolean
  confirmBeforeDelete: boolean
  restoreLastOpenedNote: boolean
  lastOpenedNoteId: string | null
  sidebarWidth: number
  notesPanelWidth: number
  sidebarCollapsed: boolean
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  accentColor: 'yellow',
  fontSize: 15,
  editorFontFamily: 'sans',
  editorLineHeight: 1.7,
  interfaceDensity: 'comfortable',
  defaultHeadingStyle: 'paragraph',
  spellcheck: true,
  markdownShortcuts: true,
  autoSave: true,
  autoSaveIntervalMs: 600,
  defaultNotebookId: null,
  defaultNoteColor: null,
  sortField: 'updated_at',
  sortDirection: 'desc',
  notesLayout: 'card',
  startMaximized: false,
  confirmBeforeDelete: false,
  restoreLastOpenedNote: true,
  lastOpenedNoteId: null,
  sidebarWidth: 232,
  notesPanelWidth: 300,
  sidebarCollapsed: false,
}

export interface ListNotesParams {
  filter?: 'all' | 'trash' | 'notebook' | 'tag'
  notebookId?: string | null
  tagId?: string
  sortField?: SortField
  sortDirection?: SortDirection
}

export interface SearchNotesParams {
  query: string
  includeTrash?: boolean
  sortField?: SortField
  sortDirection?: SortDirection
}

export interface CreateNoteInput {
  title?: string
  content_json?: string
  notebook_id?: string | null
  color?: string | null
  is_pinned?: boolean
  tag_ids?: string[]
}

export interface UpdateNoteInput {
  id: string
  title?: string
  content_json?: string
  notebook_id?: string | null
  color?: string | null
  is_pinned?: boolean
}

export interface CreateTagInput {
  name: string
  color?: string
}

export interface UpdateTagInput {
  id: string
  name?: string
  color?: string
}

export interface CreateNotebookInput {
  name: string
  color?: string
  icon?: string
}

export interface UpdateNotebookInput {
  id: string
  name?: string
  color?: string
  icon?: string
}

export interface DeleteNotebookInput {
  id: string
  moveNotesToUnassigned: boolean
}

export interface ExportNoteInput {
  noteId: string
  format: ExportFormat
}

export interface ExportResult {
  canceled: boolean
  filePath?: string
}

export interface ImportNotesResult {
  canceled: boolean
  notes: Note[]
  errors: string[]
}

export interface SaveImageBufferInput {
  noteId: string
  fileName: string
  mimeType: string
  data: Uint8Array
}

export interface AppInfo {
  name: string
  version: string
  electronVersion: string
  chromeVersion: string
  nodeVersion: string
  platform: string
  userDataPath: string
  databasePath: string
}

export interface ApiResult<T> {
  ok: true
  data: T
}

export interface ApiError {
  ok: false
  error: string
  code?: string
}

export type IpcResponse<T> = ApiResult<T> | ApiError

export interface NotoAPI {
  initialTheme: ResolvedTheme

  window: {
    close: () => Promise<void>
    minimize: () => Promise<void>
    toggleMaximize: () => Promise<boolean>
    isMaximized: () => Promise<boolean>
    onMaximizedChanged: (cb: (isMaximized: boolean) => void) => () => void
  }

  notes: {
    list: (params?: ListNotesParams) => Promise<IpcResponse<Note[]>>
    get: (id: string) => Promise<IpcResponse<Note | null>>
    create: (input?: CreateNoteInput) => Promise<IpcResponse<Note>>
    update: (input: UpdateNoteInput) => Promise<IpcResponse<Note>>
    delete: (id: string) => Promise<IpcResponse<Note>>
    restore: (id: string) => Promise<IpcResponse<Note>>
    permanentDelete: (id: string) => Promise<IpcResponse<boolean>>
    emptyTrash: () => Promise<IpcResponse<number>>
    duplicate: (id: string) => Promise<IpcResponse<Note>>
    search: (params: SearchNotesParams) => Promise<IpcResponse<Note[]>>
    bulkDelete: (ids: string[]) => Promise<IpcResponse<number>>
    bulkRestore: (ids: string[]) => Promise<IpcResponse<number>>
    bulkPermanentDelete: (ids: string[]) => Promise<IpcResponse<number>>
    bulkMove: (ids: string[], notebookId: string | null) => Promise<IpcResponse<number>>
  }

  tags: {
    list: () => Promise<IpcResponse<Tag[]>>
    create: (input: CreateTagInput) => Promise<IpcResponse<Tag>>
    update: (input: UpdateTagInput) => Promise<IpcResponse<Tag>>
    delete: (id: string) => Promise<IpcResponse<boolean>>
    assign: (noteId: string, tagId: string) => Promise<IpcResponse<Note>>
    remove: (noteId: string, tagId: string) => Promise<IpcResponse<Note>>
  }

  notebooks: {
    list: () => Promise<IpcResponse<Notebook[]>>
    create: (input: CreateNotebookInput) => Promise<IpcResponse<Notebook>>
    update: (input: UpdateNotebookInput) => Promise<IpcResponse<Notebook>>
    delete: (input: DeleteNotebookInput) => Promise<IpcResponse<boolean>>
  }

  attachments: {
    pickImage: (noteId: string) => Promise<IpcResponse<Attachment | null>>
    saveBuffer: (input: SaveImageBufferInput) => Promise<IpcResponse<Attachment>>
    listForNote: (noteId: string) => Promise<IpcResponse<Attachment[]>>
    delete: (id: string) => Promise<IpcResponse<boolean>>
  }

  settings: {
    getAll: () => Promise<IpcResponse<AppSettings>>
    update: (patch: Partial<AppSettings>) => Promise<IpcResponse<AppSettings>>
  }

  io: {
    exportNote: (input: ExportNoteInput) => Promise<IpcResponse<ExportResult>>
    importNotes: (notebookId?: string | null) => Promise<IpcResponse<ImportNotesResult>>
  }

  system: {
    openExternal: (url: string) => Promise<IpcResponse<boolean>>
    copyText: (text: string) => Promise<IpcResponse<boolean>>
    getAppInfo: () => Promise<IpcResponse<AppInfo>>
    getResolvedTheme: () => Promise<ResolvedTheme>
    onSystemThemeChanged: (cb: (theme: ResolvedTheme) => void) => () => void
    onFlushBeforeClose: (cb: () => void) => () => void
    ackFlushBeforeClose: () => void
  }
}

export const EMPTY_DOC_JSON = JSON.stringify({
  type: 'doc',
  content: [{ type: 'paragraph' }],
})
