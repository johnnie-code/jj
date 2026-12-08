import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes, type ReactNode, useId } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Field({
  label,
  hint,
  error,
  children,
  className,
  optional,
  htmlFor,
}: {
  label?: string
  hint?: string
  error?: string | null
  children: ReactNode
  className?: string
  optional?: boolean
  htmlFor?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={htmlFor} className="text-[12px] font-medium text-sub">
            {label}
            {optional && <span className="ml-1.5 text-[11px] text-muted">optional</span>}
          </label>
          {hint && <span className="text-[11px] text-muted">{hint}</span>}
        </div>
      )}
      {children}
      {error && <p className="text-[11.5px] text-danger">{error}</p>}
    </div>
  )
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...props }, ref) {
    return (
      <input
        ref={ref}
        className={cn('input-base', invalid && 'border-danger/50 focus:border-danger', className)}
        {...props}
      />
    )
  },
)

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn('input-base resize-none leading-6', className)} {...props} />
  },
)

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        className={cn('input-base appearance-none pr-9', className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
    </div>
  )
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label?: string
  disabled?: boolean
}) {
  const id = useId()
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-[24px] w-[42px] shrink-0 rounded-full border transition-all duration-200 ease-apple disabled:opacity-40',
        checked
          ? 'border-transparent bg-[var(--accent)]'
          : 'border-white/[0.1] bg-white/[0.08] hover:bg-white/[0.12]',
      )}
    >
      <span
        className={cn(
          'absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white shadow-md transition-all duration-200 ease-apple',
          checked ? 'left-[21px]' : 'left-[2px] opacity-80',
        )}
      />
    </button>
  )
}
