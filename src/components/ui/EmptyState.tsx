import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  compact,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
  className?: string
  compact?: boolean
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'relative flex flex-col items-center justify-center overflow-hidden rounded-card border border-dashed border-white/[0.1] bg-white/[0.018] text-center',
        compact ? 'px-6 py-10' : 'px-6 py-16',
        className,
      )}
    >
      <div className="pointer-events-none absolute inset-0 grid-faint opacity-40" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[rgba(var(--accent-rgb),0.09)] blur-3xl" />
      <div className="relative mb-4 flex h-12 w-12 items-center justify-center rounded-[15px] border border-white/[0.1] bg-white/[0.05] text-[var(--accent)] shadow-glass">
        {icon}
      </div>
      <h3 className="relative text-[14px] font-semibold text-ink">{title}</h3>
      <p className="relative mt-1.5 max-w-[340px] text-[12.5px] leading-5 text-sub">{description}</p>
      {action && <div className="relative mt-5">{action}</div>}
    </motion.div>
  )
}
