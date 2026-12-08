import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { motion, type HTMLMotionProps } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle' | 'outline'
type Size = 'sm' | 'md' | 'lg' | 'icon'

const variants: Record<Variant, string> = {
  primary:
    'bg-[var(--accent)] text-[#0B0910] font-semibold shadow-[0_10px_30px_-12px_rgba(var(--accent-rgb),0.65)] hover:brightness-110 active:brightness-95',
  secondary:
    'bg-white/[0.075] text-ink border border-white/[0.1] hover:bg-white/[0.11]',
  ghost: 'text-sub hover:text-ink hover:bg-white/[0.06]',
  danger: 'bg-danger/15 text-danger border border-danger/25 hover:bg-danger/25',
  subtle: 'bg-white/[0.045] text-sub hover:bg-white/[0.075] hover:text-ink',
  outline:
    'border border-white/[0.14] text-ink hover:bg-white/[0.05] bg-transparent',
}

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-[12px] rounded-[10px] gap-1.5',
  md: 'h-9.5 px-4 text-[13px] rounded-btn gap-2',
  lg: 'h-11 px-5 text-[13.5px] rounded-[15px] gap-2',
  icon: 'h-9 w-9 rounded-[11px] justify-center',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  icon?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'secondary', size = 'md', loading, icon, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center whitespace-nowrap font-medium transition-all duration-150 ease-apple active:scale-[0.985] disabled:pointer-events-none disabled:opacity-45',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : icon}
      {children}
    </button>
  )
})

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
}

export function IconButton({ label, className, children, ...props }: IconButtonProps) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-[11px] text-sub transition-all duration-150 hover:bg-white/[0.07] hover:text-ink active:scale-95 disabled:opacity-40',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export function MotionButton({
  className,
  variant = 'secondary',
  size = 'md',
  children,
  ...props
}: HTMLMotionProps<'button'> & { variant?: Variant; size?: Size }) {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors duration-150 disabled:opacity-45',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </motion.button>
  )
}
