import { marked } from 'marked'
import TurndownService from 'turndown'

export interface TipTapNode {
  type?: string
  text?: string
  attrs?: Record<string, unknown>
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>
  content?: TipTapNode[]
}

export function extractPlainTextFromJson(contentJson: string): string {
  try {
    const doc = JSON.parse(contentJson) as TipTapNode
    const parts: string[] = []

    const walk = (node: TipTapNode, depth = 0): void => {
      if (!node) return
      if (node.type === 'text' && typeof node.text === 'string') {
        parts.push(node.text)
        return
      }
      if (node.type === 'hardBreak') {
        parts.push('\n')
        return
      }
      if (Array.isArray(node.content)) {
        for (const child of node.content) {
          walk(child, depth + 1)
        }
      }
      if (
        node.type === 'paragraph' ||
        node.type === 'heading' ||
        node.type === 'listItem' ||
        node.type === 'taskItem' ||
        node.type === 'blockquote' ||
        node.type === 'codeBlock'
      ) {
        parts.push('\n')
      }
    }

    walk(doc)
    return parts
      .join('')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  } catch {
    return ''
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function renderMarks(text: string, marks?: TipTapNode['marks']): string {
  let out = escapeHtml(text)
  if (!marks || marks.length === 0) return out

  for (const mark of marks) {
    switch (mark.type) {
      case 'bold':
        out = `<strong>${out}</strong>`
        break
      case 'italic':
        out = `<em>${out}</em>`
        break
      case 'underline':
        out = `<u>${out}</u>`
        break
      case 'strike':
        out = `<s>${out}</s>`
        break
      case 'code':
        out = `<code>${out}</code>`
        break
      case 'highlight': {
        const color = typeof mark.attrs?.color === 'string' ? mark.attrs.color : '#FFF3B0'
        out = `<mark style="background-color: ${escapeHtml(color)}">${out}</mark>`
        break
      }
      case 'textStyle': {
        const color = typeof mark.attrs?.color === 'string' ? mark.attrs.color : ''
        if (color) {
          out = `<span style="color: ${escapeHtml(color)}">${out}</span>`
        }
        break
      }
      case 'link': {
        const href = typeof mark.attrs?.href === 'string' ? mark.attrs.href : ''
        if (href) {
          out = `<a href="${escapeHtml(href)}">${out}</a>`
        }
        break
      }
      default:
        break
    }
  }

  return out
}

export function tiptapJsonToHtml(contentJson: string): string {
  try {
    const doc = JSON.parse(contentJson) as TipTapNode
    const render = (node: TipTapNode): string => {
      const children = (node.content ?? []).map(render).join('')
      const align = typeof node.attrs?.textAlign === 'string' ? node.attrs.textAlign : null
      const styleAttr = align && align !== 'left' ? ` style="text-align: ${escapeHtml(align)}"` : ''

      switch (node.type) {
        case 'doc':
          return children
        case 'paragraph':
          return `<p${styleAttr}>${children || '<br>'}</p>`
        case 'heading': {
          const level = Math.min(6, Math.max(1, Number(node.attrs?.level ?? 1)))
          return `<h${level}${styleAttr}>${children}</h${level}>`
        }
        case 'text':
          return renderMarks(node.text ?? '', node.marks)
        case 'bulletList':
          return `<ul>${children}</ul>`
        case 'orderedList':
          return `<ol>${children}</ol>`
        case 'listItem':
          return `<li>${children}</li>`
        case 'taskList':
          return `<ul class="task-list">${children}</ul>`
        case 'taskItem': {
          const checked = Boolean(node.attrs?.checked)
          return `<li class="task-item"><input type="checkbox" ${checked ? 'checked' : ''} disabled /> ${children}</li>`
        }
        case 'blockquote':
          return `<blockquote>${children}</blockquote>`
        case 'codeBlock':
          return `<pre><code>${children}</code></pre>`
        case 'horizontalRule':
          return '<hr />'
        case 'hardBreak':
          return '<br />'
        case 'image': {
          const src = typeof node.attrs?.src === 'string' ? node.attrs.src : ''
          const alt = typeof node.attrs?.alt === 'string' ? node.attrs.alt : ''
          const width = node.attrs?.width ? ` width="${escapeHtml(String(node.attrs.width))}"` : ''
          return src ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"${width} />` : ''
        }
        case 'inlineTag': {
          const label = typeof node.attrs?.label === 'string' ? node.attrs.label : ''
          return `<span class="noto-tag">#${escapeHtml(label)}</span>`
        }
        default:
          return children
      }
    }
    return render(doc)
  } catch {
    return ''
  }
}

export function tiptapJsonToMarkdown(contentJson: string): string {
  const html = tiptapJsonToHtml(contentJson)
  const turndown = new TurndownService({
    headingStyle: 'atx',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
  })

  turndown.addRule('taskItem', {
    filter: (node) =>
      node.nodeName === 'LI' && node.classList.contains('task-item'),
    replacement: (content, node) => {
      const domNode = node as unknown as {
        querySelector?: (selector: string) => { hasAttribute?: (name: string) => boolean } | null
      }
      const checkbox = domNode.querySelector?.('input[type="checkbox"]')
      const checked = checkbox?.hasAttribute?.('checked') ? 'x' : ' '
      const cleaned = content.replace(/^\s*\[[ xX]\]\s*/, '').trim()
      return `- [${checked}] ${cleaned}\n`
    },
  })

  turndown.addRule('strikethrough', {
    filter: ['s', 'del'],
    replacement: (content) => `~~${content}~~`,
  })

  return turndown.turndown(html).trim()
}

export function markdownToTiptapJson(markdown: string): string {
  const html = marked.parse(markdown, { async: false, breaks: true, gfm: true }) as string
  return htmlToTiptapJson(html)
}

export function plainTextToTiptapJson(text: string): string {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const content: TipTapNode[] = lines.map((line) => {
    if (!line) {
      return { type: 'paragraph' }
    }
    return {
      type: 'paragraph',
      content: [{ type: 'text', text: line }],
    }
  })
  return JSON.stringify({
    type: 'doc',
    content: content.length > 0 ? content : [{ type: 'paragraph' }],
  })
}

/**
 * Lightweight, zero-DOM HTML-to-TipTap JSON converter used in the main process
 * when importing Markdown or HTML files. Handles headings, paragraphs, lists,
 * blockquotes, code blocks, hr, bold/italic/underline/strike/code/links.
 */
export function htmlToTiptapJson(rawHtml: string): string {
  // Strip script/style tags completely for safety
  const html = rawHtml
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')

  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)
  const source = bodyMatch ? bodyMatch[1] : html

  const blocks: TipTapNode[] = []
  const decodeEntities = (s: string): string =>
    s
      .replace(/&nbsp;/gi, ' ')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&amp;/gi, '&')

  const parseInline = (fragment: string, activeMarks: NonNullable<TipTapNode['marks']> = []): TipTapNode[] => {
    const nodes: TipTapNode[] = []
    const tokenRegex = /<(\/?)([a-zA-Z0-9]+)(?:\s+([^>]*?))?(\/?)>|([^<]+)/g
    let match: RegExpExecArray | null
    const markStack: Array<{ tag: string; mark: NonNullable<TipTapNode['marks']>[number] }> = []

    const currentMarks = () => [...activeMarks, ...markStack.map((m) => m.mark)]

    while ((match = tokenRegex.exec(fragment)) !== null) {
      const [, isClose, tagRaw, attrsRaw, selfClose, text] = match
      if (text !== undefined) {
        const decoded = decodeEntities(text)
        if (decoded.length > 0) {
          const marks = currentMarks()
          nodes.push(marks.length > 0 ? { type: 'text', text: decoded, marks } : { type: 'text', text: decoded })
        }
        continue
      }

      const tag = tagRaw.toLowerCase()
      if (tag === 'br') {
        nodes.push({ type: 'hardBreak' })
        continue
      }

      if (isClose) {
        const idx = [...markStack].reverse().findIndex((m) => m.tag === tag)
        if (idx !== -1) {
          markStack.splice(markStack.length - 1 - idx, 1)
        }
        continue
      }

      if (selfClose) continue

      if (tag === 'strong' || tag === 'b') {
        markStack.push({ tag, mark: { type: 'bold' } })
      } else if (tag === 'em' || tag === 'i') {
        markStack.push({ tag, mark: { type: 'italic' } })
      } else if (tag === 'u') {
        markStack.push({ tag, mark: { type: 'underline' } })
      } else if (tag === 's' || tag === 'del' || tag === 'strike') {
        markStack.push({ tag, mark: { type: 'strike' } })
      } else if (tag === 'code') {
        markStack.push({ tag, mark: { type: 'code' } })
      } else if (tag === 'mark') {
        markStack.push({ tag, mark: { type: 'highlight', attrs: { color: '#F5CF55' } } })
      } else if (tag === 'a') {
        const hrefMatch = attrsRaw?.match(/href\s*=\s*["']([^"']+)["']/i)
        if (hrefMatch) {
          markStack.push({ tag, mark: { type: 'link', attrs: { href: decodeEntities(hrefMatch[1]) } } })
        }
      }
    }
    return nodes
  }

  const blockRegex =
    /<(h[1-6]|p|pre|blockquote|ul|ol|hr)(?:\s+[^>]*)?>([\s\S]*?)<\/\1>|<hr\s*\/?>/gi
  let match: RegExpExecArray | null
  let consumedAny = false

  while ((match = blockRegex.exec(source)) !== null) {
    consumedAny = true
    const full = match[0]
    if (/^<hr\s*\/?>$/i.test(full)) {
      blocks.push({ type: 'horizontalRule' })
      continue
    }

    const tag = match[1].toLowerCase()
    const inner = match[2] ?? ''

    if (tag.startsWith('h')) {
      const level = Math.min(3, Math.max(1, Number(tag[1])))
      const inline = parseInline(inner.replace(/\n+/g, ' ').trim())
      blocks.push({
        type: 'heading',
        attrs: { level },
        content: inline.length > 0 ? inline : undefined,
      })
    } else if (tag === 'p') {
      const inline = parseInline(inner.trim())
      blocks.push({
        type: 'paragraph',
        content: inline.length > 0 ? inline : undefined,
      })
    } else if (tag === 'pre') {
      const codeInner = inner.replace(/^<code[^>]*>/i, '').replace(/<\/code>$/i, '')
      const text = decodeEntities(codeInner)
      blocks.push({
        type: 'codeBlock',
        content: text ? [{ type: 'text', text }] : undefined,
      })
    } else if (tag === 'blockquote') {
      const clean = inner.replace(/<\/?p[^>]*>/gi, '').trim()
      const inline = parseInline(clean)
      blocks.push({
        type: 'blockquote',
        content: [{ type: 'paragraph', content: inline.length > 0 ? inline : undefined }],
      })
    } else if (tag === 'ul' || tag === 'ol') {
      const liRegex = /<li(?:\s+[^>]*)?>([\s\S]*?)<\/li>/gi
      const items: TipTapNode[] = []
      let liMatch: RegExpExecArray | null
      let isTaskList = false

      while ((liMatch = liRegex.exec(inner)) !== null) {
        const liContentRaw = liMatch[1]
        const checkboxMatch = liContentRaw.match(
          /^\s*<input[^>]*type=["']checkbox["']([^>]*)>\s*([\s\S]*)$/i
        )
        if (checkboxMatch) {
          isTaskList = true
          const checked = /\bchecked\b/i.test(checkboxMatch[1])
          const inline = parseInline(checkboxMatch[2].replace(/<\/?p[^>]*>/gi, '').trim())
          items.push({
            type: 'taskItem',
            attrs: { checked },
            content: [{ type: 'paragraph', content: inline.length > 0 ? inline : undefined }],
          })
        } else {
          const inline = parseInline(liContentRaw.replace(/<\/?p[^>]*>/gi, '').trim())
          items.push({
            type: 'listItem',
            content: [{ type: 'paragraph', content: inline.length > 0 ? inline : undefined }],
          })
        }
      }

      if (items.length > 0) {
        blocks.push({
          type: isTaskList ? 'taskList' : tag === 'ul' ? 'bulletList' : 'orderedList',
          content: items,
        })
      }
    }
  }

  if (!consumedAny) {
    const stripped = decodeEntities(source.replace(/<[^>]+>/g, '')).trim()
    return plainTextToTiptapJson(stripped)
  }

  return JSON.stringify({
    type: 'doc',
    content: blocks.length > 0 ? blocks : [{ type: 'paragraph' }],
  })
}
