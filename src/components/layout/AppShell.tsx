import { Suspense, useEffect, useState, type CSSProperties } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { MobileNav } from './MobileNav'
import { CommandPalette } from './CommandPalette'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { useWorkspace } from '@/features/workspace/WorkspaceProvider'
import { ACCENTS } from '@/lib/constants'
import { get, set } from '@/lib/storage'
import { cn } from '@/lib/utils'

const COLLAPSE_KEY = 'jj.sidebar.collapsed'

export function AppShell() {
  const { viewer } = useWorkspace()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState<boolean>(() => Boolean(get<boolean>(COLLAPSE_KEY)))
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    set(COLLAPSE_KEY, collapsed)
  }, [collapsed])

  const accent = ACCENTS[(viewer?.preferences?.appearance?.accent ?? 'purple') as keyof typeof ACCENTS] ?? ACCENTS.purple
  const density = viewer?.preferences?.appearance?.density ?? 'comfortable'
  const reduceMotion = viewer?.preferences?.appearance?.reduceMotion ?? false

  const style = {
    '--accent': accent.primary,
    '--accent-rgb': accent.rgb,
    '--sidebar-w': collapsed ? '82px' : '268px',
  } as CSSProperties

  return (
    <div className={cn('relative min-h-dvh', reduceMotion && 'reduce-motion')} style={style}>
      <div className="ambient" aria-hidden="true" />
      <div className="noise" aria-hidden="true" />

      <div className="hidden lg:block">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[70] lg:hidden">
            <motion.div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0"
            >
              <Sidebar collapsed={false} onToggle={() => undefined} mobile onNavigate={() => setMobileOpen(false)} />
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="absolute right-3 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-sub hover:bg-white/[0.06] hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="app-frame relative z-10">
        <TopBar onOpenMobileNav={() => setMobileOpen(true)} />
        <main
          className={cn(
            'mx-auto w-full max-w-[1440px] pb-[calc(84px+env(safe-area-inset-bottom))] pt-6 lg:pb-12',
            density === 'compact' ? 'px-3 sm:px-5' : 'px-4 sm:px-6 lg:px-8',
          )}
        >
          <Suspense fallback={<PageSkeleton />}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </Suspense>
        </main>
      </div>

      <MobileNav onMore={() => setMobileOpen(true)} />
      <CommandPalette />
    </div>
  )
}
