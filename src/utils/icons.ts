import {
  BookOpen,
  Briefcase,
  Camera,
  Code,
  Coffee,
  Compass,
  FileText,
  Flame,
  Folder,
  Globe,
  Heart,
  Home,
  Layers,
  Leaf,
  Lightbulb,
  Music,
  Palette,
  Sparkles,
  Star,
  Sun,
  type LucideIcon,
} from 'lucide-react'

export const NOTEBOOK_ICONS: Array<{ id: string; label: string; Icon: LucideIcon }> = [
  { id: 'folder', label: 'Folder', Icon: Folder },
  { id: 'book', label: 'Book', Icon: BookOpen },
  { id: 'sun', label: 'Sun', Icon: Sun },
  { id: 'sparkles', label: 'Sparkles', Icon: Sparkles },
  { id: 'heart', label: 'Heart', Icon: Heart },
  { id: 'leaf', label: 'Leaf', Icon: Leaf },
  { id: 'star', label: 'Star', Icon: Star },
  { id: 'lightbulb', label: 'Idea', Icon: Lightbulb },
  { id: 'briefcase', label: 'Work', Icon: Briefcase },
  { id: 'code', label: 'Code', Icon: Code },
  { id: 'coffee', label: 'Coffee', Icon: Coffee },
  { id: 'music', label: 'Music', Icon: Music },
  { id: 'camera', label: 'Camera', Icon: Camera },
  { id: 'palette', label: 'Design', Icon: Palette },
  { id: 'globe', label: 'World', Icon: Globe },
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'compass', label: 'Explore', Icon: Compass },
  { id: 'flame', label: 'Focus', Icon: Flame },
  { id: 'layers', label: 'Layers', Icon: Layers },
  { id: 'file', label: 'Doc', Icon: FileText },
]

const ICON_MAP = new Map<string, LucideIcon>(NOTEBOOK_ICONS.map((item) => [item.id, item.Icon]))

export function getNotebookIcon(id?: string): LucideIcon {
  return (id && ICON_MAP.get(id)) || Folder
}
