import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  children,
  className,
}: {
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children?: ReactNode
  className?: string
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className={cn('mb-6 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between', className)}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1.5 text-[9.5px] font-semibold uppercase tracking-[0.19em] text-muted">{eyebrow}</p>
        )}
        <h1 className="text-balance text-[24px] font-semibold leading-tight tracking-[-0.032em] text-ink sm:text-[27px]">
          {title}
        </h1>
        {description && <p className="mt-1.5 max-w-[620px] text-[12.5px] leading-5 text-sub">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      {children}
    </motion.div>
  )
}

export function SectionHeader({
  title,
  description,
  action,
  icon,
  className,
}: {
  title: string
  description?: string
  action?: ReactNode
  icon?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mb-3.5 flex items-center justify-between gap-3', className)}>
      <div className="flex min-w-0 items-center gap-2">
        {icon && <span className="text-muted">{icon}</span>}
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold tracking-[-0.005em] text-ink">{title}</h2>
          {description && <p className="mt-0.5 truncate text-[10.5px] text-muted">{description}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

export function Panel({
  children,
  className,
  padding = true,
}: {
  children: ReactNode
  className?: string
  padding?: boolean
}) {
  return (
    <div className={cn('rounded-card glass', padding && 'p-5', className)}>{children}</div>
  )
}

export function StatTile({
  label,
  value,
  hint,
  icon,
  tone = 'accent',
}: {
  label: string
  value: ReactNode
  hint?: string
  icon: ReactNode
  tone?: 'accent' | 'sky' | 'success' | 'warning'
}) {
  const tones = {
    accent: 'text-[var(--accent)] border-[rgba(var(--accent-rgb),0.2)] bg-[rgba(var(--accent-rgb),0.09)]',
    sky: 'text-sky border-sky/20 bg-sky/[0.08]',
    success: 'text-success border-success/20 bg-success/[0.08]',
    warning: 'text-warning border-warning/20 bg-warning/[0.08]',
  }
  return (
    <div className="group rounded-card glass px-4 py-4 transition-all duration-300 hover:border-white/[0.13] hover:shadow-lift sm:px-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10.5px] font-medium uppercase tracking-[0.11em] text-muted">{label}</p>
        <span className={cn('flex h-7 w-7 items-center justify-center rounded-[9px] border', tones[tone])}>
          {icon}
        </span>
      </div>
      <p className="mt-2.5 text-[24px] font-semibold leading-none tracking-[-0.03em] text-ink">{value}</p>
      {hint && <p className="mt-1.5 truncate text-[10.5px] text-muted">{hint}</p>}
    </div>
  )
}
