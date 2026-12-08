import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Tone = 'muted' | 'accent' | 'sky' | 'success' | 'warning' | 'danger' | 'neutral'

const tones: Record<Tone, string> = {
  muted: 'bg-white/[0.055] text-sub border-white/[0.08]',
  neutral: 'bg-white/[0.07] text-ink border-white/[0.1]',
  accent: 'bg-[rgba(var(--accent-rgb),0.14)] text-[var(--accent)] border-[rgba(var(--accent-rgb),0.26)]',
  sky: 'bg-sky/[0.13] text-sky border-sky/25',
  success: 'bg-success/[0.13] text-success border-success/25',
  warning: 'bg-warning/[0.13] text-warning border-warning/25',
  danger: 'bg-danger/[0.13] text-danger border-danger/25',
}

export function Badge({
  children,
  tone = 'muted',
  className,
  dot,
}: {
  children: ReactNode
  tone?: Tone
  className?: string
  dot?: boolean
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-[3px] text-[10.5px] font-medium leading-none tracking-[0.01em]',
        tones[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />}
      {children}
    </span>
  )
}
