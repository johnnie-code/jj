import {
  Home,
  MessageSquare,
  FolderKanban,
  Github,
  Code2,
  Files,
  CheckSquare2,
  CalendarDays,
  Settings,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  end?: boolean
  badge?: 'messages' | 'notifications'
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Home', to: '/', icon: Home, end: true },
  { label: 'Messages', to: '/messages', icon: MessageSquare, badge: 'messages' },
  { label: 'Projects', to: '/projects', icon: FolderKanban },
  { label: 'GitHub', to: '/github', icon: Github },
  { label: 'Code Studio', to: '/studio', icon: Code2 },
  { label: 'Shared Files', to: '/files', icon: Files },
  { label: 'Tasks', to: '/tasks', icon: CheckSquare2 },
  { label: 'Calendar', to: '/calendar', icon: CalendarDays },
]

export const SETTINGS_ITEM: NavItem = { label: 'Settings', to: '/settings', icon: Settings }

export const MOBILE_ITEMS: NavItem[] = [
  NAV_ITEMS[0],
  NAV_ITEMS[1],
  NAV_ITEMS[2],
  NAV_ITEMS[6],
]

export function pageMeta(pathname: string): { title: string; eyebrow?: string } {
  if (pathname === '/') return { title: 'Home', eyebrow: 'Workspace' }
  if (pathname.startsWith('/messages')) return { title: 'Messages', eyebrow: 'Conversation' }
  if (pathname.startsWith('/projects/')) return { title: 'Project', eyebrow: 'Projects' }
  if (pathname.startsWith('/projects')) return { title: 'Projects', eyebrow: 'Workspace' }
  if (pathname.startsWith('/github/callback')) return { title: 'GitHub', eyebrow: 'Connecting' }
  if (pathname.startsWith('/github')) return { title: 'GitHub', eyebrow: 'Integration' }
  if (pathname.startsWith('/studio')) return { title: 'Code Studio', eyebrow: 'Shared snippets' }
  if (pathname.startsWith('/files')) return { title: 'Shared Files', eyebrow: 'Library' }
  if (pathname.startsWith('/tasks')) return { title: 'Tasks', eyebrow: 'Shared board' }
  if (pathname.startsWith('/calendar')) return { title: 'Calendar', eyebrow: 'Shared schedule' }
  if (pathname.startsWith('/settings')) return { title: 'Settings', eyebrow: 'Preferences' }
  return { title: 'Not found' }
}
