import { createElement, type CSSProperties } from 'react'
import { getNotebookIcon } from '../../utils/icons'

export function NotebookIconGlyph({
  iconId,
  className,
  style,
}: {
  iconId?: string
  className?: string
  style?: CSSProperties
}) {
  return createElement(getNotebookIcon(iconId), { className, style })
}
