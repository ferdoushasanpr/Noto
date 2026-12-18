# Noto — Desktop Note-Taking Application

Noto is a minimalist, offline-first desktop note-taking application built with **Electron**, **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **TipTap (ProseMirror)**, and **SQLite (`better-sqlite3`)**.

All notes, notebooks, tags, settings, and image attachments are stored locally on your machine with strict Electron security best practices.

---

## Features

- **Three-Panel Resizable Workspace** — Collapsible left sidebar, notes list panel, and distraction-free editor with draggable separators persisted across sessions.
- **Custom Light & Dark Themes** — Warm minimalist Light palette, crisp Dark palette, System Default syncing, and zero-flash launch theming.
- **Rich-Text Editor (TipTap)** — Headings (H1–H3), bold/italic/underline/strikethrough/code, text & highlight colors, alignment, nested bullet/numbered lists, interactive checklists, blockquotes, code blocks, horizontal rules, internal & external links, Markdown shortcuts & paste conversion, and inline `#tag` suggestions.
- **Local Image Attachments** — Insert local images, paste from clipboard, or drag-and-drop into notes with live drag-to-resize and removal. Images are stored in Electron's `userData/attachments/` directory and served securely via the custom `noto-asset://` protocol.
- **Auto-Save & Recovery** — Debounced automatic saves with explicit `Saving...`, `Saved`, and `Unable to save` indicators, manual `Ctrl+S` flush, and graceful flush-on-close.
- **Organization** — Color-coded tags (rename, delete safely without losing notes), customizable notebooks with Lucide icons (safe deletion moves notes to *No Notebook*), pin/unpin notes, note color indicators, multi-select bulk actions, and Trash with restore & permanent delete.
- **Fast Search** — SQLite FTS5 + substring matching across titles, content, tags, and notebook names with result highlighting.
- **Import & Export** — Export notes to **Markdown (`.md`)**, **Plain Text (`.txt`)**, **HTML (`.html`)**, and **PDF (`.pdf`)**; import `.md`, `.txt`, and `.html` files into notebooks.
- **Security** — `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, validated IPC channels with Zod, CSP headers, safe external URL protocol checks, and path-traversal guards on attachment access.

---

## Prerequisites

- **Node.js** 22+ (tested on Node 24)
- **npm** 10+
- On Linux: build tools (`build-essential`, `python3`) for compiling `better-sqlite3` if no prebuilt binary is available.

---

## Installation

```bash
git clone <repository-url>
cd noto
npm install
npm run rebuild
```

> `npm run rebuild` recompiles `better-sqlite3` against the bundled Electron runtime ABI.

---

## Development

```bash
npm run dev
```

This runs three processes concurrently:
1. Vite dev server (`http://localhost:5173`)
2. `esbuild` watch bundler for `electron/main.ts` and `electron/preload.ts`
3. Electron launching the app with hot reload

---

## Production Build

```bash
npm run typecheck   # Type-check renderer, Electron main/preload, and config
npm run lint        # Run ESLint across the codebase
npm run build       # Type-check + build Vite bundle + bundle Electron scripts
npm start           # Build and launch the packaged production app locally
```

---

## Packaging

Packaging is configured via [`electron-builder.yml`](./electron-builder.yml). Output artifacts are written to `release/`.

### Linux (`.AppImage` and `.deb`)

```bash
npm run dist:linux
```

Produces:
- `release/Noto-<version>.AppImage`
- `release/noto_<version>_amd64.deb`

### Windows (`.exe` NSIS installer)

```bash
npm run dist:win
```

Produces:
- `release/Noto-Setup-<version>.exe`

> Cross-compiling Windows installers from Linux may require Wine. For the most reliable Windows builds, run `npm run dist:win` on Windows or in a Windows CI runner.

### Unpacked directory build (for local inspection)

```bash
npm run pack
```

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + N` | New note |
| `Ctrl + Shift + N` | New notebook |
| `Ctrl + F` | Focus search |
| `Ctrl + S` | Save note immediately |
| `Ctrl + B` | Bold |
| `Ctrl + I` | Italic |
| `Ctrl + U` | Underline |
| `Ctrl + Z` | Undo |
| `Ctrl + Shift + Z` | Redo |
| `Ctrl + ,` | Open Settings |
| `Delete` | Move selected note to Trash |
| `Escape` | Close menu/dialog or clear selection |

---

## Data Storage & Backup

Noto stores all user data inside Electron's platform-specific `userData` directory (never inside the app install directory):

- **Linux:** `~/.config/Noto/`
- **Windows:** `%APPDATA%\Noto\`
- **macOS:** `~/Library/Application Support/Noto/`

Inside that directory:
- `data/noto.sqlite` — SQLite database (WAL mode, foreign keys enabled, versioned migrations)
- `attachments/` — Saved image attachments referenced by `noto-asset://`

---

## Troubleshooting

- **`NODE_MODULE_VERSION` mismatch error for `better-sqlite3`:**
  Run `npm run rebuild` to rebuild native modules for your installed Electron version.
- **Linux sandbox error on restricted systems:**
  Try launching with `--no-sandbox` only when testing in restricted container environments.
- **Clean reset during development:**
  Quit Noto and delete the `data/noto.sqlite` file from your `userData` directory; Noto will recreate the schema and seed the welcome note on next launch.
- **PDF export appears blank:**
  Confirm your system has standard fonts installed and verify no external images are blocked by offline mode.
