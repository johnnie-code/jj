import { createContext, useContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import { get, remove, set } from '@/lib/storage'
import type { CurrentUser } from '@/types/models'

const DEMO_SESSION_KEY = 'jj.demo.session.v1'
const PENDING_INVITE_KEY = 'jj.pending.invite'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

interface SignUpInput {
  token: string
  email: string
  password: string
  displayName: string
}

interface SignUpResult {
  needsEmailConfirmation: boolean
}

interface AuthContextValue {
  status: AuthStatus
  user: CurrentUser | null
  mode: 'demo' | 'cloud'
  demoSignIn: (userId: string) => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signUpWithInvite: (input: SignUpInput) => Promise<SignUpResult>
  signOut: () => Promise<void>
  requestPasswordReset: (email: string) => Promise<void>
  updatePassword: (password: string) => Promise<void>
  invitationPreview: (token: string) => Promise<{ email: string; workspaceName: string } | null>
  acceptPendingInvite: (token?: string) => Promise<boolean>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const mode = supabase ? 'cloud' : 'demo'
  const [status, setStatus] = useState<AuthStatus>(mode === 'demo' ? 'loading' : 'loading')
  const [user, setUser] = useState<CurrentUser | null>(null)

  const bootDemo = useCallback(() => {
    const session = get<{ id: string; email: string }>(DEMO_SESSION_KEY)
    if (session?.id) {
      setUser({ id: session.id, email: session.email })
      setStatus('authenticated')
    } else {
      setUser(null)
      setStatus('unauthenticated')
    }
  }, [])

  useEffect(() => {
    if (mode === 'demo') {
      bootDemo()
      return
    }
    const sb = supabase!
    let mounted = true
    void sb.auth.getSession().then(({ data }) => {
      if (!mounted) return
      if (data.session?.user) {
        setUser({ id: data.session.user.id, email: data.session.user.email ?? '' })
        setStatus('authenticated')
      } else {
        setStatus('unauthenticated')
      }
    })
    const { data: subscription } = sb.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser({ id: session.user.id, email: session.user.email ?? '' })
        setStatus('authenticated')
      } else {
        setUser(null)
        setStatus('unauthenticated')
      }
    })
    return () => {
      mounted = false
      subscription.subscription.unsubscribe()
    }
  }, [mode, bootDemo])

  const acceptPendingInvite = useCallback(async (tokenOverride?: string) => {
    if (mode !== 'cloud') return false
    const token = tokenOverride ?? get<string>(PENDING_INVITE_KEY)
    if (!token) return false
    const { data, error } = await supabase!.rpc('accept_invitation', { p_token: token })
    if (error) return false
    if (!data) return false
    remove(PENDING_INVITE_KEY)
    return true
  }, [mode])

  // A freshly confirmed account may have an invitation waiting to be claimed.
  useEffect(() => {
    if (mode !== 'cloud' || status !== 'authenticated') return
    void acceptPendingInvite()
  }, [mode, status, acceptPendingInvite])

  const demoSignIn = useCallback(async (userId: string) => {
    const profiles = get<{ profiles: { id: string; email: string }[] }>('jj.demo.workspace.v1')?.profiles
    const profile = profiles?.find((p) => p.id === userId)
    const email = profile?.email ?? `${userId}@jj.studio`
    set(DEMO_SESSION_KEY, { id: userId, email })
    setUser({ id: userId, email })
    setStatus('authenticated')
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    if (mode === 'demo') {
      throw new Error('Demo mode uses a local passkey-free sign in. Choose a member on the left.')
    }
    const { error } = await supabase!.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message)
  }, [mode])

  const signUpWithInvite = useCallback(async (input: SignUpInput) => {
    if (mode === 'demo') {
      throw new Error('Account creation is disabled in local demo mode.')
    }
    set(PENDING_INVITE_KEY, input.token)
    const { data, error } = await supabase!.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: { display_name: input.displayName },
      },
    })
    if (error) {
      remove(PENDING_INVITE_KEY)
      throw new Error(error.message)
    }
    if (data.session) {
      const accepted = await acceptPendingInvite()
      if (!accepted) {
        throw new Error('This invitation link is invalid or has already been used.')
      }
      return { needsEmailConfirmation: false }
    }
    return { needsEmailConfirmation: true }
  }, [mode, acceptPendingInvite])

  const signOut = useCallback(async () => {
    if (mode === 'demo') {
      remove(DEMO_SESSION_KEY)
      setUser(null)
      setStatus('unauthenticated')
      return
    }
    await supabase!.auth.signOut()
    setUser(null)
    setStatus('unauthenticated')
  }, [mode])

  const requestPasswordReset = useCallback(async (email: string) => {
    if (mode === 'demo') {
      throw new Error('Password reset requires the cloud workspace.')
    }
    const { error } = await supabase!.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) throw new Error(error.message)
  }, [mode])

  const updatePassword = useCallback(async (password: string) => {
    if (mode === 'demo') {
      throw new Error('Password management requires the cloud workspace.')
    }
    const { error } = await supabase!.auth.updateUser({ password })
    if (error) throw new Error(error.message)
  }, [mode])

  const invitationPreview = useCallback(async (token: string) => {
    if (mode === 'demo') {
      return token === 'demo-invite-token'
        ? { email: 'jordan@jj.studio', workspaceName: 'J&J Studio' }
        : null
    }
    const { data, error } = await supabase!.rpc('invitation_preview', { p_token: token })
    if (error) return null
    const row = Array.isArray(data) ? data[0] : data
    if (!row) return null
    return { email: row.email as string, workspaceName: row.workspace_name as string }
  }, [mode])

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      mode,
      demoSignIn,
      signIn,
      signUpWithInvite,
      signOut,
      requestPasswordReset,
      updatePassword,
      invitationPreview,
      acceptPendingInvite,
    }),
    [status, user, mode, demoSignIn, signIn, signUpWithInvite, signOut, requestPasswordReset, updatePassword, invitationPreview, acceptPendingInvite],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
