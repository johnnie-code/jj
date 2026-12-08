import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AlertCircle, ArrowRight, ArrowUpRight, Eye, EyeOff, KeyRound, ShieldCheck, Sparkles } from 'lucide-react'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { Avatar } from '@/components/ui/Avatar'
import { useAuth } from '@/features/auth/AuthProvider'
import { get } from '@/lib/storage'
import { createSeed } from '@/data/demoSeed'
import type { Profile, WorkspaceData } from '@/types/models'
import { cn } from '@/lib/utils'

function useDemoProfiles(): Profile[] {
  const stored = get<WorkspaceData>('jj.demo.workspace.v1')
  return stored?.profiles?.length ? stored.profiles : createSeed().profiles
}

export default function LoginPage() {
  const { status, signIn, demoSignIn, mode, requestPasswordReset } = useAuth()
  const navigate = useNavigate()
  const profiles = useDemoProfiles()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [demoLoading, setDemoLoading] = useState<string | null>(null)
  const [forgot, setForgot] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  useEffect(() => {
    if (status === 'authenticated') navigate('/', { replace: true })
  }, [status, navigate])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await signIn(email.trim(), password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in.')
    } finally {
      setLoading(false)
    }
  }

  const sendReset = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    if (!email.trim()) {
      setError('Enter the email you signed up with first.')
      return
    }
    setLoading(true)
    try {
      await requestPasswordReset(email.trim())
      setResetSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the reset email.')
    } finally {
      setLoading(false)
    }
  }

  const enterDemo = async (profileId: string) => {
    setDemoLoading(profileId)
    setError(null)
    try {
      await demoSignIn(profileId)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open the demo workspace.')
      setDemoLoading(null)
    }
  }

  return (
    <AuthLayout>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mb-7">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
            {forgot ? 'Password recovery' : 'Welcome back'}
          </p>
          <h2 className="text-[26px] font-semibold tracking-[-0.03em] text-ink">
            {forgot ? 'Reset your password.' : 'Sign in to J&J.'}
          </h2>
          <p className="mt-2 text-[12.5px] leading-5 text-sub">
            {forgot
              ? 'We will send a secure link to the email attached to your account.'
              : 'Your shared space is exactly as you left it.'}
          </p>
        </div>

        {mode === 'demo' ? (
          <div className="space-y-3">
            <div className="flex items-start gap-2.5 rounded-[14px] border border-warning/20 bg-warning/[0.06] px-3.5 py-3">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
              <div className="text-[11.5px] leading-5 text-warning/90">
                <span className="font-semibold text-warning">Local demo mode.</span> Supabase is not configured, so
                data lives only in this browser. Choose a member to explore the real, working app.
              </div>
            </div>

            <div className="space-y-2">
              {profiles.map((profile) => (
                <button
                  key={profile.id}
                  onClick={() => void enterDemo(profile.id)}
                  disabled={demoLoading !== null}
                  className="group flex w-full items-center gap-3.5 rounded-[16px] border border-white/[0.09] bg-white/[0.04] p-3.5 text-left transition-all duration-200 hover:border-white/[0.16] hover:bg-white/[0.07] disabled:opacity-60"
                >
                  <Avatar profile={profile} size={42} online />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium text-ink">{profile.displayName}</p>
                    <p className="mt-0.5 text-[11px] text-muted">{profile.title ?? profile.email}</p>
                  </div>
                  {demoLoading === profile.id ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
                  ) : (
                    <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                  )}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 py-2">
              <div className="h-px flex-1 bg-white/[0.07]" />
              <span className="text-[10px] uppercase tracking-[0.14em] text-muted">Secure cloud mode</span>
              <div className="h-px flex-1 bg-white/[0.07]" />
            </div>

            <div className="rounded-[14px] border border-white/[0.07] bg-white/[0.025] px-3.5 py-3">
              <p className="text-[11.5px] leading-5 text-sub">
                Add <code className="rounded bg-white/[0.07] px-1 py-0.5 font-mono text-[10.5px]">VITE_SUPABASE_URL</code>{' '}
                and <code className="rounded bg-white/[0.07] px-1 py-0.5 font-mono text-[10.5px]">VITE_SUPABASE_ANON_KEY</code>{' '}
                to switch to real accounts, RLS, realtime and storage.
              </p>
              <a
                href="#setup"
                onClick={(event) => {
                  event.preventDefault()
                  document.getElementById('setup-hint')?.scrollIntoView({ behavior: 'smooth' })
                }}
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)]"
              >
                How to connect your own workspace <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        ) : (
          <>
            {!forgot ? (
              <form onSubmit={submit} className="space-y-4">
                <Field label="Email" htmlFor="email">
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </Field>
                <Field label="Password" htmlFor="password">
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="••••••••••••"
                      required
                      className="pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted transition-colors hover:text-ink"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </Field>

                {error && (
                  <div className="flex items-start gap-2 rounded-[11px] border border-danger/25 bg-danger/[0.08] px-3 py-2.5 text-[11.5px] leading-5 text-danger">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {error}
                  </div>
                )}

                <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
                  Sign in
                </Button>
                <div className="flex items-center justify-between pt-1 text-[11.5px]">
                  <button type="button" onClick={() => setForgot(true)} className="text-sub transition-colors hover:text-ink">
                    Forgot password?
                  </button>
                  <span className="text-muted">
                    Invited?{' '}
                    <span className="text-sub">Use the link in your invitation email.</span>
                  </span>
                </div>
              </form>
            ) : resetSent ? (
              <div className="rounded-[16px] border border-success/20 bg-success/[0.06] p-5">
                <ShieldCheck className="mb-3 h-6 w-6 text-success" />
                <p className="text-[13px] font-medium text-ink">Check your inbox.</p>
                <p className="mt-1.5 text-[12px] leading-5 text-sub">
                  If an account exists for {email}, a recovery link is on its way. It expires in one hour.
                </p>
                <Button variant="ghost" size="sm" className="mt-4" onClick={() => { setForgot(false); setResetSent(false) }}>
                  Back to sign in
                </Button>
              </div>
            ) : (
              <form onSubmit={sendReset} className="space-y-4">
                <Field label="Email" htmlFor="reset-email">
                  <Input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </Field>
                {error && (
                  <div className="flex items-start gap-2 rounded-[11px] border border-danger/25 bg-danger/[0.08] px-3 py-2.5 text-[11.5px] text-danger">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {error}
                  </div>
                )}
                <div className="flex gap-2">
                  <Button type="button" variant="ghost" size="lg" className="flex-1" onClick={() => setForgot(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="lg" className="flex-1" loading={loading}>
                    Send link
                  </Button>
                </div>
              </form>
            )}

            <div className="mt-8 flex items-center gap-2 rounded-[12px] border border-white/[0.07] bg-white/[0.025] px-3 py-2.5">
              <KeyRound className="h-3.5 w-3.5 shrink-0 text-muted" />
              <p className="text-[10.5px] leading-4 text-muted">
                Access is invitation-only. Accounts are created by the workspace owner, not by public sign-up.
              </p>
            </div>
          </>
        )}

        <div id="setup-hint" className="mt-8 border-t border-white/[0.06] pt-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Connect your workspace</p>
          <ol className="mt-2.5 space-y-1.5 text-[10.5px] leading-4 text-muted">
            <li>1. Create a Supabase project and run the migration in <code className="font-mono text-sub">supabase/migrations</code>.</li>
            <li>2. Add the project URL and anon key to <code className="font-mono text-sub">.env.local</code>.</li>
            <li>3. Deploy the <code className="font-mono text-sub">github</code> edge function and invite your partner.</li>
          </ol>
        </div>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-[10px] text-muted">
          <ShieldCheck className="h-3 w-3" />
          <Link to="/login" className={cn('transition-colors hover:text-sub')}>
            J&J · Two minds. One workspace.
          </Link>
        </p>
      </motion.div>
    </AuthLayout>
  )
}
