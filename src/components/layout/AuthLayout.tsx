import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Fingerprint, Layers, Lock, Sparkles } from 'lucide-react'
import { Logo } from '@/components/ui/Logo'

const features = [
  { icon: Lock, title: 'Private by design', body: 'Row-level security means only the two of you can read a single row.' },
  { icon: Layers, title: 'One shared surface', body: 'Messages, projects, code, files and tasks in a single quiet workspace.' },
  { icon: Fingerprint, title: 'Invitation only', body: 'No public sign-up. Members join through a signed invitation.' },
]

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="ambient" aria-hidden="true" />
      <div className="noise" aria-hidden="true" />
      <div className="relative z-10 grid min-h-dvh lg:grid-cols-[1.05fr_0.95fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-white/[0.06] p-10 lg:flex xl:p-14">
          <div className="pointer-events-none absolute inset-0 grid-faint opacity-40" />
          <div className="pointer-events-none absolute -left-40 top-1/4 h-[520px] w-[520px] rounded-full bg-[rgba(var(--accent-rgb),0.13)] blur-[110px]" />
          <div className="pointer-events-none absolute -bottom-40 right-0 h-[420px] w-[420px] rounded-full bg-sky/[0.08] blur-[110px]" />

          <div className="relative flex items-center justify-between">
            <Logo size={36} />
            <span className="rounded-full border border-white/[0.08] bg-white/[0.035] px-3 py-1 text-[9.5px] font-medium uppercase tracking-[0.18em] text-muted">
              Est. 2021 · Private
            </span>
          </div>

          <div className="relative max-w-[440px]">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="mb-4 flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
                <Sparkles className="h-3 w-3" />
                Two minds. One workspace.
              </p>
              <h1 className="text-balance text-[44px] font-semibold leading-[1.06] tracking-[-0.045em] text-ink xl:text-[52px]">
                Your own private
                <br />
                <span className="bg-gradient-to-r from-[#C9BFFF] via-[#9B87F5] to-[#7EA7FF] bg-clip-text text-transparent">
                  operating system.
                </span>
              </h1>
              <p className="mt-5 max-w-[380px] text-[13.5px] leading-6 text-sub">
                A calmer place for two people to think, build and keep the work that belongs to them.
                Messages, repositories, code and plans — together, and nowhere else.
              </p>
            </motion.div>

            <motion.div
              className="mt-10 space-y-4"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            >
              {features.map((feature) => (
                <div key={feature.title} className="flex gap-3.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-white/[0.08] bg-white/[0.04] text-[var(--accent)]">
                    <feature.icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </div>
                  <div>
                    <p className="text-[12.5px] font-medium text-ink">{feature.title}</p>
                    <p className="mt-0.5 max-w-[320px] text-[11.5px] leading-5 text-muted">{feature.body}</p>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>

          <div className="relative flex items-center justify-between text-[10px] text-muted">
            <span>Built for exactly two people.</span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              Supabase-grade security
            </span>
          </div>
        </aside>

        <main className="flex items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[420px]">
            <div className="mb-8 flex items-center justify-between lg:hidden">
              <Logo size={34} />
              <span className="rounded-full border border-white/[0.08] bg-white/[0.035] px-2.5 py-1 text-[9px] uppercase tracking-[0.16em] text-muted">
                Private
              </span>
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
