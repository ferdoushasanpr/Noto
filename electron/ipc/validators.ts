import { z } from 'zod'

const sortFieldSchema = z.enum(['updated_at', 'created_at', 'title'])
const sortDirectionSchema = z.enum(['asc', 'desc'])
const idSchema = z.string().min(1).max(128)
const colorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{3,8}$/, 'Invalid hex color')
  .nullable()

export const listNotesParamsSchema = z
  .object({
    filter: z.enum(['all', 'trash', 'notebook', 'tag']).optional(),
    notebookId: idSchema.nullable().optional(),
    tagId: idSchema.optional(),
    sortField: sortFieldSchema.optional(),
    sortDirection: sortDirectionSchema.optional(),
  })
  .optional()

export const searchNotesParamsSchema = z.object({
  query: z.string().max(500),
  includeTrash: z.boolean().optional(),
  sortField: sortFieldSchema.optional(),
  sortDirection: sortDirectionSchema.optional(),
})

export const createNoteInputSchema = z
  .object({
    title: z.string().max(500).optional(),
    content_json: z.string().max(10_000_000).optional(),
    notebook_id: idSchema.nullable().optional(),
    color: colorSchema.optional(),
    is_pinned: z.boolean().optional(),
    tag_ids: z.array(idSchema).max(100).optional(),
  })
  .optional()

export const updateNoteInputSchema = z.object({
  id: idSchema,
  title: z.string().max(500).optional(),
  content_json: z.string().max(10_000_000).optional(),
  notebook_id: idSchema.nullable().optional(),
  color: colorSchema.optional(),
  is_pinned: z.boolean().optional(),
})

export const idParamSchema = idSchema

export const bulkIdsSchema = z.array(idSchema).max(500)

export const bulkMoveSchema = z.object({
  ids: z.array(idSchema).max(500),
  notebookId: idSchema.nullable(),
})

export const createTagInputSchema = z.object({
  name: z.string().min(1).max(80),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{3,8}$/)
    .optional(),
})

export const updateTagInputSchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(80).optional(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{3,8}$/)
    .optional(),
})

export const noteTagPairSchema = z.object({
  noteId: idSchema,
  tagId: idSchema,
})

export const createNotebookInputSchema = z.object({
  name: z.string().min(1).max(80),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{3,8}$/)
    .optional(),
  icon: z.string().min(1).max(40).optional(),
})

export const updateNotebookInputSchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(80).optional(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{3,8}$/)
    .optional(),
  icon: z.string().min(1).max(40).optional(),
})

export const deleteNotebookInputSchema = z.object({
  id: idSchema,
  moveNotesToUnassigned: z.boolean(),
})

export const saveImageBufferInputSchema = z.object({
  noteId: idSchema,
  fileName: z.string().min(1).max(200),
  mimeType: z.string().min(1).max(100),
  data: z.instanceof(Uint8Array),
})

export const settingsPatchSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  accentColor: z.enum(['yellow', 'green', 'blue', 'purple', 'coral']).optional(),
  fontSize: z.number().min(12).max(24).optional(),
  editorFontFamily: z.enum(['sans', 'serif', 'mono']).optional(),
  editorLineHeight: z.number().min(1.2).max(2.4).optional(),
  interfaceDensity: z.enum(['comfortable', 'compact']).optional(),
  defaultHeadingStyle: z.enum(['paragraph', 'h1', 'h2']).optional(),
  spellcheck: z.boolean().optional(),
  markdownShortcuts: z.boolean().optional(),
  autoSave: z.boolean().optional(),
  autoSaveIntervalMs: z.number().min(200).max(5000).optional(),
  defaultNotebookId: idSchema.nullable().optional(),
  defaultNoteColor: colorSchema.optional(),
  sortField: sortFieldSchema.optional(),
  sortDirection: sortDirectionSchema.optional(),
  notesLayout: z.enum(['card', 'compact']).optional(),
  startMaximized: z.boolean().optional(),
  confirmBeforeDelete: z.boolean().optional(),
  restoreLastOpenedNote: z.boolean().optional(),
  lastOpenedNoteId: idSchema.nullable().optional(),
  sidebarWidth: z.number().min(180).max(420).optional(),
  notesPanelWidth: z.number().min(220).max(520).optional(),
  sidebarCollapsed: z.boolean().optional(),
})

export const exportNoteInputSchema = z.object({
  noteId: idSchema,
  format: z.enum(['md', 'txt', 'html', 'pdf']),
})

export const optionalNotebookIdSchema = idSchema.nullable().optional()

export const urlStringSchema = z.string().min(1).max(2048)

export const copyTextSchema = z.string().max(100_000)
