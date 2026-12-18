import path from 'node:path'

const ALLOWED_EXTERNAL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:'])

export function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    return ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol)
  } catch {
    return false
  }
}

export function sanitizeFileName(name: string): string {
  const base = path.basename(name)
  const forbidden = new Set(['<', '>', ':', '"', '/', '\\', '|', '?', '*'])
  let cleaned = ''
  for (const ch of base) {
    const code = ch.charCodeAt(0)
    if (code < 0x20 || code === 0x7f || forbidden.has(ch)) {
      cleaned += '_'
    } else {
      cleaned += ch
    }
  }
  cleaned = cleaned.replace(/\s+/g, ' ').trim()
  return cleaned.length > 0 ? cleaned.slice(0, 120) : 'untitled'
}

export function resolveSafeAttachmentPath(attachmentsDir: string, relativeOrName: string): string | null {
  const baseDir = path.resolve(attachmentsDir)
  const safeName = path.basename(relativeOrName)
  if (!safeName || safeName === '.' || safeName === '..') {
    return null
  }
  const target = path.resolve(baseDir, safeName)
  if (!target.startsWith(baseDir + path.sep)) {
    return null
  }
  return target
}

export function buildContentSecurityPolicy(isDev: boolean): string {
  const scriptSrc = isDev ? "'self' 'unsafe-inline' 'unsafe-eval'" : "'self'"
  const connectSrc = isDev ? "'self' ws: http://localhost:*" : "'self'"
  return [
    `default-src 'self'`,
    `script-src ${scriptSrc}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' noto-asset: data: blob:`,
    `font-src 'self' data:`,
    `connect-src ${connectSrc}`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `frame-ancestors 'none'`,
  ].join('; ')
}
