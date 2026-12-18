import Image from '@tiptap/extension-image'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { ResizableImageView } from './ResizableImageView'

export const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element) => {
          const w = element.getAttribute('width') || element.style.width
          if (!w) return null
          const parsed = parseInt(w, 10)
          return Number.isNaN(parsed) ? null : parsed
        },
        renderHTML: (attributes) => {
          if (!attributes.width) return {}
          return {
            width: String(attributes.width),
            style: `width: ${attributes.width}px;`,
          }
        },
      },
    }
  },
  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageView)
  },
})
