import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Logo } from '@/components/ui/Logo'

export default function NotFoundPage() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-5 text-center">
      <div className="ambient" aria-hidden="true" />
      <div className="noise" aria-hidden="true" />
      <div className="relative">
        <Logo size={36} className="justify-center" />
        <p className="mt-10 text-[64px] font-semibold leading-none tracking-[-0.06em] text-white/[0.08]">404</p>
        <h1 className="mt-2 text-[20px] font-semibold tracking-[-0.02em] text-ink">This room does not exist.</h1>
        <p className="mx-auto mt-2 max-w-[320px] text-[12.5px] leading-5 text-sub">
          The page you were looking for is not part of the two of yours. Let us take you home.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-[12px] bg-[var(--accent)] px-4 text-[12.5px] font-semibold text-[#0B0910]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to the workspace
        </Link>
      </div>
    </div>
  )
}
