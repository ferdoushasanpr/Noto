import { useEffect } from 'react'
import { useNotoStore } from '../stores/useNotoStore'
import { ACCENT_PRESETS } from '../utils/colors'

const FONT_STACKS = {
  sans: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif',
  serif: 'Georgia, "Iowan Old Style", "Times New Roman", serif',
  mono: 'ui-monospace, SFMono-Regular, "JetBrains Mono", Menlo, Consolas, monospace',
}

export function useTheme() {
  const settings = useNotoStore((s) => s.settings)
  const systemTheme = useNotoStore((s) => s.systemTheme)
  const setSystemTheme = useNotoStore((s) => s.setSystemTheme)

  useEffect(() => {
    if (!window.noto) return
    return window.noto.system.onSystemThemeChanged((resolved) => {
      setSystemTheme(resolved)
    })
  }, [setSystemTheme])

  const resolvedTheme = settings.theme === 'system' ? systemTheme : settings.theme

  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-theme', resolvedTheme)

    const preset = ACCENT_PRESETS[settings.accentColor] ?? ACCENT_PRESETS.yellow
    root.style.setProperty('--color-accent', resolvedTheme === 'dark' ? preset.dark : preset.light)
    root.style.setProperty(
      '--color-accent-soft',
      resolvedTheme === 'dark' ? preset.softDark : preset.softLight
    )
    root.style.setProperty('--color-accent-contrast', preset.contrast)

    root.style.setProperty('--editor-font-family', FONT_STACKS[settings.editorFontFamily])
    root.style.setProperty('--editor-font-size', `${settings.fontSize}px`)
    root.style.setProperty('--editor-line-height', String(settings.editorLineHeight))
  }, [
    resolvedTheme,
    settings.accentColor,
    settings.editorFontFamily,
    settings.fontSize,
    settings.editorLineHeight,
  ])

  return resolvedTheme
}
