import { Monitor, Moon, PanelLeftOpen, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import type {
  AccentColor,
  AppInfo,
  EditorFontFamily,
  SortField,
  ThemeMode,
} from '../../../shared/types'
import { getApi, unwrap } from '../../services/api'
import { useNotoStore } from '../../stores/useNotoStore'
import { ACCENT_PRESETS, NOTE_COLORS } from '../../utils/colors'
import { ColorPicker } from '../common/ColorPicker'
import { NotoLogo } from '../common/NotoLogo'
import { WindowControls } from '../layout/WindowControls'

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="relative h-6 w-10 shrink-0 rounded-full transition-colors"
      style={{
        backgroundColor: checked ? 'var(--color-accent)' : 'var(--color-border)',
      }}
    >
      <span
        className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform"
        style={{
          transform: checked ? 'translateX(16px)' : 'translateX(0)',
        }}
      />
    </button>
  )
}

function SettingRow({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-4 py-3.5"
      style={{ borderColor: 'var(--color-border-subtle)' }}
    >
      <div className="min-w-0 flex-1">
        <div className="text-[13.5px] font-medium" style={{ color: 'var(--color-text-primary)' }}>
          {title}
        </div>
        {description && (
          <div className="mt-0.5 text-xs" style={{ color: 'var(--color-text-secondary)' }}>
            {description}
          </div>
        )}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

export function SettingsView() {
  const settings = useNotoStore((s) => s.settings)
  const notebooks = useNotoStore((s) => s.notebooks)
  const updateSettings = useNotoStore((s) => s.updateSettings)
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null)

  useEffect(() => {
    void getApi()
      .system.getAppInfo()
      .then((res) => setAppInfo(unwrap(res)))
      .catch(() => {})
  }, [])

  const themeOptions: Array<{ value: ThemeMode; label: string; icon: typeof Sun }> = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ]

  const shortcuts = [
    ['Ctrl + N', 'New note'],
    ['Ctrl + F', 'Focus search'],
    ['Ctrl + S', 'Save note immediately'],
    ['Ctrl + B / I / U', 'Bold / Italic / Underline'],
    ['Ctrl + Z / Shift + Z', 'Undo / Redo'],
    ['Ctrl + Shift + N', 'New notebook'],
    ['Ctrl + ,', 'Open Settings'],
    ['Delete', 'Move selected note to Trash'],
    ['Escape', 'Close menu/dialog or clear selection'],
  ]

  return (
    <main
      className="flex h-full flex-1 flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--color-editor)' }}
    >
      {settings.sidebarCollapsed && (
        <div className="app-drag flex h-10 shrink-0 items-center px-4">
          <WindowControls />
        </div>
      )}

      <header
        className="app-drag flex shrink-0 items-center gap-3 border-b px-8 py-5"
        style={{ borderColor: 'var(--color-border-subtle)' }}
      >
        {settings.sidebarCollapsed && (
          <button
            type="button"
            onClick={() => void updateSettings({ sidebarCollapsed: false })}
            className="app-no-drag rounded-lg p-1.5 hover:bg-[var(--color-hover)]"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}
        <div>
          <h1 className="text-xl font-bold tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
            Settings
          </h1>
          <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
            All preferences are saved locally to your SQLite database.
          </p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-2xl space-y-8 pb-12">
          {/* Appearance */}
          <section>
            <h2 className="mb-2 text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--color-text-muted)' }}>
              Appearance
            </h2>
            <div
              className="divide-y rounded-2xl border px-5"
              style={{
                backgroundColor: 'var(--color-notes-panel)',
                borderColor: 'var(--color-border)',
              }}
            >
              <SettingRow title="Theme" description="Switch between Light, Dark, or follow your OS theme.">
                <div
                  className="flex gap-1 rounded-xl p-1"
                  style={{ backgroundColor: 'var(--color-card-bg)' }}
                >
                  {themeOptions.map(({ value, label, icon: Icon }) => {
                    const active = settings.theme === value
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => void updateSettings({ theme: value })}
                        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--color-popover)' : 'transparent',
                          color: active ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
                        }}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </button>
                    )
                  })}
                </div>
              </SettingRow>

              <SettingRow title="Accent color" description="Highlight important actions and active states.">
                <div className="flex items-center gap-2">
                  {(Object.keys(ACCENT_PRESETS) as AccentColor[]).map((key) => {
                    const preset = ACCENT_PRESETS[key]
                    const active = settings.accentColor === key
                    return (
                      <button
                        key={key}
                        type="button"
                        title={preset.label}
                        aria-label={preset.label}
                        onClick={() => void updateSettings({ accentColor: key })}
                        className="h-6 w-6 rounded-full border-2 transition-transform hover:scale-110"
                        style={{
                          backgroundColor: preset.light,
                          borderColor: active ? 'var(--color-text-primary)' : 'transparent',
                        }}
                      />
                    )
                  })}
                </div>
              </SettingRow>

              <SettingRow title="Interface density" description="Adjust spacing in the sidebar navigation.">
                <select
                  value={settings.interfaceDensity}
                  onChange={(e) =>
                    void updateSettings({
                      interfaceDensity: e.target.value as 'comfortable' | 'compact',
                    })
                  }
                  className="rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--color-input-bg)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text-primary)',
                  }}
                >
                  <option value="comfortable">Comfortable</option>
                  <option value="compact">Compact</option>
                </select>
              </SettingRow>
            </div>
          </section>

          {/* Editor */}
          <section>
            <h2 className="mb-2 text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--color-text-muted)' }}>
              Editor
            </h2>
            <div
              className="divide-y rounded-2xl border px-5"
              style={{
                backgroundColor: 'var(--color-notes-panel)',
                borderColor: 'var(--color-border)',
              }}
            >
              <SettingRow title="Font family" description="Choose the writing typeface for note bodies.">
                <select
                  value={settings.editorFontFamily}
                  onChange={(e) =>
                    void updateSettings({
                      editorFontFamily: e.target.value as EditorFontFamily,
                    })
                  }
                  className="rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--color-input-bg)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text-primary)',
                  }}
                >
                  <option value="sans">Sans Serif</option>
                  <option value="serif">Serif</option>
                  <option value="mono">Monospace</option>
                </select>
              </SettingRow>

              <SettingRow title={`Font size (${settings.fontSize}px)`}>
                <input
                  type="range"
                  min={12}
                  max={22}
                  step={1}
                  value={settings.fontSize}
                  onChange={(e) => void updateSettings({ fontSize: Number(e.target.value) })}
                  className="w-32 accent-[var(--color-accent)]"
                />
              </SettingRow>

              <SettingRow title={`Line spacing (${settings.editorLineHeight.toFixed(1)})`}>
                <input
                  type="range"
                  min={1.3}
                  max={2.2}
                  step={0.1}
                  value={settings.editorLineHeight}
                  onChange={(e) =>
                    void updateSettings({ editorLineHeight: Number(e.target.value) })
                  }
                  className="w-32 accent-[var(--color-accent)]"
                />
              </SettingRow>

              <SettingRow title="Spellcheck" description="Underline misspelled words while writing.">
                <Toggle
                  checked={settings.spellcheck}
                  onChange={(v) => void updateSettings({ spellcheck: v })}
                />
              </SettingRow>

              <SettingRow
                title="Markdown shortcuts"
                description="Auto-format Markdown syntax while typing or pasting."
              >
                <Toggle
                  checked={settings.markdownShortcuts}
                  onChange={(v) => void updateSettings({ markdownShortcuts: v })}
                />
              </SettingRow>

              <SettingRow title="Auto-save" description="Automatically persist edits after a short pause.">
                <Toggle
                  checked={settings.autoSave}
                  onChange={(v) => void updateSettings({ autoSave: v })}
                />
              </SettingRow>
            </div>
          </section>

          {/* Notes */}
          <section>
            <h2 className="mb-2 text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--color-text-muted)' }}>
              Notes
            </h2>
            <div
              className="divide-y rounded-2xl border px-5"
              style={{
                backgroundColor: 'var(--color-notes-panel)',
                borderColor: 'var(--color-border)',
              }}
            >
              <SettingRow title="Default notebook" description="Used when creating a note from All Notes.">
                <select
                  value={settings.defaultNotebookId ?? ''}
                  onChange={(e) =>
                    void updateSettings({ defaultNotebookId: e.target.value || null })
                  }
                  className="rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--color-input-bg)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text-primary)',
                  }}
                >
                  <option value="">No Notebook</option>
                  {notebooks.map((nb) => (
                    <option key={nb.id} value={nb.id}>
                      {nb.name}
                    </option>
                  ))}
                </select>
              </SettingRow>

              <SettingRow title="Default note color">
                <ColorPicker
                  colors={NOTE_COLORS}
                  selected={settings.defaultNoteColor}
                  onChange={(color) => void updateSettings({ defaultNoteColor: color })}
                />
              </SettingRow>

              <SettingRow title="Default sorting">
                <select
                  value={settings.sortField}
                  onChange={(e) =>
                    void updateSettings({ sortField: e.target.value as SortField })
                  }
                  className="rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--color-input-bg)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text-primary)',
                  }}
                >
                  <option value="updated_at">Last modified</option>
                  <option value="created_at">Date created</option>
                  <option value="title">Alphabetical (title)</option>
                </select>
              </SettingRow>

              <SettingRow title="Default notes layout">
                <select
                  value={settings.notesLayout}
                  onChange={(e) =>
                    void updateSettings({ notesLayout: e.target.value as 'card' | 'compact' })
                  }
                  className="rounded-lg border px-2.5 py-1.5 text-xs outline-none"
                  style={{
                    backgroundColor: 'var(--color-input-bg)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text-primary)',
                  }}
                >
                  <option value="card">Cards</option>
                  <option value="compact">Compact list</option>
                </select>
              </SettingRow>
            </div>
          </section>

          {/* Application */}
          <section>
            <h2 className="mb-2 text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--color-text-muted)' }}>
              Application
            </h2>
            <div
              className="divide-y rounded-2xl border px-5"
              style={{
                backgroundColor: 'var(--color-notes-panel)',
                borderColor: 'var(--color-border)',
              }}
            >
              <SettingRow title="Start maximized" description="Launch Noto filling your screen.">
                <Toggle
                  checked={settings.startMaximized}
                  onChange={(v) => void updateSettings({ startMaximized: v })}
                />
              </SettingRow>
              <SettingRow
                title="Confirm before deleting notes"
                description="Show a prompt before moving notes to Trash."
              >
                <Toggle
                  checked={settings.confirmBeforeDelete}
                  onChange={(v) => void updateSettings({ confirmBeforeDelete: v })}
                />
              </SettingRow>
              <SettingRow
                title="Restore last opened note"
                description="Reopen your previous note automatically on startup."
              >
                <Toggle
                  checked={settings.restoreLastOpenedNote}
                  onChange={(v) => void updateSettings({ restoreLastOpenedNote: v })}
                />
              </SettingRow>
            </div>
          </section>

          {/* Keyboard Shortcuts */}
          <section>
            <h2 className="mb-2 text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--color-text-muted)' }}>
              Keyboard Shortcuts
            </h2>
            <div
              className="divide-y rounded-2xl border px-5"
              style={{
                backgroundColor: 'var(--color-notes-panel)',
                borderColor: 'var(--color-border)',
              }}
            >
              {shortcuts.map(([keys, desc]) => (
                <div
                  key={keys}
                  className="flex items-center justify-between py-2.5 text-[13px]"
                  style={{ borderColor: 'var(--color-border-subtle)' }}
                >
                  <span style={{ color: 'var(--color-text-primary)' }}>{desc}</span>
                  <kbd
                    className="rounded-md border px-2 py-0.5 font-mono text-[11px]"
                    style={{
                      backgroundColor: 'var(--color-card-bg)',
                      borderColor: 'var(--color-border)',
                      color: 'var(--color-text-secondary)',
                    }}
                  >
                    {keys}
                  </kbd>
                </div>
              ))}
            </div>
          </section>

          {/* About Noto */}
          <section>
            <h2 className="mb-2 text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--color-text-muted)' }}>
              About Noto
            </h2>
            <div
              className="rounded-2xl border p-5"
              style={{
                backgroundColor: 'var(--color-notes-panel)',
                borderColor: 'var(--color-border)',
              }}
            >
              <div className="flex items-center gap-3">
                <NotoLogo size={36} />
                <div>
                  <div className="text-base font-bold" style={{ color: 'var(--color-text-primary)' }}>
                    Noto {appInfo ? `v${appInfo.version}` : ''}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    Offline-first desktop note-taking crafted with Electron, React, TipTap &amp; SQLite.
                  </div>
                </div>
              </div>
              {appInfo && (
                <div
                  className="mt-4 space-y-1 rounded-xl border p-3 font-mono text-[11px]"
                  style={{
                    backgroundColor: 'var(--color-card-bg)',
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text-secondary)',
                  }}
                >
                  <div className="truncate">Database: {appInfo.databasePath}</div>
                  <div>
                    Electron {appInfo.electronVersion} · Chrome {appInfo.chromeVersion} · Node{' '}
                    {appInfo.nodeVersion}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
