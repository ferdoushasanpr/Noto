import { Check } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNotoStore } from '../../stores/useNotoStore'

export function ContextMenu() {
  const menu = useNotoStore((s) => s.contextMenu)
  const close = useNotoStore((s) => s.closeContextMenu)
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 })

  useLayoutEffect(() => {
    if (!menu || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const margin = 8
    const maxX = window.innerWidth - rect.width - margin
    const maxY = window.innerHeight - rect.height - margin
    setPos({
      left: Math.max(margin, Math.min(menu.x, maxX)),
      top: Math.max(margin, Math.min(menu.y, maxY)),
    })
  }, [menu])

  useEffect(() => {
    if (!menu) return
    const handlePointerDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        close()
      }
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    const handleScroll = () => close()
    window.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKey)
    window.addEventListener('scroll', handleScroll, true)
    return () => {
      window.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKey)
      window.removeEventListener('scroll', handleScroll, true)
    }
  }, [menu, close])

  if (!menu) return null

  return (
    <div
      ref={ref}
      role="menu"
      className="animate-pop-in fixed z-[60] min-w-[196px] rounded-xl border p-1.5"
      style={{
        left: pos.left,
        top: pos.top,
        backgroundColor: 'var(--color-popover)',
        borderColor: 'var(--color-border)',
        boxShadow: 'var(--shadow-popover)',
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {menu.items.map((item) => (
        <div key={item.id}>
          {item.dividerBefore && (
            <div
              className="my-1 h-px"
              style={{ backgroundColor: 'var(--color-border)' }}
            />
          )}
          <button
            type="button"
            role="menuitem"
            disabled={item.disabled}
            onClick={() => {
              close()
              item.onClick?.()
            }}
            className="flex w-full items-center justify-between gap-4 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors disabled:opacity-45"
            style={{
              color: item.danger ? 'var(--color-danger)' : 'var(--color-text-primary)',
            }}
            onMouseEnter={(e) => {
              if (!item.disabled) {
                e.currentTarget.style.backgroundColor = item.danger
                  ? 'var(--color-danger-soft)'
                  : 'var(--color-hover)'
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent'
            }}
          >
            <span className="flex items-center gap-2 truncate">
              {item.checked !== undefined && (
                <Check
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ opacity: item.checked ? 1 : 0 }}
                />
              )}
              <span className="truncate">{item.label}</span>
            </span>
            {item.shortcut && (
              <span
                className="shrink-0 text-[11px]"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {item.shortcut}
              </span>
            )}
          </button>
        </div>
      ))}
    </div>
  )
}
