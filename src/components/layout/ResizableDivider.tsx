import { useRef } from 'react'

interface ResizableDividerProps {
  onResize: (deltaX: number) => void
  onResizeEnd?: () => void
  ariaLabel: string
}

export function ResizableDivider({
  onResize,
  onResizeEnd,
  ariaLabel,
}: ResizableDividerProps) {
  const lastXRef = useRef<number>(0)

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    lastXRef.current = e.clientX
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'

    const handleMove = (ev: MouseEvent) => {
      const delta = ev.clientX - lastXRef.current
      lastXRef.current = ev.clientX
      if (delta !== 0) onResize(delta)
    }

    const handleUp = () => {
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
      window.removeEventListener('mousemove', handleMove)
      window.removeEventListener('mouseup', handleUp)
      onResizeEnd?.()
    }

    window.addEventListener('mousemove', handleMove)
    window.addEventListener('mouseup', handleUp)
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={ariaLabel}
      onMouseDown={handleMouseDown}
      className="group relative z-20 w-[1px] shrink-0 cursor-col-resize select-none"
      style={{ backgroundColor: 'var(--color-border)' }}
    >
      <div
        className="absolute inset-y-0 -left-[3px] -right-[3px] transition-colors group-hover:bg-[var(--color-accent)] group-hover:opacity-50"
      />
    </div>
  )
}
