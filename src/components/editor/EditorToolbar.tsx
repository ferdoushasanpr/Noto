import type { Editor } from '@tiptap/react'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Code,
  FileCode2,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  Minus,
  Palette,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { HIGHLIGHT_COLORS, TEXT_COLORS } from '../../utils/colors'

interface EditorToolbarProps {
  editor: Editor | null
  disabled?: boolean
  onInsertLink: () => void
  onInsertImage: () => void
}

export function EditorToolbar({
  editor,
  disabled = false,
  onInsertLink,
  onInsertImage,
}: EditorToolbarProps) {
  const [openMenu, setOpenMenu] = useState<'heading' | 'textColor' | 'highlight' | null>(null)
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!openMenu) return
    const handleClick = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null)
      }
    }
    window.addEventListener('mousedown', handleClick)
    return () => window.removeEventListener('mousedown', handleClick)
  }, [openMenu])

  if (!editor) return null

  const activeHeadingLabel = editor.isActive('heading', { level: 1 })
    ? 'Heading 1'
    : editor.isActive('heading', { level: 2 })
      ? 'Heading 2'
      : editor.isActive('heading', { level: 3 })
        ? 'Heading 3'
        : 'Normal'

  const toolBtn = (
    active: boolean,
    label: string,
    onClick: () => void,
    icon: React.ReactNode,
    shortcut?: string,
    isDisabled?: boolean
  ) => (
    <button
      type="button"
      title={shortcut ? `${label} (${shortcut})` : label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled || isDisabled}
      onMouseDown={(e) => {
        e.preventDefault()
        if (!disabled && !isDisabled) onClick()
      }}
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors disabled:opacity-35"
      style={{
        backgroundColor: active ? 'var(--color-accent-soft)' : 'transparent',
        color: active ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
      }}
    >
      {icon}
    </button>
  )

  const divider = (
    <div
      className="mx-1 h-4 w-px shrink-0"
      style={{ backgroundColor: 'var(--color-border)' }}
    />
  )

  return (
    <div
      ref={barRef}
      className="flex shrink-0 flex-wrap items-center gap-0.5 border-y px-5 py-1.5"
      style={{
        borderColor: 'var(--color-border-subtle)',
        backgroundColor: 'var(--color-editor)',
      }}
    >
      {/* Undo / Redo */}
      {toolBtn(
        false,
        'Undo',
        () => editor.chain().focus().undo().run(),
        <Undo2 className="h-3.5 w-3.5" />,
        'Ctrl+Z',
        !editor.can().undo()
      )}
      {toolBtn(
        false,
        'Redo',
        () => editor.chain().focus().redo().run(),
        <Redo2 className="h-3.5 w-3.5" />,
        'Ctrl+Shift+Z',
        !editor.can().redo()
      )}

      {divider}

      {/* Heading selector */}
      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          onMouseDown={(e) => {
            e.preventDefault()
            setOpenMenu(openMenu === 'heading' ? null : 'heading')
          }}
          className="flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors hover:bg-[var(--color-hover)] disabled:opacity-40"
          style={{ color: 'var(--color-text-primary)' }}
        >
          <span className="w-[62px] text-left truncate">{activeHeadingLabel}</span>
          <ChevronDown className="h-3 w-3" style={{ color: 'var(--color-text-secondary)' }} />
        </button>

        {openMenu === 'heading' && (
          <div
            className="animate-pop-in absolute top-full left-0 z-40 mt-1 w-36 rounded-xl border p-1"
            style={{
              backgroundColor: 'var(--color-popover)',
              borderColor: 'var(--color-border)',
              boxShadow: 'var(--shadow-popover)',
            }}
          >
            {[
              { label: 'Normal text', active: !editor.isActive('heading'), run: () => editor.chain().focus().setParagraph().run(), cls: 'text-[13px]' },
              { label: 'Heading 1', active: editor.isActive('heading', { level: 1 }), run: () => editor.chain().focus().toggleHeading({ level: 1 }).run(), cls: 'text-[16px] font-bold' },
              { label: 'Heading 2', active: editor.isActive('heading', { level: 2 }), run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), cls: 'text-[14.5px] font-semibold' },
              { label: 'Heading 3', active: editor.isActive('heading', { level: 3 }), run: () => editor.chain().focus().toggleHeading({ level: 3 }).run(), cls: 'text-[13px] font-semibold' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault()
                  item.run()
                  setOpenMenu(null)
                }}
                className={`flex w-full items-center rounded-lg px-2.5 py-1.5 text-left transition-colors hover:bg-[var(--color-hover)] ${item.cls}`}
                style={{
                  backgroundColor: item.active ? 'var(--color-accent-soft)' : 'transparent',
                  color: 'var(--color-text-primary)',
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {divider}

      {/* Inline text marks */}
      {toolBtn(editor.isActive('bold'), 'Bold', () => editor.chain().focus().toggleBold().run(), <Bold className="h-3.5 w-3.5" />, 'Ctrl+B')}
      {toolBtn(editor.isActive('italic'), 'Italic', () => editor.chain().focus().toggleItalic().run(), <Italic className="h-3.5 w-3.5" />, 'Ctrl+I')}
      {toolBtn(editor.isActive('underline'), 'Underline', () => editor.chain().focus().toggleUnderline().run(), <Underline className="h-3.5 w-3.5" />, 'Ctrl+U')}
      {toolBtn(editor.isActive('strike'), 'Strikethrough', () => editor.chain().focus().toggleStrike().run(), <Strikethrough className="h-3.5 w-3.5" />)}
      {toolBtn(editor.isActive('code'), 'Inline code', () => editor.chain().focus().toggleCode().run(), <Code className="h-3.5 w-3.5" />)}

      {/* Text Color */}
      <div className="relative">
        <button
          type="button"
          title="Text color"
          aria-label="Text color"
          disabled={disabled}
          onMouseDown={(e) => {
            e.preventDefault()
            setOpenMenu(openMenu === 'textColor' ? null : 'textColor')
          }}
          className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--color-hover)] disabled:opacity-40"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          <Palette className="h-3.5 w-3.5" />
        </button>
        {openMenu === 'textColor' && (
          <div
            className="animate-pop-in absolute top-full left-0 z-40 mt-1 flex items-center gap-1.5 rounded-xl border p-2"
            style={{
              backgroundColor: 'var(--color-popover)',
              borderColor: 'var(--color-border)',
              boxShadow: 'var(--shadow-popover)',
            }}
          >
            {TEXT_COLORS.map((c) => (
              <button
                key={c.name}
                type="button"
                title={c.name}
                onMouseDown={(e) => {
                  e.preventDefault()
                  if (c.value) {
                    editor.chain().focus().setColor(c.value).run()
                  } else {
                    editor.chain().focus().unsetColor().run()
                  }
                  setOpenMenu(null)
                }}
                className="flex h-5 w-5 items-center justify-center rounded-full border transition-transform hover:scale-110"
                style={{
                  backgroundColor: c.value || 'transparent',
                  borderColor: c.value ? 'transparent' : 'var(--color-border)',
                }}
              >
                {!c.value && (
                  <span className="text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>
                    A
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Highlight Color */}
      <div className="relative">
        <button
          type="button"
          title="Highlight color"
          aria-label="Highlight color"
          disabled={disabled}
          onMouseDown={(e) => {
            e.preventDefault()
            setOpenMenu(openMenu === 'highlight' ? null : 'highlight')
          }}
          className="flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-[var(--color-hover)] disabled:opacity-40"
          style={{
            backgroundColor: editor.isActive('highlight') ? 'var(--color-accent-soft)' : 'transparent',
            color: editor.isActive('highlight') ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
          }}
        >
          <Highlighter className="h-3.5 w-3.5" />
        </button>
        {openMenu === 'highlight' && (
          <div
            className="animate-pop-in absolute top-full left-0 z-40 mt-1 flex items-center gap-1.5 rounded-xl border p-2"
            style={{
              backgroundColor: 'var(--color-popover)',
              borderColor: 'var(--color-border)',
              boxShadow: 'var(--shadow-popover)',
            }}
          >
            {HIGHLIGHT_COLORS.map((c) => (
              <button
                key={c.name}
                type="button"
                title={c.name}
                onMouseDown={(e) => {
                  e.preventDefault()
                  if (c.value) {
                    editor.chain().focus().toggleHighlight({ color: c.value }).run()
                  } else {
                    editor.chain().focus().unsetHighlight().run()
                  }
                  setOpenMenu(null)
                }}
                className="flex h-5 w-5 items-center justify-center rounded-full border transition-transform hover:scale-110"
                style={{
                  backgroundColor: c.value || 'transparent',
                  borderColor: c.value ? 'rgba(0,0,0,0.08)' : 'var(--color-border)',
                }}
              >
                {!c.value && (
                  <span className="text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>
                    ×
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {toolBtn(
        false,
        'Clear formatting',
        () => editor.chain().focus().unsetAllMarks().clearNodes().run(),
        <RemoveFormatting className="h-3.5 w-3.5" />
      )}

      {divider}

      {/* Alignment */}
      {toolBtn(editor.isActive({ textAlign: 'left' }), 'Align left', () => editor.chain().focus().setTextAlign('left').run(), <AlignLeft className="h-3.5 w-3.5" />)}
      {toolBtn(editor.isActive({ textAlign: 'center' }), 'Align center', () => editor.chain().focus().setTextAlign('center').run(), <AlignCenter className="h-3.5 w-3.5" />)}
      {toolBtn(editor.isActive({ textAlign: 'right' }), 'Align right', () => editor.chain().focus().setTextAlign('right').run(), <AlignRight className="h-3.5 w-3.5" />)}

      {divider}

      {/* Lists */}
      {toolBtn(editor.isActive('bulletList'), 'Bullet list', () => editor.chain().focus().toggleBulletList().run(), <List className="h-3.5 w-3.5" />)}
      {toolBtn(editor.isActive('orderedList'), 'Numbered list', () => editor.chain().focus().toggleOrderedList().run(), <ListOrdered className="h-3.5 w-3.5" />)}
      {toolBtn(editor.isActive('taskList'), 'Checklist', () => editor.chain().focus().toggleTaskList().run(), <ListTodo className="h-3.5 w-3.5" />)}

      {divider}

      {/* Blocks & media */}
      {toolBtn(editor.isActive('blockquote'), 'Quote', () => editor.chain().focus().toggleBlockquote().run(), <Quote className="h-3.5 w-3.5" />)}
      {toolBtn(editor.isActive('codeBlock'), 'Code block', () => editor.chain().focus().toggleCodeBlock().run(), <FileCode2 className="h-3.5 w-3.5" />)}
      {toolBtn(false, 'Divider line', () => editor.chain().focus().setHorizontalRule().run(), <Minus className="h-3.5 w-3.5" />)}
      {toolBtn(editor.isActive('link'), 'Insert link', onInsertLink, <Link2 className="h-3.5 w-3.5" />)}
      {toolBtn(false, 'Insert image', onInsertImage, <ImagePlus className="h-3.5 w-3.5" />)}
    </div>
  )
}
