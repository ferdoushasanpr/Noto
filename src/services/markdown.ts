import { marked } from 'marked'

const MARKDOWN_PATTERNS = [
  /^#{1,6}\s+\S/m,
  /^\s*[-*+]\s+\S/m,
  /^\s*\d+\.\s+\S/m,
  /^\s*-\s+\[[ xX]\]\s+/m,
  /\*\*[^*]+\*\*/,
  /`[^`]+`/,
  /^```/m,
  /^>\s+\S/m,
  /\[[^\]]+\]\([^)]+\)/,
]

export function looksLikeMarkdown(text: string): boolean {
  const trimmed = text.trim()
  if (trimmed.length < 3) return false
  let hits = 0
  for (const pattern of MARKDOWN_PATTERNS) {
    if (pattern.test(trimmed)) {
      hits += 1
      if (hits >= 1) return true
    }
  }
  return false
}

export function convertMarkdownToHtml(markdown: string): string {
  const raw = marked.parse(markdown, { async: false, breaks: true, gfm: true }) as string
  // Transform GFM checkboxes into TipTap taskList markup
  return raw
    .replace(
      /<ul>\s*((?:<li>\s*<input[^>]*type="checkbox"[^>]*>[\s\S]*?<\/li>\s*)+)<\/ul>/gi,
      (_, inner: string) => {
        const items = inner.replace(
          /<li>\s*<input([^>]*)type="checkbox"([^>]*)>\s*([\s\S]*?)<\/li>/gi,
          (_m, before: string, after: string, content: string) => {
            const checked = /\bchecked\b/i.test(before + after)
            return `<li data-type="taskItem" data-checked="${checked}"><label><input type="checkbox"${checked ? ' checked="checked"' : ''}><span></span></label><div><p>${content.trim()}</p></div></li>`
          }
        )
        return `<ul data-type="taskList">${items}</ul>`
      }
    )
}
