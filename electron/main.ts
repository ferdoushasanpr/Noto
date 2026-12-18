import { app, BrowserWindow, ipcMain, nativeTheme, net, protocol, session } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { IPC } from '../shared/channels'
import type { ResolvedTheme } from '../shared/types'
import { closeDatabase, initDatabase } from './database/connection'
import { runMigrations } from './database/migrations'
import { getAllSettings } from './database/repositories/settingsRepo'
import { seedIfEmpty } from './database/seed'
import { registerIpcHandlers } from './ipc/handlers'
import {
  buildContentSecurityPolicy,
  isSafeExternalUrl,
  resolveSafeAttachmentPath,
} from './security'
import { getMimeTypeForFile, initAttachmentsDir } from './services/attachmentService'

// Must be called before app.whenReady()
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'noto-asset',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
])

const isDev = Boolean(process.env.VITE_DEV_SERVER_URL)
let mainWindow: BrowserWindow | null = null
let isQuittingAfterFlush = false
let flushTimeout: ReturnType<typeof setTimeout> | null = null

function resolveTheme(mode: 'light' | 'dark' | 'system'): ResolvedTheme {
  if (mode === 'system') {
    return nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
  }
  return mode
}

function registerAssetProtocol(attachmentsDir: string): void {
  protocol.handle('noto-asset', (request) => {
    try {
      const parsed = new URL(request.url)
      if (parsed.hostname !== 'media') {
        return new Response('Not found', { status: 404 })
      }
      const requestedName = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''))
      const safePath = resolveSafeAttachmentPath(attachmentsDir, requestedName)
      if (!safePath || !fs.existsSync(safePath)) {
        return new Response('Not found', { status: 404 })
      }
      const mimeType = getMimeTypeForFile(safePath)
      const fileUrl = pathToFileURL(safePath).toString()
      return net.fetch(fileUrl, {
        headers: { 'Content-Type': mimeType },
      })
    } catch {
      return new Response('Invalid asset request', { status: 400 })
    }
  })
}

function createWindow(): BrowserWindow {
  const settings = getAllSettings()
  nativeTheme.themeSource = settings.theme
  const resolvedTheme = resolveTheme(settings.theme)

  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 880,
    minHeight: 560,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: resolvedTheme === 'dark' ? '#171B1D' : '#E8E7E3',
    show: false,
    title: 'Noto',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: settings.spellcheck,
      additionalArguments: [`--noto-theme=${resolvedTheme}`],
    },
  })

  if (settings.startMaximized) {
    win.maximize()
  }

  win.once('ready-to-show', () => {
    win.show()
  })

  // Prevent arbitrary navigation / popups inside the app shell
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isSafeExternalUrl(url)) {
      void import('electron').then(({ shell }) => shell.openExternal(url))
    }
    return { action: 'deny' }
  })

  win.webContents.on('will-navigate', (event, url) => {
    const devUrl = process.env.VITE_DEV_SERVER_URL
    if (devUrl && url.startsWith(devUrl)) return
    if (url.startsWith('file://')) return
    event.preventDefault()
  })

  // Notify renderer of maximize state changes
  win.on('maximize', () => {
    win.webContents.send(IPC.WINDOW_MAXIMIZED_CHANGED, true)
  })
  win.on('unmaximize', () => {
    win.webContents.send(IPC.WINDOW_MAXIMIZED_CHANGED, false)
  })

  // Graceful flush before closing so pending auto-saves are committed
  win.on('close', (event) => {
    if (isQuittingAfterFlush) {
      return
    }
    event.preventDefault()
    win.webContents.send(IPC.SYSTEM_FLUSH_BEFORE_CLOSE)
    flushTimeout = setTimeout(() => {
      isQuittingAfterFlush = true
      if (!win.isDestroyed()) {
        win.close()
      }
    }, 1200)
  })

  win.on('closed', () => {
    if (flushTimeout) {
      clearTimeout(flushTimeout)
      flushTimeout = null
    }
    mainWindow = null
  })

  const devServerUrl = process.env.VITE_DEV_SERVER_URL
  if (devServerUrl) {
    void win.loadURL(devServerUrl)
  } else {
    void win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }

  return win
}

// Single-instance lock
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
    }
  })

  ipcMain.on(IPC.SYSTEM_FLUSH_ACK, () => {
    if (flushTimeout) {
      clearTimeout(flushTimeout)
      flushTimeout = null
    }
    isQuittingAfterFlush = true
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.close()
    }
  })

  app.whenReady().then(() => {
    app.setName('Noto')

    // Apply Content Security Policy
    const csp = buildContentSecurityPolicy(isDev)
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [csp],
        },
      })
    })

    // Initialize local storage in Electron userData directory
    const userDataDir = app.getPath('userData')
    const db = initDatabase(userDataDir)
    runMigrations(db)
    seedIfEmpty(db)

    const attachmentsDir = initAttachmentsDir(userDataDir)
    registerAssetProtocol(attachmentsDir)

    registerIpcHandlers(() => mainWindow)

    nativeTheme.on('updated', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        const theme: ResolvedTheme = nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
        mainWindow.webContents.send(IPC.SYSTEM_THEME_CHANGED, theme)
      }
    })

    mainWindow = createWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        isQuittingAfterFlush = false
        mainWindow = createWindow()
      }
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit()
    }
  })

  app.on('will-quit', () => {
    closeDatabase()
  })
}
