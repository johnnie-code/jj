import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

export interface Segment<T extends string> {
  value: T
  label: string
  count?: number
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  size = 'md',
  className,
  layoutId = 'segment',
}: {
  value: T
  onChange: (value: T) => void
  options: Segment<T>[]
  size?: 'sm' | 'md'
  className?: string
  layoutId?: string
}) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-0.5 rounded-[12px] border border-white/[0.08] bg-white/[0.035] p-0.5',
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              'relative rounded-[9px] font-medium transition-colors',
              size === 'sm' ? 'px-2.5 py-1 text-[11.5px]' : 'px-3 py-1.5 text-[12px]',
              active ? 'text-ink' : 'text-sub hover:text-ink',
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-[9px] border border-white/[0.09] bg-white/[0.095] shadow-sm"
                transition={{ type: 'spring', stiffness: 500, damping: 36 }}
              />
            )}
            <span className="relative flex items-center gap-1.5">
              {option.label}
              {option.count !== undefined && (
                <span className={cn('text-[10px]', active ? 'text-sub' : 'text-muted')}>{option.count}</span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export function Progress({
  value,
  className,
  tone = 'accent',
  height = 5,
}: {
  value: number
  className?: string
  tone?: 'accent' | 'success' | 'warning'
  height?: number
}) {
  const colors = {
    accent: 'var(--accent)',
    success: '#63D9A2',
    warning: '#F2C879',
  }
  return (
    <div
      className={cn('w-full overflow-hidden rounded-full bg-white/[0.07]', className)}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="h-full rounded-full"
        style={{ background: `linear-gradient(90deg, ${colors[tone]}aa, ${colors[tone]})` }}
      />
    </div>
  )
}

export function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] border border-white/[0.1] bg-white/[0.05] px-1 font-sans text-[10px] font-medium text-muted">
      {children}
    </kbd>
  )
}
