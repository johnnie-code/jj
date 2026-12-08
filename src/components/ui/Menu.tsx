import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '@/lib/utils'

export function Menu({
  trigger,
  children,
  align = 'right',
  className,
  width = 240,
}: {
  trigger: (props: { open: boolean; toggle: () => void }) => ReactNode
  children: ReactNode | ((close: () => void) => ReactNode)
  align?: 'left' | 'right'
  className?: string
  width?: number
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative inline-flex">
      {trigger({ open, toggle: () => setOpen((value) => !value) })}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.99 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'absolute top-[calc(100%+8px)] z-50 max-h-[70vh] origin-top overflow-y-auto rounded-[16px] border border-white/[0.1] bg-[#111218]/97 p-1.5 shadow-modal backdrop-blur-2xl scroll-thin',
              align === 'right' ? 'right-0' : 'left-0',
              className,
            )}
            style={{ width }}
            onClick={(event) => {
              // Let interactive elements decide whether the menu closes.
              if ((event.target as HTMLElement).closest('[data-keep-open]')) return
              setOpen(false)
            }}
          >
            {typeof children === 'function' ? children(() => setOpen(false)) : children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function MenuItem({
  children,
  onClick,
  icon,
  danger,
  shortcut,
  disabled,
  keepOpen,
}: {
  children: ReactNode
  onClick?: () => void
  icon?: ReactNode
  danger?: boolean
  shortcut?: string
  disabled?: boolean
  keepOpen?: boolean
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      data-keep-open={keepOpen ? 'true' : undefined}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-[12.5px] font-medium transition-colors disabled:opacity-40',
        danger ? 'text-danger hover:bg-danger/10' : 'text-sub hover:bg-white/[0.065] hover:text-ink',
      )}
    >
      {icon && <span className="flex h-4 w-4 items-center justify-center opacity-80">{icon}</span>}
      <span className="flex-1 truncate">{children}</span>
      {shortcut && <span className="text-[10px] tracking-wide text-muted">{shortcut}</span>}
    </button>
  )
}

export function MenuSeparator() {
  return <div className="my-1.5 h-px bg-white/[0.07]" />
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <div className="px-2.5 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">{children}</div>
}
