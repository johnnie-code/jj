import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'

type Tone = 'success' | 'error' | 'info'

interface ToastItem {
  id: string
  title: string
  description?: string
  tone: Tone
}

interface ToastContextValue {
  toast: (input: { title: string; description?: string; tone?: Tone }) => void
  success: (title: string, description?: string) => void
  error: (title: string, description?: string) => void
  info: (title: string, description?: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const icons = {
  success: CheckCircle2,
  error: AlertTriangle,
  info: Info,
}

const tones = {
  success: 'text-success',
  error: 'text-danger',
  info: 'text-sky',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: string) => {
    setItems((current) => current.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback(
    (input: { title: string; description?: string; tone?: Tone }) => {
      const id = crypto.randomUUID()
      const item: ToastItem = {
        id,
        title: input.title,
        description: input.description,
        tone: input.tone ?? 'info',
      }
      setItems((current) => [...current.slice(-3), item])
      window.setTimeout(() => dismiss(id), 4600)
    },
    [dismiss],
  )

  const value = useMemo<ToastContextValue>(
    () => ({
      toast,
      success: (title, description) => toast({ title, description, tone: 'success' }),
      error: (title, description) => toast({ title, description, tone: 'error' }),
      info: (title, description) => toast({ title, description, tone: 'info' }),
    }),
    [toast],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[min(360px,calc(100vw-2.5rem))] flex-col gap-2">
          <AnimatePresence initial={false}>
            {items.map((item) => {
              const Icon = icons[item.tone]
              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 24, scale: 0.98 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-auto flex items-start gap-3 rounded-[16px] border border-white/[0.1] bg-[#13141B]/96 p-3.5 shadow-modal backdrop-blur-2xl"
                >
                  <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', tones[item.tone])} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-medium leading-5 text-ink">{item.title}</p>
                    {item.description && (
                      <p className="mt-0.5 text-[11.5px] leading-4 text-sub">{item.description}</p>
                    )}
                  </div>
                  <button
                    aria-label="Dismiss notification"
                    onClick={() => dismiss(item.id)}
                    className="rounded p-0.5 text-muted transition-colors hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
