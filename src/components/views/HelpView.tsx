import { BookOpen, Database, Keyboard, PanelLeftOpen, ShieldCheck, Sparkles } from 'lucide-react'
import { useNotoStore } from '../../stores/useNotoStore'
import { WindowControls } from '../layout/WindowControls'

export function HelpView() {
  const settings = useNotoStore((s) => s.settings)
  const updateSettings = useNotoStore((s) => s.updateSettings)

  const markdownTips = [
    ['# + space', 'Heading 1'],
    ['## + space', 'Heading 2'],
    ['### + space', 'Heading 3'],
    ['**text**', 'Bold'],
    ['*text*', 'Italic'],
    ['- + space', 'Bullet list'],
    ['1. + space', 'Numbered list'],
    ['[] + space', 'Interactive checklist'],
    ['> + space', 'Blockquote'],
    ['``` + space', 'Code block'],
    ['#tag', 'Suggest & insert inline tag'],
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
            Help &amp; Support
          </h1>
          <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
            Tips, Markdown shortcuts, and privacy details for Noto.
          </p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="mx-auto max-w-2xl space-y-6 pb-12">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              {
                icon: Sparkles,
                title: 'Fast Capture',
                desc: 'Press Ctrl+N anywhere to create a note, or Ctrl+F to search titles, content, tags, and notebooks instantaneously.',
              },
              {
                icon: BookOpen,
                title: 'Notebooks & Tags',
                desc: 'Group notes into color-coded notebooks and cross-link topics with tags. Deleting a notebook never deletes its notes.',
              },
              {
                icon: Database,
                title: 'Local SQLite Storage',
                desc: 'Your notes and images are saved offline in your OS user-data directory. Export individual notes anytime to MD, PDF, HTML, or TXT.',
              },
              {
                icon: ShieldCheck,
                title: 'Secure by Design',
                desc: 'Noto runs with strict process isolation, validated IPC channels, and safe external link handling—no telemetry or tracking.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border p-4"
                style={{
                  backgroundColor: 'var(--color-notes-panel)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <Icon className="mb-2 h-4 w-4" style={{ color: 'var(--color-accent)' }} />
                <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                  {title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
                  {desc}
                </p>
              </div>
            ))}
          </div>

          <section
            className="rounded-2xl border p-5"
            style={{
              backgroundColor: 'var(--color-notes-panel)',
              borderColor: 'var(--color-border)',
            }}
          >
            <div className="mb-3 flex items-center gap-2">
              <Keyboard className="h-4 w-4" style={{ color: 'var(--color-accent)' }} />
              <h2 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                Markdown Shortcuts
              </h2>
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--color-border-subtle)' }}>
              {markdownTips.map(([syntax, result]) => (
                <div
                  key={syntax}
                  className="flex items-center justify-between py-2 text-[13px]"
                  style={{ borderColor: 'var(--color-border-subtle)' }}
                >
                  <code
                    className="rounded px-2 py-0.5 font-mono text-xs"
                    style={{
                      backgroundColor: 'var(--color-card-bg)',
                      color: 'var(--color-text-primary)',
                    }}
                  >
                    {syntax}
                  </code>
                  <span style={{ color: 'var(--color-text-secondary)' }}>{result}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
