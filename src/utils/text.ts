import type { ReactNode } from 'react'
import { createElement, Fragment } from 'react'

export function getPreviewSnippet(contentText: string, maxLength = 110): string {
  const singleLine = contentText.replace(/\s+/g, ' ').trim()
  if (!singleLine) return 'No additional text'
  if (singleLine.length <= maxLength) return singleLine
  return singleLine.slice(0, maxLength).trimEnd() + '…'
}

export function countWords(text: string): number {
  const cleaned = text.trim()
  if (!cleaned) return 0
  return cleaned.split(/\s+/).length
}

export function countCharacters(text: string): number {
  return text.length
}

export function estimateReadingTimeMinutes(text: string): number {
  const words = countWords(text)
  if (words === 0) return 0
  return Math.max(1, Math.ceil(words / 200))
}

export function highlightMatches(text: string, query: string): ReactNode {
  const q = query.trim()
  if (!q) return text
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const regex = new RegExp(`(${escaped})`, 'gi')
  const parts = text.split(regex)
  if (parts.length <= 1) return text

  return parts.map((part, idx) =>
    part.toLowerCase() === q.toLowerCase()
      ? createElement(
          'mark',
          {
            key: idx,
            className: 'noto-search-highlight',
          },
          part
        )
      : createElement(Fragment, { key: idx }, part)
  )
}
