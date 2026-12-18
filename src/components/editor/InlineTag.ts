import { mergeAttributes, Node } from '@tiptap/core'

export interface InlineTagAttrs {
  id: string
  label: string
  color?: string
}

export const InlineTag = Node.create({
  name: 'inlineTag',
  group: 'inline',
  inline: true,
  selectable: true,
  atom: true,

  addAttributes() {
    return {
      id: {
        default: '',
      },
      label: {
        default: '',
      },
      color: {
        default: '#888780',
      },
    }
  },

  parseHTML() {
    return [{ tag: 'span[data-inline-tag]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-inline-tag': HTMLAttributes.id || '',
        class: 'noto-inline-tag',
        style: HTMLAttributes.color ? `border-color: ${HTMLAttributes.color}66;` : undefined,
      }),
      `#${HTMLAttributes.label || ''}`,
    ]
  },
})
