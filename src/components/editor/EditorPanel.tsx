import Color from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import TaskItem from '@tiptap/extension-task-item'
import TaskList from '@tiptap/extension-task-list'
import TextAlign from '@tiptap/extension-text-align'
import { TextStyle } from '@tiptap/extension-text-style'
import Typography from '@tiptap/extension-typography'
import Underline from '@tiptap/extension-underline'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {
  AlertCircle,
  Check,
  ChevronRight,
  CloudCheck,
  Copy,
  Download,
  FileText,
  FolderOpen,
  Info,
  Link as LinkIcon,
  ListTodo,
  Loader2,
  MoreHorizontal,
  Pin,
  Plus,
  RotateCcw,
  Tag as TagIcon,
  Trash2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Note } from '../../../shared/types'
import { getApi, unwrap } from '../../services/api'
import { convertMarkdownToHtml, looksLikeMarkdown } from '../../services/markdown'
import { useNotoStore } from '../../stores/useNotoStore'
import { NOTE_COLORS } from '../../utils/colors'
import { formatNoteMetadataDate } from '../../utils/dates'
import { getNotebookIcon } from '../../utils/icons'
import { EmptyState } from '../common/EmptyState'
import { LinkDialog } from '../dialogs/LinkDialog'
import { registerEditorFlush } from '../../services/editorFlush'
import { NotebookIconGlyph } from '../common/NotebookIconGlyph'
import { EditorToolbar } from './EditorToolbar'
import { InlineTag } from './InlineTag'
import { ResizableImage } from './ResizableImage'

interface TagSuggestionState {
  open: boolean
  query: string
  from: number
  to: number
  top: number
  left: number
}

export function EditorPanel() {
  const activeSection = useNotoStore((s) => s.activeSection)
  const activeNotebookId = useNotoStore((s) => s.activeNotebookId)
  const activeTagId = useNotoStore((s) => s.activeTagId)
  const notes = useNotoStore((s) => s.notes)
  const notebooks = useNotoStore((s) => s.notebooks)
  const tags = useNotoStore((s) => s.tags)
  const settings = useNotoStore((s) => s.settings)
  const selectedNoteId = useNotoStore((s) => s.selectedNoteId)
  const focusTitleToken = useNotoStore((s) => s.focusTitleToken)
  const saveStatus = useNotoStore((s) => s.saveStatus)
  const saveError = useNotoStore((s) => s.saveError)

  const updateNote = useNotoStore((s) => s.updateNote)
  const deleteNote = useNotoStore((s) => s.deleteNote)
  const restoreNote = useNotoStore((s) => s.restoreNote)
  const permanentDeleteNote = useNotoStore((s) => s.permanentDeleteNote)
  const duplicateNote = useNotoStore((s) => s.duplicateNote)
  const createNote = useNotoStore((s) => s.createNote)
  const assignTag = useNotoStore((s) => s.assignTag)
  const removeTag = useNotoStore((s) => s.removeTag)
  const createTag = useNotoStore((s) => s.createTag)
  const setSection = useNotoStore((s) => s.setSection)
  const selectNote = useNotoStore((s) => s.selectNote)
  const setNoteInfoOpen = useNotoStore((s) => s.setNoteInfoOpen)
  const setExportDialogOpen = useNotoStore((s) => s.setExportDialogOpen)
  const openConfirm = useNotoStore((s) => s.openConfirm)
  const openContextMenu = useNotoStore((s) => s.openContextMenu)
  const copyNoteLink = useNotoStore((s) => s.copyNoteLink)
  const setSaveStatus = useNotoStore((s) => s.setSaveStatus)
  const pushToast = useNotoStore((s) => s.pushToast)

  const note: Note | null = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) ?? null,
    [notes, selectedNoteId]
  )

  const [titleDraftState, setTitleDraftState] = useState<{ noteId: string | null; value: string }>({
    noteId: note?.id ?? null,
    value: note?.title ?? '',
  })
  const titleDraft =
    titleDraftState.noteId === (note?.id ?? null) ? titleDraftState.value : (note?.title ?? '')
  const setTitleDraft = useCallback(
    (value: string) => setTitleDraftState({ noteId: note?.id ?? null, value }),
    [note?.id]
  )
  const [moreMenuOpen, setMoreMenuOpen] = useState(false)
  const [notebookMenuOpen, setNotebookMenuOpen] = useState(false)
  const [colorMenuOpen, setColorMenuOpen] = useState(false)
  const [tagMenuOpen, setTagMenuOpen] = useState(false)
  const [tagSearch, setTagSearch] = useState('')
  const [linkDialogOpen, setLinkDialogOpen] = useState(false)
  const [linkInitialUrl, setLinkInitialUrl] = useState('')
  const [tagSuggestion, setTagSuggestion] = useState<TagSuggestionState>({
    open: false,
    query: '',
    from: 0,
    to: 0,
    top: 0,
    left: 0,
  })

  const titleRef = useRef<HTMLTextAreaElement>(null)
  const moreMenuRef = useRef<HTMLDivElement>(null)
  const notebookMenuRef = useRef<HTMLDivElement>(null)
  const colorMenuRef = useRef<HTMLDivElement>(null)
  const tagMenuRef = useRef<HTMLDivElement>(null)
  const isHydratingRef = useRef(false)
  const pendingPatchRef = useRef<{ noteId: string; title?: string; content_json?: string } | null>(null)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const noteIdRef = useRef<string | null>(null)

  useEffect(() => {
    noteIdRef.current = note?.id ?? null
  }, [note?.id])

  const flushSave = useCallback(async () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    const pending = pendingPatchRef.current
    if (!pending) return
    pendingPatchRef.current = null
    await updateNote({
      id: pending.noteId,
      title: pending.title,
      content_json: pending.content_json,
    })
  }, [updateNote])

  useEffect(() => {
    return registerEditorFlush(flushSave)
  }, [flushSave])

  const scheduleSave = useCallback(
    (noteId: string, patch: { title?: string; content_json?: string }) => {
      const existing = pendingPatchRef.current
      pendingPatchRef.current =
        existing && existing.noteId === noteId
          ? { ...existing, ...patch }
          : { noteId, ...patch }

      setSaveStatus('saving', null)

      if (!settings.autoSave) return
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
      debounceTimerRef.current = setTimeout(() => {
        void flushSave()
      }, settings.autoSaveIntervalMs)
    },
    [flushSave, setSaveStatus, settings.autoSave, settings.autoSaveIntervalMs]
  )

  const handleOpenInternalOrExternalLink = useCallback(
    async (href: string) => {
      if (href.startsWith('noto://note/')) {
        const targetId = href.replace('noto://note/', '').trim()
        if (targetId) {
          await flushSave()
          const target = notes.find((n) => n.id === targetId)
          if (target) {
            selectNote(target.id)
          } else {
            try {
              const fetched = unwrap(await getApi().notes.get(targetId))
              if (fetched && !fetched.is_deleted) {
                await setSection('all')
                selectNote(fetched.id)
              } else {
                pushToast('Linked note was not found or is in Trash.', 'error')
              }
            } catch {
              pushToast('Could not open linked note.', 'error')
            }
          }
        }
        return
      }
      try {
        unwrap(await getApi().system.openExternal(href))
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Unable to open link.', 'error')
      }
    },
    [flushSave, notes, selectNote, setSection, pushToast]
  )

  const handleImageFile = useCallback(
    async (file: File): Promise<string | null> => {
      const activeId = noteIdRef.current
      if (!activeId) return null
      try {
        const buf = new Uint8Array(await file.arrayBuffer())
        const attachment = unwrap(
          await getApi().attachments.saveBuffer({
            noteId: activeId,
            fileName: file.name || 'pasted-image.png',
            mimeType: file.type || 'image/png',
            data: buf,
          })
        )
        return attachment.url
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Failed to save image.', 'error')
        return null
      }
    },
    [pushToast]
  )

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2, 3] },
          link: false,
          underline: false,
        }),
        Underline,
        TextStyle,
        Color,
        Highlight.configure({ multicolor: true }),
        TextAlign.configure({ types: ['heading', 'paragraph'] }),
        TaskList,
        TaskItem.configure({ nested: true }),
        Placeholder.configure({
          placeholder: 'Start writing… Type # for headings or tags, - for lists, [] for checklists',
        }),
        ...(settings.markdownShortcuts ? [Typography] : []),
        Link.configure({
          openOnClick: false,
          autolink: true,
          HTMLAttributes: {
            rel: 'noopener noreferrer nofollow',
          },
        }),
        ResizableImage.configure({
          allowBase64: false,
        }),
        InlineTag,
      ],
      editorProps: {
        attributes: {
          class: 'noto-editor-content',
          spellcheck: String(settings.spellcheck),
        },
        handleClick: (_view, _pos, event) => {
          const target = event.target as HTMLElement | null
          const anchor = target?.closest('a')
          if (anchor) {
            const href = anchor.getAttribute('href')
            if (href) {
              event.preventDefault()
              void handleOpenInternalOrExternalLink(href)
              return true
            }
          }
          const tagEl = target?.closest('[data-inline-tag]') as HTMLElement | null
          if (tagEl) {
            const tagId = tagEl.getAttribute('data-inline-tag')
            if (tagId) {
              void setSection('tag', { tagId })
              return true
            }
          }
          return false
        },
        handlePaste: (view, event) => {
          const clipboard = event.clipboardData
          if (!clipboard) return false

          // 1. Handle pasted image files from clipboard
          const imageItems = Array.from(clipboard.items).filter((i) => i.type.startsWith('image/'))
          if (imageItems.length > 0) {
            const file = imageItems[0].getAsFile()
            if (file) {
              event.preventDefault()
              void handleImageFile(file).then((url) => {
                if (url && view && !view.isDestroyed) {
                  const node = view.state.schema.nodes.image?.create({ src: url, alt: file.name })
                  if (node) {
                    view.dispatch(view.state.tr.replaceSelectionWith(node))
                  }
                }
              })
              return true
            }
          }

          // 2. Convert pasted Markdown plain text when no rich HTML is present
          const html = clipboard.getData('text/html')
          const text = clipboard.getData('text/plain')
          if (settings.markdownShortcuts && !html && text && looksLikeMarkdown(text)) {
            event.preventDefault()
            const converted = convertMarkdownToHtml(text)
            editor?.chain().focus().insertContent(converted).run()
            return true
          }

          return false
        },
        handleDrop: (view, event, _slice, moved) => {
          if (moved || !event.dataTransfer?.files?.length) return false
          const file = Array.from(event.dataTransfer.files).find((f) =>
            f.type.startsWith('image/')
          )
          if (!file) return false
          event.preventDefault()
          const coords = view.posAtCoords({ left: event.clientX, top: event.clientY })
          void handleImageFile(file).then((url) => {
            if (url && !view.isDestroyed) {
              const node = view.state.schema.nodes.image?.create({ src: url, alt: file.name })
              if (node) {
                const pos = coords?.pos ?? view.state.selection.from
                view.dispatch(view.state.tr.insert(pos, node))
              }
            }
          })
          return true
        },
      },
      onUpdate: ({ editor: ed }) => {
        if (isHydratingRef.current) return
        const activeId = noteIdRef.current
        if (!activeId) return
        const json = JSON.stringify(ed.getJSON())
        scheduleSave(activeId, { content_json: json })

        // Detect `#tag` typing for tag suggestion popup
        const { from } = ed.state.selection
        const textBefore = ed.state.doc.textBetween(Math.max(0, from - 40), from, '\n', '\uFFFC')
        const match = textBefore.match(/(?:^|\s)#([^\s#]{0,30})$/)
        if (match && !ed.isActive('codeBlock')) {
          const query = match[1]
          const hashStart = from - query.length - 1
          try {
            const coords = ed.view.coordsAtPos(from)
            setTagSuggestion({
              open: true,
              query,
              from: hashStart,
              to: from,
              top: coords.bottom + 6,
              left: Math.min(coords.left, window.innerWidth - 240),
            })
          } catch {
            setTagSuggestion((s) => ({ ...s, open: false }))
          }
        } else if (tagSuggestion.open) {
          setTagSuggestion((s) => ({ ...s, open: false }))
        }
      },
      onBlur: () => {
        setTimeout(() => {
          setTagSuggestion((s) => ({ ...s, open: false }))
        }, 180)
      },
    },
    [settings.spellcheck, settings.markdownShortcuts]
  )

  // Hydrate editor whenever selected note changes (flushing previous note edits first!)
  const prevNoteIdRef = useRef<string | null>(null)
  const noteContentJsonRef = useRef<string>(note?.content_json ?? '')
  useEffect(() => {
    noteContentJsonRef.current = note?.content_json ?? ''
  }, [note?.content_json])
  const noteId = note?.id ?? null
  const noteIsDeleted = note?.is_deleted ?? false
  useEffect(() => {
    if (!editor) return

    if (prevNoteIdRef.current && prevNoteIdRef.current !== noteId) {
      void flushSave()
    }
    prevNoteIdRef.current = noteId

    if (!noteId) {
      isHydratingRef.current = true
      editor.commands.setContent({ type: 'doc', content: [{ type: 'paragraph' }] }, { emitUpdate: false })
      isHydratingRef.current = false
      return
    }

    isHydratingRef.current = true
    try {
      const parsed = JSON.parse(noteContentJsonRef.current)
      editor.commands.setContent(parsed, { emitUpdate: false })
    } catch {
      editor.commands.setContent({ type: 'doc', content: [{ type: 'paragraph' }] }, { emitUpdate: false })
    }
    editor.setEditable(!noteIsDeleted)
    setSaveStatus('saved', null)
    isHydratingRef.current = false
  }, [editor, noteId, noteIsDeleted, flushSave, setSaveStatus])

  // Auto-resize title textarea
  useEffect(() => {
    if (!titleRef.current) return
    titleRef.current.style.height = 'auto'
    titleRef.current.style.height = `${titleRef.current.scrollHeight}px`
  }, [titleDraft, note?.id])

  // Focus title field after creating a new note
  useEffect(() => {
    if (focusTitleToken > 0 && titleRef.current) {
      titleRef.current.focus()
      titleRef.current.select()
    }
  }, [focusTitleToken])

  // Close dropdown menus on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as Node
      if (moreMenuOpen && moreMenuRef.current && !moreMenuRef.current.contains(target)) {
        setMoreMenuOpen(false)
      }
      if (notebookMenuOpen && notebookMenuRef.current && !notebookMenuRef.current.contains(target)) {
        setNotebookMenuOpen(false)
      }
      if (colorMenuOpen && colorMenuRef.current && !colorMenuRef.current.contains(target)) {
        setColorMenuOpen(false)
      }
      if (tagMenuOpen && tagMenuRef.current && !tagMenuRef.current.contains(target)) {
        setTagMenuOpen(false)
      }
    }
    window.addEventListener('mousedown', handleClick)
    return () => window.removeEventListener('mousedown', handleClick)
  }, [moreMenuOpen, notebookMenuOpen, colorMenuOpen, tagMenuOpen])

  const handleTitleChange = (val: string) => {
    setTitleDraft(val)
    if (note && !note.is_deleted) {
      scheduleSave(note.id, { title: val })
    }
  }

  const handlePickImage = async () => {
    if (!note || !editor || note.is_deleted) return
    try {
      const attachment = unwrap(await getApi().attachments.pickImage(note.id))
      if (attachment) {
        editor.chain().focus().setImage({ src: attachment.url, alt: attachment.file_name }).run()
      }
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to insert image.', 'error')
    }
  }

  const handleOpenLinkDialog = () => {
    if (!editor) return
    const currentHref = (editor.getAttributes('link').href as string | undefined) ?? ''
    setLinkInitialUrl(currentHref)
    setLinkDialogOpen(true)
  }

  const handleApplyLink = (url: string) => {
    if (!editor) return
    const isInternal = url.startsWith('noto://note/')
    if (editor.state.selection.empty && !editor.isActive('link')) {
      const label = isInternal
        ? notes.find((n) => n.id === url.replace('noto://note/', ''))?.title || 'Note'
        : url
      editor
        .chain()
        .focus()
        .insertContent(
          `<a href="${url}"${isInternal ? ' data-note-link="true"' : ''}>${label}</a> `
        )
        .run()
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange('link')
        .setLink({
          href: url,
          ...(isInternal ? { 'data-note-link': 'true' } : {}),
        } as Parameters<ReturnType<typeof editor.chain>['setLink']>[0])
        .run()
    }
  }

  const handleSelectTagSuggestion = async (tagName: string, existingTagId?: string) => {
    if (!editor || !note) return
    let tagId = existingTagId
    let color: string
    if (existingTagId) {
      color = tags.find((t) => t.id === existingTagId)?.color ?? '#888780'
    } else {
      const created = await createTag(tagName)
      if (!created) return
      tagId = created.id
      color = created.color
    }
    if (!tagId) return
    await assignTag(note.id, tagId)

    editor
      .chain()
      .focus()
      .deleteRange({ from: tagSuggestion.from, to: tagSuggestion.to })
      .insertContent([
        { type: 'inlineTag', attrs: { id: tagId, label: tagName, color } },
        { type: 'text', text: ' ' },
      ])
      .run()
    setTagSuggestion((s) => ({ ...s, open: false }))
  }

  const handleDeleteNote = () => {
    if (!note) return
    if (note.is_deleted) {
      openConfirm({
        title: 'Delete permanently?',
        message: `"${note.title || 'Untitled Note'}" will be permanently deleted and cannot be recovered.`,
        confirmLabel: 'Delete Permanently',
        danger: true,
        onConfirm: () => permanentDeleteNote(note.id),
      })
      return
    }
    if (settings.confirmBeforeDelete) {
      openConfirm({
        title: 'Move note to Trash?',
        message: `"${note.title || 'Untitled Note'}" will be moved to Trash where you can restore it later.`,
        confirmLabel: 'Move to Trash',
        danger: true,
        onConfirm: () => deleteNote(note.id),
      })
    } else {
      void deleteNote(note.id)
    }
  }

  const handleEditorContextMenu = (e: React.MouseEvent) => {
    if (!editor || !note) return
    e.preventDefault()
    const hasSelection = !editor.state.selection.empty
    openContextMenu(e.clientX, e.clientY, [
      { id: 'cut', label: 'Cut', shortcut: 'Ctrl+X', disabled: !hasSelection || note.is_deleted, onClick: () => document.execCommand('cut') },
      { id: 'copy', label: 'Copy', shortcut: 'Ctrl+C', disabled: !hasSelection, onClick: () => document.execCommand('copy') },
      { id: 'paste', label: 'Paste', shortcut: 'Ctrl+V', disabled: note.is_deleted, onClick: () => document.execCommand('paste') },
      { id: 'bold', label: 'Bold', shortcut: 'Ctrl+B', dividerBefore: true, disabled: note.is_deleted, onClick: () => editor.chain().focus().toggleBold().run() },
      { id: 'italic', label: 'Italic', shortcut: 'Ctrl+I', disabled: note.is_deleted, onClick: () => editor.chain().focus().toggleItalic().run() },
      { id: 'link', label: 'Insert link…', disabled: note.is_deleted, onClick: handleOpenLinkDialog },
      { id: 'image', label: 'Insert image…', disabled: note.is_deleted, onClick: () => void handlePickImage() },
      { id: 'info', label: 'Note info', dividerBefore: true, onClick: () => setNoteInfoOpen(true) },
    ])
  }

  const currentNotebook = notebooks.find((n) => n.id === note?.notebook_id) ?? null

  const breadcrumbParent = useMemo(() => {
    if (activeSection === 'trash') return 'Trash'
    if (activeSection === 'notebook') {
      return notebooks.find((n) => n.id === activeNotebookId)?.name ?? 'Notebooks'
    }
    if (activeSection === 'tag') {
      const t = tags.find((tg) => tg.id === activeTagId)
      return t ? `#${t.name}` : 'All Tags'
    }
    return 'All Notes'
  }, [activeSection, activeNotebookId, activeTagId, notebooks, tags])

  const filteredTagSuggestions = useMemo(() => {
    const q = tagSuggestion.query.toLowerCase()
    return tags.filter((t) => t.name.toLowerCase().includes(q)).slice(0, 6)
  }, [tags, tagSuggestion.query])

  const exactTagExists = useMemo(() => {
    const q = tagSuggestion.query.trim().toLowerCase()
    return Boolean(q) && tags.some((t) => t.name.toLowerCase() === q)
  }, [tags, tagSuggestion.query])

  const availableNoteTags = useMemo(() => {
    const q = tagSearch.trim().toLowerCase()
    const assignedIds = new Set(note?.tags.map((t) => t.id) ?? [])
    return tags.filter(
      (t) => !assignedIds.has(t.id) && (!q || t.name.toLowerCase().includes(q))
    )
  }, [tags, note?.tags, tagSearch])

  if (!note) {
    return (
      <main
        className="flex h-full flex-1 flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--color-editor)' }}
      >
        <div className="app-drag h-10 shrink-0" />
        <div className="flex flex-1 items-center justify-center">
          <EmptyState
            icon={FileText}
            title="Select a note to start writing"
            description="Choose a note from the list or create a fresh page to capture your next idea."
            actionLabel={activeSection === 'trash' ? undefined : 'Create New Note'}
            onAction={activeSection === 'trash' ? undefined : () => void createNote()}
          />
        </div>
      </main>
    )
  }

  return (
    <main
      className="flex h-full flex-1 flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--color-editor)' }}
    >
      {/* Top editor header bar */}
      <header className="app-drag flex h-12 shrink-0 items-center justify-between gap-3 px-5">
        {/* Auto-save indicator */}
        <div className="app-no-drag flex items-center gap-2 text-xs">
          {saveStatus === 'saving' && (
            <span className="flex items-center gap-1.5" style={{ color: 'var(--color-text-secondary)' }}>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Saving...
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="flex items-center gap-1.5" style={{ color: 'var(--color-text-muted)' }}>
              <CloudCheck className="h-3.5 w-3.5" style={{ color: 'var(--color-success)' }} />
              Saved
            </span>
          )}
          {saveStatus === 'error' && (
            <button
              type="button"
              onClick={() => void flushSave()}
              title={saveError ?? 'Click to retry saving'}
              className="flex items-center gap-1.5 rounded-md px-2 py-0.5 font-medium transition-colors hover:bg-[var(--color-danger-soft)]"
              style={{ color: 'var(--color-danger)' }}
            >
              <AlertCircle className="h-3.5 w-3.5" />
              Unable to save · Retry
            </button>
          )}
        </div>

        {/* Right actions */}
        <div className="app-no-drag flex items-center gap-1">
          {!note.is_deleted && (
            <>
              <button
                type="button"
                onClick={() => void updateNote({ id: note.id, is_pinned: !note.is_pinned })}
                title={note.is_pinned ? 'Unpin note' : 'Pin note'}
                aria-label={note.is_pinned ? 'Unpin note' : 'Pin note'}
                className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-hover)]"
                style={{
                  color: note.is_pinned ? 'var(--color-accent)' : 'var(--color-text-secondary)',
                }}
              >
                <Pin className={`h-4 w-4 ${note.is_pinned ? 'rotate-45' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => editor?.chain().focus().toggleTaskList().run()}
                title="Toggle checklist"
                aria-label="Toggle checklist"
                className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-hover)]"
                style={{
                  color: editor?.isActive('taskList')
                    ? 'var(--color-text-primary)'
                    : 'var(--color-text-secondary)',
                  backgroundColor: editor?.isActive('taskList')
                    ? 'var(--color-accent-soft)'
                    : 'transparent',
                }}
              >
                <ListTodo className="h-4 w-4" />
              </button>
            </>
          )}

          {/* More options menu */}
          <div className="relative" ref={moreMenuRef}>
            <button
              type="button"
              onClick={() => setMoreMenuOpen((v) => !v)}
              title="More options"
              aria-label="More options"
              className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-hover)]"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {moreMenuOpen && (
              <div
                className="animate-pop-in absolute top-full right-0 z-40 mt-1 w-56 rounded-xl border p-1.5"
                style={{
                  backgroundColor: 'var(--color-popover)',
                  borderColor: 'var(--color-border)',
                  boxShadow: 'var(--shadow-popover)',
                }}
              >
                {!note.is_deleted ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false)
                        void updateNote({ id: note.id, is_pinned: !note.is_pinned })
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors hover:bg-[var(--color-hover)]"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      <Pin className="h-3.5 w-3.5" />
                      {note.is_pinned ? 'Unpin note' : 'Pin note'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false)
                        setColorMenuOpen(true)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors hover:bg-[var(--color-hover)]"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border"
                        style={{
                          backgroundColor: note.color ?? 'transparent',
                          borderColor: note.color ? 'transparent' : 'var(--color-border)',
                        }}
                      />
                      Change note color
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false)
                        setNotebookMenuOpen(true)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors hover:bg-[var(--color-hover)]"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      Move to notebook
                    </button>

                    <div className="my-1 h-px" style={{ backgroundColor: 'var(--color-border)' }} />

                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false)
                        void duplicateNote(note.id)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors hover:bg-[var(--color-hover)]"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicate note
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false)
                        setExportDialogOpen(true)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors hover:bg-[var(--color-hover)]"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export note…
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false)
                        void copyNoteLink(note.id, note.title)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors hover:bg-[var(--color-hover)]"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      <LinkIcon className="h-3.5 w-3.5" />
                      Copy note link
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false)
                        setNoteInfoOpen(true)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors hover:bg-[var(--color-hover)]"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      <Info className="h-3.5 w-3.5" />
                      Note information
                    </button>

                    <div className="my-1 h-px" style={{ backgroundColor: 'var(--color-border)' }} />

                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false)
                        handleDeleteNote()
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors hover:bg-[var(--color-danger-soft)]"
                      style={{ color: 'var(--color-danger)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Move to Trash
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false)
                        void restoreNote(note.id)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors hover:bg-[var(--color-hover)]"
                      style={{ color: 'var(--color-success)' }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore note
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false)
                        setNoteInfoOpen(true)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors hover:bg-[var(--color-hover)]"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      <Info className="h-3.5 w-3.5" />
                      Note information
                    </button>
                    <div className="my-1 h-px" style={{ backgroundColor: 'var(--color-border)' }} />
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false)
                        handleDeleteNote()
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors hover:bg-[var(--color-danger-soft)]"
                      style={{ color: 'var(--color-danger)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete permanently
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Formatting Toolbar */}
      {!note.is_deleted && (
        <EditorToolbar
          editor={editor}
          disabled={note.is_deleted}
          onInsertLink={handleOpenLinkDialog}
          onInsertImage={() => void handlePickImage()}
        />
      )}

      {/* Trash banner */}
      {note.is_deleted && (
        <div
          className="flex shrink-0 items-center justify-between gap-3 border-y px-6 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--color-danger-soft)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-primary)',
          }}
        >
          <span>This note is in Trash. Restore it to continue editing.</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void restoreNote(note.id)}
              className="rounded-lg px-2.5 py-1 font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--color-success)',
                color: '#17231E',
              }}
            >
              Restore
            </button>
            <button
              type="button"
              onClick={handleDeleteNote}
              className="rounded-lg px-2.5 py-1 font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--color-danger)',
                color: '#FFFFFF',
              }}
            >
              Delete Forever
            </button>
          </div>
        </div>
      )}

      {/* Scrollable Editor Canvas */}
      <div className="flex-1 overflow-y-auto px-8 py-7" onContextMenu={handleEditorContextMenu}>
        <div className="mx-auto max-w-[740px]">
          {/* Editable Note Title */}
          <textarea
            ref={titleRef}
            rows={1}
            readOnly={note.is_deleted}
            value={titleDraft}
            onChange={(e) => handleTitleChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                editor?.commands.focus('start')
              }
            }}
            placeholder="Untitled Note"
            aria-label="Note title"
            className="w-full resize-none overflow-hidden bg-transparent text-[30px] font-bold leading-tight tracking-tight outline-none placeholder:text-[var(--color-text-muted)]"
            style={{ color: 'var(--color-text-primary)' }}
          />

          {/* Metadata Bar */}
          <div
            className="mt-2.5 mb-5 flex flex-wrap items-center gap-x-2.5 gap-y-2 border-b pb-4 text-[12.5px]"
            style={{
              borderColor: 'var(--color-border-subtle)',
              color: 'var(--color-text-secondary)',
            }}
          >
            <span className="tabular-nums">{formatNoteMetadataDate(note.updated_at)}</span>
            <span style={{ color: 'var(--color-border)' }}>|</span>

            {/* Notebook selector */}
            <div className="relative" ref={notebookMenuRef}>
              <button
                type="button"
                disabled={note.is_deleted}
                onClick={() => setNotebookMenuOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-md px-1.5 py-0.5 transition-colors hover:bg-[var(--color-hover)] disabled:opacity-60"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                <NotebookIconGlyph
                  iconId={currentNotebook?.icon}
                  className="h-3.5 w-3.5"
                  style={{ color: currentNotebook?.color ?? 'var(--color-text-muted)' }}
                />
                <span>{currentNotebook?.name ?? 'No Notebook'}</span>
              </button>

              {notebookMenuOpen && (
                <div
                  className="animate-pop-in absolute top-full left-0 z-40 mt-1 w-48 rounded-xl border p-1"
                  style={{
                    backgroundColor: 'var(--color-popover)',
                    borderColor: 'var(--color-border)',
                    boxShadow: 'var(--shadow-popover)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setNotebookMenuOpen(false)
                      void updateNote({ id: note.id, notebook_id: null })
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs hover:bg-[var(--color-hover)]"
                    style={{ color: 'var(--color-text-primary)' }}
                  >
                    <span>No Notebook</span>
                    {!note.notebook_id && <Check className="h-3.5 w-3.5" />}
                  </button>
                  {notebooks.map((nb) => {
                    const NbIcon = getNotebookIcon(nb.icon)
                    return (
                      <button
                        key={nb.id}
                        type="button"
                        onClick={() => {
                          setNotebookMenuOpen(false)
                          void updateNote({ id: note.id, notebook_id: nb.id })
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs hover:bg-[var(--color-hover)]"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <NbIcon className="h-3.5 w-3.5 shrink-0" style={{ color: nb.color }} />
                          <span className="truncate">{nb.name}</span>
                        </span>
                        {note.notebook_id === nb.id && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <span style={{ color: 'var(--color-border)' }}>|</span>

            {/* Note Color selector */}
            <div className="relative" ref={colorMenuRef}>
              <button
                type="button"
                disabled={note.is_deleted}
                onClick={() => setColorMenuOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-md px-1.5 py-0.5 transition-colors hover:bg-[var(--color-hover)] disabled:opacity-60"
                title="Change note color"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full border"
                  style={{
                    backgroundColor: note.color ?? 'transparent',
                    borderColor: note.color ? 'transparent' : 'var(--color-text-muted)',
                  }}
                />
                <span>{NOTE_COLORS.find((c) => c.value === note.color)?.name ?? 'Color'}</span>
              </button>

              {colorMenuOpen && (
                <div
                  className="animate-pop-in absolute top-full left-0 z-40 mt-1 flex items-center gap-1.5 rounded-xl border p-2"
                  style={{
                    backgroundColor: 'var(--color-popover)',
                    borderColor: 'var(--color-border)',
                    boxShadow: 'var(--shadow-popover)',
                  }}
                >
                  {NOTE_COLORS.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      title={c.name}
                      onClick={() => {
                        setColorMenuOpen(false)
                        void updateNote({ id: note.id, color: c.value })
                      }}
                      className="flex h-5 w-5 items-center justify-center rounded-full border transition-transform hover:scale-110"
                      style={{
                        backgroundColor: c.value ?? 'transparent',
                        borderColor:
                          note.color === c.value
                            ? 'var(--color-text-primary)'
                            : c.value
                              ? 'transparent'
                              : 'var(--color-border)',
                      }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Assigned tag pills */}
            <div className="flex flex-wrap items-center gap-1.5 pl-1">
              {note.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium"
                  style={{
                    backgroundColor: 'var(--color-card-bg)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text-primary)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => void setSection('tag', { tagId: tag.id })}
                    className="flex items-center gap-1 hover:underline"
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: tag.color }}
                    />
                    #{tag.name}
                  </button>
                  {!note.is_deleted && (
                    <button
                      type="button"
                      onClick={() => void removeTag(note.id, tag.id)}
                      aria-label={`Remove tag ${tag.name}`}
                      className="ml-0.5 rounded-full p-0.5 hover:bg-[var(--color-hover)]"
                      style={{ color: 'var(--color-text-muted)' }}
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  )}
                </span>
              ))}

              {!note.is_deleted && (
                <div className="relative" ref={tagMenuRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setTagSearch('')
                      setTagMenuOpen((v) => !v)
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-dashed px-2 py-0.5 text-[11px] font-medium transition-colors hover:bg-[var(--color-hover)]"
                    style={{
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-text-secondary)',
                    }}
                  >
                    <Plus className="h-2.5 w-2.5" />
                    Tag
                  </button>

                  {tagMenuOpen && (
                    <div
                      className="animate-pop-in absolute top-full left-0 z-40 mt-1 w-52 rounded-xl border p-2"
                      style={{
                        backgroundColor: 'var(--color-popover)',
                        borderColor: 'var(--color-border)',
                        boxShadow: 'var(--shadow-popover)',
                      }}
                    >
                      <input
                        type="text"
                        autoFocus
                        value={tagSearch}
                        onChange={(e) => setTagSearch(e.target.value)}
                        placeholder="Add or create tag..."
                        className="mb-1.5 w-full rounded-lg border px-2 py-1 text-xs outline-none focus:border-[var(--color-accent)]"
                        style={{
                          backgroundColor: 'var(--color-input-bg)',
                          borderColor: 'var(--color-border)',
                          color: 'var(--color-text-primary)',
                        }}
                      />
                      <div className="max-h-40 space-y-0.5 overflow-y-auto">
                        {availableNoteTags.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              void assignTag(note.id, t.id)
                              setTagSearch('')
                              setTagMenuOpen(false)
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-[var(--color-hover)]"
                            style={{ color: 'var(--color-text-primary)' }}
                          >
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: t.color }}
                            />
                            <span className="truncate">#{t.name}</span>
                          </button>
                        ))}
                        {tagSearch.trim() &&
                          !tags.some(
                            (t) =>
                              t.name.toLowerCase() ===
                              tagSearch.trim().replace(/^#+/, '').toLowerCase()
                          ) && (
                            <button
                              type="button"
                              onClick={async () => {
                                const created = await createTag(tagSearch.trim())
                                if (created) {
                                  await assignTag(note.id, created.id)
                                  setTagSearch('')
                                  setTagMenuOpen(false)
                                }
                              }}
                              className="flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-xs font-medium hover:bg-[var(--color-hover)]"
                              style={{ color: 'var(--color-text-primary)' }}
                            >
                              <TagIcon className="h-3 w-3" style={{ color: 'var(--color-accent)' }} />
                              Create "#{tagSearch.trim().replace(/^#+/, '')}"
                            </button>
                          )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Rich-Text Editor */}
          <EditorContent editor={editor} />
        </div>
      </div>

      {/* Inline #tag suggestion popover */}
      {tagSuggestion.open && (filteredTagSuggestions.length > 0 || tagSuggestion.query.trim()) && (
        <div
          className="animate-pop-in fixed z-50 w-56 rounded-xl border p-1.5"
          style={{
            top: Math.min(tagSuggestion.top, window.innerHeight - 220),
            left: tagSuggestion.left,
            backgroundColor: 'var(--color-popover)',
            borderColor: 'var(--color-border)',
            boxShadow: 'var(--shadow-popover)',
          }}
        >
          <div
            className="px-2 py-1 text-[10px] font-semibold tracking-wider uppercase"
            style={{ color: 'var(--color-text-muted)' }}
          >
            Insert Tag
          </div>
          {filteredTagSuggestions.map((t) => (
            <button
              key={t.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault()
                void handleSelectTagSuggestion(t.name, t.id)
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-[var(--color-hover)]"
              style={{ color: 'var(--color-text-primary)' }}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: t.color }} />
              <span className="truncate">#{t.name}</span>
            </button>
          ))}
          {tagSuggestion.query.trim() && !exactTagExists && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault()
                void handleSelectTagSuggestion(tagSuggestion.query.trim())
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium hover:bg-[var(--color-hover)]"
              style={{ color: 'var(--color-text-primary)' }}
            >
              <Plus className="h-3 w-3" style={{ color: 'var(--color-accent)' }} />
              Create "#{tagSuggestion.query.trim()}"
            </button>
          )}
        </div>
      )}

      {/* Bottom Breadcrumb Navigation */}
      <footer
        className="flex h-8 shrink-0 items-center justify-between border-t px-5 text-[11.5px]"
        style={{
          borderColor: 'var(--color-border-subtle)',
          color: 'var(--color-text-muted)',
        }}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (activeSection === 'trash') {
                void setSection('trash')
              } else if (activeSection === 'notebook') {
                void setSection('notebook', { notebookId: activeNotebookId })
              } else if (activeSection === 'tag') {
                void setSection('tag', { tagId: activeTagId })
              } else {
                void setSection('all')
              }
            }}
            className="shrink-0 transition-colors hover:text-[var(--color-text-primary)] hover:underline"
          >
            {breadcrumbParent}
          </button>
          <ChevronRight className="h-3 w-3 shrink-0 opacity-60" />
          <span className="truncate" style={{ color: 'var(--color-text-secondary)' }}>
            {titleDraft || 'Untitled Note'}
          </span>
        </div>
        <span className="ml-4 hidden shrink-0 tabular-nums sm:inline">
          {note.content_text.trim() ? `${note.content_text.trim().split(/\s+/).length} words` : '0 words'}
        </span>
      </footer>

      {/* Link Dialog */}
      <LinkDialog
        open={linkDialogOpen}
        initialUrl={linkInitialUrl}
        onClose={() => setLinkDialogOpen(false)}
        onSubmit={handleApplyLink}
        onRemove={() => editor?.chain().focus().unsetLink().run()}
      />
    </main>
  )
}
