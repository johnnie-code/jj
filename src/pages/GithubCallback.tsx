import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertCircle, ArrowLeft, CheckCircle2, Github, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useActions } from '@/features/workspace/useActions'

export default function GithubCallbackPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const actions = useActions()
  const [state, setState] = useState<'working' | 'done' | 'error'>('working')
  const [message, setMessage] = useState('Exchanging the authorization code with GitHub…')
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    const error = params.get('error')
    const errorDescription = params.get('error_description')
    const code = params.get('code')

    if (error) {
      setState('error')
      setMessage(errorDescription || `GitHub returned “${error}”.`)
      return
    }
    if (!code) {
      setState('error')
      setMessage('The callback is missing the authorization code. Start the connection again from the GitHub page.')
      return
    }
    if (!actions) {
      setState('error')
      setMessage('Your workspace session is not ready. Reload this page and try again.')
      return
    }

    void actions
      .completeGithubOAuth(code, params.get('state') ?? undefined)
      .then(() => {
        setState('done')
        setMessage('GitHub is connected. Loading your repositories…')
        window.setTimeout(() => navigate('/github', { replace: true }), 1100)
      })
      .catch((err: unknown) => {
        setState('error')
        setMessage(err instanceof Error ? err.message : 'GitHub authorization could not be completed.')
      })
  }, [actions, navigate, params])

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-[520px] flex-col items-center justify-center text-center">
      <div
        className={
          state === 'error'
            ? 'flex h-14 w-14 items-center justify-center rounded-[18px] border border-danger/25 bg-danger/10'
            : 'relative flex h-14 w-14 items-center justify-center rounded-[18px] border border-white/[0.1] bg-white/[0.04]'
        }
      >
        {state === 'working' && (
          <>
            <span className="absolute inset-0 animate-ping rounded-[18px] bg-[var(--accent)]/10" />
            <Github className="relative h-6 w-6 text-ink" />
          </>
        )}
        {state === 'done' && <CheckCircle2 className="h-6 w-6 text-success" />}
        {state === 'error' && <AlertCircle className="h-6 w-6 text-danger" />}
      </div>

      <h1 className="mt-5 text-[22px] font-semibold tracking-[-0.03em] text-ink">
        {state === 'working' ? 'Connecting GitHub' : state === 'done' ? 'GitHub connected' : 'Connection failed'}
      </h1>
      <p className="mt-2 max-w-[420px] text-[12.5px] leading-6 text-sub">{message}</p>

      {state === 'working' && (
        <div className="mt-5 flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[10.5px] text-muted">
          <Loader2 className="h-3 w-3 animate-spin text-[var(--accent)]" /> One moment — this is a server-side exchange.
        </div>
      )}

      {state === 'error' && (
        <div className="mt-6 flex flex-col items-center gap-2 sm:flex-row">
          <Button variant="primary" icon={<Github className="h-3.5 w-3.5" />} onClick={() => navigate('/github', { replace: true })}>
            Back to GitHub settings
          </Button>
          <Link to="/" className="flex items-center gap-1 px-3 text-[11.5px] text-muted hover:text-ink">
            <ArrowLeft className="h-3 w-3" /> Workspace
          </Link>
        </div>
      )}
    </div>
  )
}
