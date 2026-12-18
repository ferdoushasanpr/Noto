import { Check } from 'lucide-react'

interface ColorPickerProps {
  colors: ReadonlyArray<{ name: string; value: string | null }>
  selected: string | null
  onChange: (color: string | null) => void
}

export function ColorPicker({ colors, selected, onChange }: ColorPickerProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {colors.map((c) => {
        const isActive = (c.value ?? null) === (selected ?? null)
        return (
          <button
            key={c.name}
            type="button"
            title={c.name}
            aria-label={c.name}
            onClick={() => onChange(c.value)}
            className="flex h-6 w-6 items-center justify-center rounded-full border transition-transform hover:scale-110"
            style={{
              backgroundColor: c.value ?? 'transparent',
              borderColor: isActive
                ? 'var(--color-text-primary)'
                : c.value
                  ? 'transparent'
                  : 'var(--color-border)',
            }}
          >
            {isActive && (
              <Check
                className="h-3.5 w-3.5"
                style={{
                  color: c.value ? '#FFFFFF' : 'var(--color-text-primary)',
                  filter: c.value ? 'drop-shadow(0 1px 1px rgba(0,0,0,0.45))' : undefined,
                }}
              />
            )}
          </button>
        )
      })}
    </div>
  )
}
