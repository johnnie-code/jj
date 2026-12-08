import { cn } from '@/lib/utils'

export function Monogram({ className, size = 32 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="jj-logo-gradient" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C3B5FF" />
          <stop offset="0.55" stopColor="#9B87F5" />
          <stop offset="1" stopColor="#7EA7FF" />
        </linearGradient>
      </defs>
      <rect x="0.5" y="0.5" width="63" height="63" rx="17.5" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.12)" />
      <path d="M23 18.5V38c0 4.5-2.9 7.7-7.3 7.7" stroke="url(#jj-logo-gradient)" strokeWidth="4.4" strokeLinecap="round" />
      <path d="M41 18.5V38c0 4.5 2.9 7.7 7.3 7.7" stroke="url(#jj-logo-gradient)" strokeWidth="4.4" strokeLinecap="round" />
      <circle cx="32" cy="30" r="2.1" fill="#F5F5F7" fillOpacity="0.92" />
    </svg>
  )
}

export function Logo({
  collapsed,
  size = 32,
  wordmark = true,
  className,
}: {
  collapsed?: boolean
  size?: number
  wordmark?: boolean
  className?: string
}) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <Monogram size={size} />
      {wordmark && !collapsed && (
        <div className="flex flex-col leading-none">
          <span className="text-[16px] font-semibold tracking-[-0.03em] text-ink">
            J<span className="mx-[1px] text-[var(--accent)]">&</span>J
          </span>
          <span className="mt-[5px] text-[8.5px] font-medium uppercase tracking-[0.19em] text-muted">
            Private workspace
          </span>
        </div>
      )}
    </div>
  )
}
