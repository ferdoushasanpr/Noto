import { format, isToday, isYesterday } from 'date-fns'

export function formatNoteMetadataDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return format(date, 'EEEE, dd/MM HH:mm')
}

export function formatNoteListTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  if (isToday(date)) {
    return format(date, 'HH:mm')
  }
  if (isYesterday(date)) {
    return 'Yesterday'
  }
  return format(date, 'dd/MM/yyyy')
}

export function formatFullDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return format(date, 'PPpp')
}
