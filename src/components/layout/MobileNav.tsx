import { NavLink } from 'react-router-dom'
import { MoreHorizontal } from 'lucide-react'
import { MOBILE_ITEMS } from '@/lib/navigation'
import { useWorkspace } from '@/features/workspace/WorkspaceProvider'
import { cn } from '@/lib/utils'

export function MobileNav({ onMore }: { onMore: () => void }) {
  const { unreadMessages } = useWorkspace()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#0A0B10]/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl lg:hidden">
      <div className="mx-auto flex h-[62px] max-w-md items-center justify-around px-2">
        {MOBILE_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'relative flex h-full min-w-[56px] flex-col items-center justify-center gap-1 rounded-xl transition-colors',
                isActive ? 'text-ink' : 'text-muted',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span className="relative">
                  <item.icon className={cn('h-[19px] w-[19px]', isActive && 'text-[var(--accent)]')} strokeWidth={1.8} />
                  {item.badge === 'messages' && unreadMessages > 0 && (
                    <span className="absolute -right-1.5 -top-1 h-[7px] w-[7px] rounded-full bg-[var(--accent)] ring-2 ring-[#0A0B10]" />
                  )}
                </span>
                <span className={cn('text-[9px] font-medium', isActive ? 'text-ink' : 'text-muted')}>
                  {item.label === 'Code Studio' ? 'Studio' : item.label}
                </span>
              </>
            )}
          </NavLink>
        ))}
        <button
          onClick={onMore}
          className="flex h-full min-w-[56px] flex-col items-center justify-center gap-1 rounded-xl text-muted transition-colors hover:text-ink"
        >
          <MoreHorizontal className="h-[19px] w-[19px]" strokeWidth={1.8} />
          <span className="text-[9px] font-medium">More</span>
        </button>
      </div>
    </nav>
  )
}
