import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react'
import { X } from 'lucide-react'
import { useRef, useState } from 'react'

export function ResizableImageView({
  node,
  updateAttributes,
  deleteNode,
  selected,
}: NodeViewProps) {
  const imgRef = useRef<HTMLImageElement>(null)
  const [resizingWidth, setResizingWidth] = useState<number | null>(null)
  const widthAttr = node.attrs.width as number | string | null | undefined

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const startX = e.clientX
    const startWidth = imgRef.current?.getBoundingClientRect().width ?? 320

    const handleMove = (ev: MouseEvent) => {
      const next = Math.max(80, Math.round(startWidth + (ev.clientX - startX)))
      setResizingWidth(next)
    }

    const handleUp = (ev: MouseEvent) => {
      const finalWidth = Math.max(80, Math.round(startWidth + (ev.clientX - startX)))
      setResizingWidth(null)
      updateAttributes({ width: finalWidth })
      window.removeEventListener('mousemove', handleMove)
      window.removeEventListener('mouseup', handleUp)
    }

    window.addEventListener('mousemove', handleMove)
    window.addEventListener('mouseup', handleUp)
  }

  const displayWidth = resizingWidth ?? widthAttr

  return (
    <NodeViewWrapper className={`noto-image-wrapper ${selected ? 'is-selected' : ''}`} as="div">
      <img
        ref={imgRef}
        src={String(node.attrs.src ?? '')}
        alt={String(node.attrs.alt ?? '')}
        title={node.attrs.title ? String(node.attrs.title) : undefined}
        style={displayWidth ? { width: `${displayWidth}px` } : undefined}
        draggable={false}
      />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          deleteNode()
        }}
        title="Remove image"
        aria-label="Remove image"
        className="noto-image-remove-btn"
      >
        <X className="h-3.5 w-3.5" />
      </button>
      <div
        onMouseDown={startResize}
        title="Drag to resize"
        className="noto-image-resize-handle"
      />
    </NodeViewWrapper>
  )
}
