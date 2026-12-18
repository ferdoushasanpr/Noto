import type { AccentColor } from '../../shared/types'

export const NOTE_COLORS = [
  { name: 'None', value: null },
  { name: 'Honey', value: '#F5CF55' },
  { name: 'Apricot', value: '#E8925A' },
  { name: 'Rose', value: '#E87582' },
  { name: 'Sage', value: '#76C5A2' },
  { name: 'Sky', value: '#7AA2F7' },
  { name: 'Lavender', value: '#A78BFA' },
  { name: 'Slate', value: '#888780' },
] as const

export const TAG_COLORS = [
  '#F5CF55',
  '#E8925A',
  '#E87582',
  '#76C5A2',
  '#7AA2F7',
  '#A78BFA',
  '#4FD1C5',
  '#888780',
] as const

export const TEXT_COLORS = [
  { name: 'Default', value: '' },
  { name: 'Charcoal', value: '#242424' },
  { name: 'Muted', value: '#888780' },
  { name: 'Amber', value: '#C68A00' },
  { name: 'Coral', value: '#D6455D' },
  { name: 'Emerald', value: '#1D9A6C' },
  { name: 'Blue', value: '#2B6CB0' },
  { name: 'Purple', value: '#7C3AED' },
] as const

export const HIGHLIGHT_COLORS = [
  { name: 'None', value: '' },
  { name: 'Yellow', value: '#FBE8A6' },
  { name: 'Mint', value: '#C9F0DC' },
  { name: 'Rose', value: '#FAD1D8' },
  { name: 'Sky', value: '#CFE2FF' },
  { name: 'Lavender', value: '#E4D8FF' },
  { name: 'Peach', value: '#FCE0C9' },
] as const

export const ACCENT_PRESETS: Record<
  AccentColor,
  { label: string; light: string; dark: string; softLight: string; softDark: string; contrast: string }
> = {
  yellow: {
    label: 'Honey',
    light: '#F5CF55',
    dark: '#E9B84D',
    softLight: 'rgba(245, 207, 85, 0.22)',
    softDark: 'rgba(233, 184, 77, 0.20)',
    contrast: '#242424',
  },
  green: {
    label: 'Sage',
    light: '#76C5A2',
    dark: '#50D878',
    softLight: 'rgba(118, 197, 162, 0.22)',
    softDark: 'rgba(80, 216, 120, 0.18)',
    contrast: '#17231E',
  },
  blue: {
    label: 'Sky',
    light: '#6096E8',
    dark: '#6BA3F5',
    softLight: 'rgba(96, 150, 232, 0.18)',
    softDark: 'rgba(107, 163, 245, 0.20)',
    contrast: '#FFFFFF',
  },
  purple: {
    label: 'Iris',
    light: '#9378E8',
    dark: '#A78BFA',
    softLight: 'rgba(147, 120, 232, 0.18)',
    softDark: 'rgba(167, 139, 250, 0.20)',
    contrast: '#FFFFFF',
  },
  coral: {
    label: 'Coral',
    light: '#E87582',
    dark: '#EC828F',
    softLight: 'rgba(232, 117, 130, 0.18)',
    softDark: 'rgba(236, 130, 143, 0.20)',
    contrast: '#FFFFFF',
  },
}
