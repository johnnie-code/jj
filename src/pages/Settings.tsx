import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Github,
  ImagePlus,
  KeyRound,
  LogOut,
  Monitor,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  Users,
} from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Field, Input, Switch, Textarea } from '@/components/ui/Field'
import { Progress } from '@/components/ui/Controls'
import { useAuth } from '@/features/auth/AuthProvider'
import { useWorkspace } from '@/features/workspace/WorkspaceProvider'
import { useActions } from '@/features/workspace/useActions'
import { useToast } from '@/components/ui/Toast'
import { fileToAvatarDataUrl } from '@/lib/image'
import { ACCENTS } from '@/lib/constants'
import { remove } from '@/lib/storage'
import { cn, relativeTime } from '@/lib/utils'
import type { Invitation, UserPreferences } from '@/types/models'

type Section = 'profile' | 'workspace' | 'appearance' | 'notifications' | 'github' | 'account'

const SECTIONS: { id: Section; label: string; icon: typeof UserRound }[] = [
  { id: 'profile', label: 'Profile', icon: UserRound },
  { id: 'workspace', label: 'Workspace', icon: Users },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'github', label: 'GitHub', icon: Github },
  { id: 'account', label: 'Account', icon: ShieldCheck },
]

const NOTIFICATION_LABELS: { key: keyof UserPreferences['notifications']; label: string; description: string }[] = [
  { key: 'messages', label: 'Messages', description: 'When your partner sends a message.' },
  { key: 'projects', label: 'Projects & discussions', description: 'New projects, milestones and comments.' },
  { key: 'tasks', label: 'Tasks', description: 'Assignments, completions and due dates.' },
  { key: 'files', label: 'Files', description: 'Whenever a file is shared with the workspace.' },
  { key: 'github', label: 'GitHub', description: 'Repository connections and GitHub activity.' },
  { key: 'calendar', label: 'Calendar', description: 'New events on the shared calendar.' },
]

export default function SettingsPage() {
  const { user, signOut, mode } = useAuth()
  const { data, viewer, partner, profileById, refresh } = useWorkspace()
  const actions = useActions()
  const toast = useToast()
  const [section, setSection] = useState<Section>('profile')

  const [displayName, setDisplayName] = useState('')
  const [title, setTitle] = useState('')
  const [bio, setBio] = useState('')
  const [githubUsername, setGithubUsername] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)
  const avatarInput = useRef<HTMLInputElement>(null)

  const [workspaceName, setWorkspaceName] = useState('')
  const [tagline, setTagline] = useState('')
  const [workspaceSaving, setWorkspaceSaving] = useState(false)

  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteSaving, setInviteSaving] = useState(false)
  const [inviteLink, setInviteLink] = useState<string | null>(null)
  const [revoking, setRevoking] = useState<Invitation | null>(null)
  const [revokeLoading, setRevokeLoading] = useState(false)

  const [signOutOpen, setSignOutOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)

  const preferences = viewer?.preferences
  const activeInvitations = (data?.invitations ?? []).filter((invitation) => invitation.status === 'pending')

  useEffect(() => {
    if (!viewer) return
    setDisplayName(viewer.displayName)
    setTitle(viewer.title ?? '')
    setBio(viewer.bio ?? '')
    setGithubUsername(viewer.githubUsername ?? '')
  }, [viewer])

  useEffect(() => {
    if (!data) return
    setWorkspaceName(data.workspace.name)
    setTagline(data.workspace.tagline)
  }, [data])

  if (!data || !viewer) return null

  const saveProfile = async () => {
    if (!actions) return
    setProfileSaving(true)
    setProfileError(null)
    try {
      await actions.updateProfile(viewer, {
        displayName,
        title,
        bio,
        githubUsername: githubUsername.replace(/^@/, '').trim() || null,
      })
      toast.success('Profile saved')
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Could not save your profile.')
    } finally {
      setProfileSaving(false)
    }
  }

  const uploadAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !actions) return
    try {
      const dataUrl = await fileToAvatarDataUrl(file)
      await actions.updateProfile(viewer, { avatarUrl: dataUrl })
      toast.success('Photo updated')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update your photo.')
    }
  }

  const updatePreference = async (next: UserPreferences) => {
    if (!actions) return
    try {
      await actions.updatePreferences(viewer, next)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save your preferences.')
    }
  }

  const previewAccent = (accent: keyof typeof ACCENTS) => {
    const value = ACCENTS[accent]
    document.documentElement.style.setProperty('--accent', value.primary)
    document.documentElement.style.setProperty('--accent-rgb', value.rgb)
  }

  const createInvite = async () => {
    if (!actions) return
    setInviteSaving(true)
    setInviteLink(null)
    try {
      const invitation = await actions.createInvitation(inviteEmail)
      const token = (invitation as unknown as { token?: string })?.token
      if (token) setInviteLink(`${window.location.origin}/join?token=${token}`)
      setInviteEmail('')
      toast.success('Invitation created')
      await refresh(true)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create the invitation.')
    } finally {
      setInviteSaving(false)
    }
  }

  const copyLink = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('Copied to clipboard')
    } catch {
      toast.error('Clipboard access was blocked. Select and copy the link manually.')
    }
  }

  const accent = preferences?.appearance.accent ?? 'purple'
  const density = preferences?.appearance.density ?? 'comfortable'
  const reduceMotion = preferences?.appearance.reduceMotion ?? false

  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        title="The shape of your shared space."
        description="Your profile, the workspace, how it looks, and the controls only the two of you have."
      />

      {mode === 'demo' && (
        <div className="mb-5 flex items-start gap-3 rounded-card border border-warning/20 bg-warning/[0.05] px-4 py-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <p className="text-[11px] leading-5 text-sub">
            <span className="font-medium text-ink">Local demo mode.</span> Changes are stored in this browser only. Configure
            Supabase to sync the workspace between two real accounts.
          </p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[208px_1fr]">
        <nav className="flex gap-1 overflow-x-auto rounded-card glass p-1.5 no-scrollbar lg:flex-col lg:self-start">
          {SECTIONS.map((entry) => (
            <button
              key={entry.id}
              onClick={() => setSection(entry.id)}
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-[9px] px-3 py-2 text-[11.5px] font-medium transition-colors lg:w-full',
                section === entry.id ? 'bg-white/[0.075] text-ink' : 'text-muted hover:bg-white/[0.035] hover:text-sub',
              )}
            >
              <entry.icon className="h-3.5 w-3.5" />
              {entry.label}
            </button>
          ))}
        </nav>

        <div className="space-y-4">
          {section === 'profile' && (
            <div className="rounded-card glass p-5">
              <h2 className="text-[13px] font-semibold text-ink">Your profile</h2>
              <p className="mt-0.5 text-[10.5px] text-muted">This is how your partner sees you around the workspace.</p>

              <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="relative">
                  <Avatar profile={viewer} size={72} />
                  <button
                    onClick={() => avatarInput.current?.click()}
                    className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#0C0D13] bg-white/[0.14] text-ink backdrop-blur hover:bg-white/[0.22]"
                    aria-label="Change photo"
                  >
                    <ImagePlus className="h-3 w-3" />
                  </button>
                  <input ref={avatarInput} type="file" accept="image/*" hidden onChange={uploadAvatar} />
                </div>
                <div className="flex-1">
                  <p className="text-[15px] font-semibold text-ink">{viewer.displayName}</p>
                  <p className="mt-0.5 text-[11px] text-muted">{viewer.title || 'Member · J&J'}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="secondary" icon={<ImagePlus className="h-3 w-3" />} onClick={() => avatarInput.current?.click()}>
                      Upload photo
                    </Button>
                    {viewer.avatarUrl && (
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Trash2 className="h-3 w-3" />}
                        onClick={() => void actions?.updateProfile(viewer, { avatarUrl: null })}
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  <p className="mt-2 text-[9px] text-muted">Images are resized to 320px and stored privately.</p>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <Field label="Display name" htmlFor="settings-name">
                  <Input id="settings-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={60} />
                </Field>
                <Field label="Title" htmlFor="settings-title" optional>
                  <Input id="settings-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} placeholder="Design & Frontend" />
                </Field>
                <Field label="GitHub username" htmlFor="settings-github" optional>
                  <Input id="settings-github" value={githubUsername} onChange={(event) => setGithubUsername(event.target.value)} placeholder="octocat" />
                </Field>
                <Field label="Public email" htmlFor="settings-email">
                  <Input id="settings-email" value={viewer.email} readOnly className="opacity-60" />
                </Field>
              </div>
              <Field label="Short bio" htmlFor="settings-bio" className="mt-4" hint={`${bio.length}/280`} optional>
                <Textarea
                  id="settings-bio"
                  value={bio}
                  onChange={(event) => setBio(event.target.value.slice(0, 280))}
                  rows={3}
                  placeholder="A sentence about how you work."
                />
              </Field>

              {profileError && (
                <div className="mt-4 flex items-start gap-2 rounded-[11px] border border-danger/25 bg-danger/[0.08] px-3 py-2.5 text-[11.5px] text-danger">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {profileError}
                </div>
              )}

              <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4">
                <p className="text-[9.5px] text-muted">Last seen {viewer.lastSeenAt ? relativeTime(viewer.lastSeenAt) : '—'}</p>
                <Button variant="primary" onClick={() => void saveProfile()} loading={profileSaving}>
                  Save profile
                </Button>
              </div>
            </div>
          )}

          {section === 'workspace' && (
            <>
              <div className="rounded-card glass p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[13px] font-semibold text-ink">The workspace</h2>
                    <p className="mt-0.5 text-[10.5px] text-muted">A name, a line, and the two of you.</p>
                  </div>
                  <Badge tone="accent">{data.members.length} / 2 members</Badge>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Workspace name" htmlFor="workspace-name">
                    <Input id="workspace-name" value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} maxLength={60} />
                  </Field>
                  <Field label="Tagline" htmlFor="workspace-tagline" hint={`${tagline.length}/120`}>
                    <Input id="workspace-tagline" value={tagline} onChange={(event) => setTagline(event.target.value.slice(0, 120))} />
                  </Field>
                </div>
                <div className="mt-4 flex justify-end border-t border-white/[0.06] pt-4">
                  <Button
                    variant="primary"
                    loading={workspaceSaving}
                    onClick={async () => {
                      if (!actions) return
                      setWorkspaceSaving(true)
                      try {
                        await actions.updateWorkspace({ name: workspaceName, tagline })
                        toast.success('Workspace updated')
                      } catch (err) {
                        toast.error(err instanceof Error ? err.message : 'Could not update the workspace.')
                      } finally {
                        setWorkspaceSaving(false)
                      }
                    }}
                  >
                    Save workspace
                  </Button>
                </div>
              </div>

              <div className="rounded-card glass p-5">
                <h2 className="text-[13px] font-semibold text-ink">Members</h2>
                <p className="mt-0.5 text-[10.5px] text-muted">J&J is built for exactly two people. No more, no less.</p>
                <div className="mt-4 space-y-2">
                  {data.profiles.map((profile) => {
                    const member = data.members.find((entry) => entry.userId === profile.id)
                    return (
                      <div key={profile.id} className="flex items-center gap-3 rounded-[12px] border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                        <Avatar profile={profile} size={34} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11.5px] font-medium text-ink">
                            {profile.displayName}{profile.id === viewer.id ? ' (you)' : ''}
                          </p>
                          <p className="truncate text-[9.5px] text-muted">{profile.email}</p>
                        </div>
                        <Badge tone={member?.role === 'owner' ? 'accent' : 'muted'}>{member?.role ?? 'member'}</Badge>
                      </div>
                    )
                  })}
                </div>

                <div className="mt-5 border-t border-white/[0.06] pt-4">
                  <h3 className="text-[11.5px] font-semibold text-ink">Invite the second account</h3>
                  <p className="mt-0.5 text-[10px] text-muted">
                    {mode === 'demo'
                      ? 'Demo members already exist. Real invitation tokens require the Supabase backend.'
                      : 'Create a single-use token, then send the join link to your partner. No public registration exists.'}
                  </p>
                  <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                    <Input
                      value={inviteEmail}
                      onChange={(event) => setInviteEmail(event.target.value)}
                      placeholder="partner@example.com"
                      type="email"
                      disabled={mode === 'demo'}
                      className="h-9 flex-1 text-[11.5px]"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => void createInvite()}
                      loading={inviteSaving}
                      disabled={mode === 'demo' || !inviteEmail.trim()}
                    >
                      Create invitation
                    </Button>
                  </div>

                  {inviteLink && (
                    <div className="mt-3 rounded-[11px] border border-success/20 bg-success/[0.05] p-3">
                      <p className="flex items-center gap-1.5 text-[10px] font-medium text-success"><CheckCircle2 className="h-3 w-3" /> Invitation ready</p>
                      <div className="mt-2 flex items-center gap-2">
                        <code className="scroll-thin flex-1 overflow-x-auto whitespace-nowrap rounded-md border border-white/[0.07] bg-black/25 px-2 py-1.5 font-mono text-[9.5px] text-sub">
                          {inviteLink}
                        </code>
                        <IconButton label="Copy invitation link" onClick={() => void copyLink(inviteLink)}>
                          <Copy className="h-3.5 w-3.5" />
                        </IconButton>
                      </div>
                    </div>
                  )}

                  {activeInvitations.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      {activeInvitations.map((invitation) => {
                        const link = `${window.location.origin}/join?token=${invitation.token}`
                        return (
                          <div key={invitation.id} className="flex items-center gap-2 rounded-[10px] border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                            <span className="min-w-0 flex-1 truncate text-[10.5px] text-sub">{invitation.email}</span>
                            <span className="text-[9px] text-muted">{relativeTime(invitation.createdAt)}</span>
                            <button onClick={() => void copyLink(link)} className="text-muted hover:text-ink" aria-label="Copy link">
                              <Copy className="h-3 w-3" />
                            </button>
                            <button onClick={() => setRevoking(invitation)} className="text-muted hover:text-danger" aria-label="Revoke invitation">
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {section === 'appearance' && (
            <div className="rounded-card glass p-5">
              <h2 className="text-[13px] font-semibold text-ink">Appearance</h2>
              <p className="mt-0.5 text-[10.5px] text-muted">Small calibrations. The light stays the same.</p>

              <div className="mt-5">
                <p className="text-[11.5px] font-medium text-sub">Accent</p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(Object.keys(ACCENTS) as (keyof typeof ACCENTS)[]).map((name) => (
                    <button
                      key={name}
                      onClick={() => {
                        previewAccent(name)
                        void updatePreference({
                          ...preferences!,
                          appearance: { ...preferences!.appearance, accent: name },
                        })
                      }}
                      className={cn(
                        'flex items-center gap-2 rounded-[11px] border px-3 py-2.5 transition-all',
                        accent === name ? 'border-white/[0.2] bg-white/[0.06]' : 'border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.04]',
                      )}
                    >
                      <span className="h-3.5 w-3.5 rounded-full" style={{ background: ACCENTS[name].primary }} />
                      <span className="text-[10.5px] capitalize text-sub">{name}</span>
                      {accent === name && <Check className="ml-auto h-3 w-3 text-ink" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <p className="text-[11.5px] font-medium text-sub">Density</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(['comfortable', 'compact'] as const).map((option) => (
                    <button
                      key={option}
                      onClick={() =>
                        void updatePreference({
                          ...preferences!,
                          appearance: { ...preferences!.appearance, density: option },
                        })
                      }
                      className={cn(
                        'rounded-[11px] border px-3 py-2.5 text-left transition-all',
                        density === option ? 'border-white/[0.2] bg-white/[0.06]' : 'border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.04]',
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-[11px] font-medium text-ink">
                        <Monitor className="h-3 w-3" /> {option === 'comfortable' ? 'Comfortable' : 'Compact'}
                      </span>
                      <span className="mt-0.5 block text-[9px] text-muted">
                        {option === 'comfortable' ? 'More breathing room.' : 'More content per screen.'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between rounded-[12px] border border-white/[0.07] bg-white/[0.025] px-4 py-3">
                <div>
                  <p className="text-[11.5px] font-medium text-ink">Reduce motion</p>
                  <p className="mt-0.5 text-[9.5px] text-muted">Turns off entrance and hover animations.</p>
                </div>
                <Switch
                  checked={reduceMotion}
                  onChange={(value) =>
                    void updatePreference({
                      ...preferences!,
                      appearance: { ...preferences!.appearance, reduceMotion: value },
                    })
                  }
                  label="Reduce motion"
                />
              </div>

              <div className="mt-5 rounded-[12px] border border-white/[0.06] bg-black/20 p-4">
                <div className="flex items-center justify-between text-[10px] text-muted">
                  <span>Brand palette</span>
                  <span className="capitalize">{accent}</span>
                </div>
                <div className="mt-2.5 flex gap-1.5">
                  {['#08090D', '#101117', '#9B87F5', '#7EA7FF', '#63D9A2', '#F2C879', '#FF737D'].map((color) => (
                    <span key={color} className="h-6 flex-1 rounded-[6px] border border-white/[0.08]" style={{ background: color }} />
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === 'notifications' && (
            <div className="rounded-card glass p-5">
              <h2 className="text-[13px] font-semibold text-ink">Notifications</h2>
              <p className="mt-0.5 text-[10.5px] text-muted">Choose what deserves your attention. Nothing is sent outside J&J.</p>
              <div className="mt-4 divide-y divide-white/[0.05]">
                {NOTIFICATION_LABELS.map((entry) => (
                  <div key={entry.key} className="flex items-center justify-between gap-4 py-3 first:pt-0">
                    <div>
                      <p className="text-[11.5px] font-medium text-ink">{entry.label}</p>
                      <p className="mt-0.5 text-[9.5px] leading-4 text-muted">{entry.description}</p>
                    </div>
                    <Switch
                      checked={preferences!.notifications[entry.key]}
                      onChange={(value) =>
                        void updatePreference({
                          ...preferences!,
                          notifications: { ...preferences!.notifications, [entry.key]: value },
                        })
                      }
                      label={entry.label}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-[11px] border border-white/[0.06] bg-white/[0.025] p-3 text-[9.5px] leading-4 text-muted">
                Notifications appear in the top bar and are stored in the workspace. They never leave your two accounts.
              </div>
            </div>
          )}

          {section === 'github' && (
            <div className="rounded-card glass p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-[13px] font-semibold text-ink">GitHub accounts</h2>
                  <p className="mt-0.5 text-[10.5px] text-muted">Tokens are stored server-side and never exposed to the browser.</p>
                </div>
                <Github className="h-4 w-4 text-muted" />
              </div>

              {data.connections.length === 0 ? (
                <div className="mt-4 rounded-[12px] border border-dashed border-white/[0.1] p-5 text-center">
                  <Github className="mx-auto h-5 w-5 text-muted" />
                  <p className="mt-2 text-[11.5px] font-medium text-ink">No account connected.</p>
                  <p className="mx-auto mt-1 max-w-[380px] text-[10px] leading-4 text-muted">
                    {mode === 'demo'
                      ? 'GitHub requires the Supabase backend and the github edge function.'
                      : 'Connect a GitHub account to browse repositories and link them to projects.'}
                  </p>
                  <Button size="sm" variant="secondary" className="mt-3" onClick={() => (window.location.href = '/github')} icon={<Github className="h-3 w-3" />}>
                    Open GitHub integration
                  </Button>
                </div>
              ) : (
                <div className="mt-4 space-y-2">
                  {data.connections.map((connection) => {
                    const profile = profileById(connection.userId)
                    return (
                      <div key={connection.id} className="flex items-center gap-3 rounded-[12px] border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                        <Avatar src={connection.avatarUrl} name={connection.githubUsername} size={32} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11.5px] font-medium text-ink">@{connection.githubUsername}</p>
                          <p className="truncate text-[9.5px] text-muted">
                            {profile ? `${profile.displayName} · ` : ''}{connection.scopes.join(', ') || 'default scopes'}
                          </p>
                        </div>
                        <Badge tone="success" dot>Active</Badge>
                      </div>
                    )
                  })}
                  <Link to="/github" className="mt-2 inline-flex items-center gap-1 text-[10.5px] text-sub hover:text-ink">
                    Manage repositories →
                  </Link>
                </div>
              )}
            </div>
          )}

          {section === 'account' && (
            <>
              <div className="rounded-card glass p-5">
                <h2 className="text-[13px] font-semibold text-ink">Account</h2>
                <p className="mt-0.5 text-[10.5px] text-muted">Private by design. Only two accounts exist in this workspace.</p>
                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center justify-between rounded-[11px] border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Signed in as</p>
                      <p className="mt-0.5 text-[11.5px] text-ink">{user?.email ?? viewer.email}</p>
                    </div>
                    <Badge tone="muted">{mode}</Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-[11px] border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Workspace</p>
                      <p className="mt-0.5 text-[11.5px] text-ink">{data.workspace.name}</p>
                    </div>
                    <span className="text-[9.5px] text-muted">2 seats</span>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
                  <Button variant="secondary" icon={<LogOut className="h-3.5 w-3.5" />} onClick={() => setSignOutOpen(true)}>
                    Sign out
                  </Button>
                  {mode === 'cloud' && (
                    <Link to="/reset-password">
                      <Button variant="ghost" icon={<KeyRound className="h-3.5 w-3.5" />}>Change password</Button>
                    </Link>
                  )}
                </div>
              </div>

              {mode === 'demo' && (
                <div className="rounded-card border border-warning/20 bg-warning/[0.04] p-5">
                  <div className="flex items-start gap-3">
                    <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                    <div>
                      <h2 className="text-[12.5px] font-semibold text-ink">Local demo data</h2>
                      <p className="mt-1 max-w-[560px] text-[10.5px] leading-5 text-sub">
                        Everything in demo mode lives in this browser. Resetting restores the original seeded workspace and
                        clears any local changes.
                      </p>
                      <Button size="sm" variant="danger" className="mt-3" icon={<Trash2 className="h-3 w-3" />} onClick={() => setResetOpen(true)}>
                        Reset demo data
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-card glass p-5">
                <h2 className="text-[12.5px] font-semibold text-ink">Privacy</h2>
                <ul className="mt-2.5 space-y-2 text-[10px] leading-4 text-muted">
                  <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" /> Row Level Security restricts every row to the two workspace members.</li>
                  <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" /> Service-role keys stay on the server; they are never bundled into this app.</li>
                  <li className="flex gap-2"><ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" /> Files are stored in private buckets with signed, short-lived URLs.</li>
                </ul>
              </div>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
        title="Sign out of J&J?"
        description="Your workspace stays exactly as you left it."
        confirmLabel="Sign out"
        onConfirm={async () => {
          setSignOutOpen(false)
          await signOut()
        }}
      />

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset all local demo data?"
        description="This cannot be undone. Messages, tasks, projects and files you created in the demo will be cleared."
        confirmLabel="Reset demo"
        onConfirm={async () => {
          remove('jj.demo.workspace.v1')
          remove('jj.demo.session.v1')
          window.location.href = '/login'
        }}
      />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-[9px] text-muted">
        <span className="flex items-center gap-1.5"><Sparkles className="h-2.5 w-2.5" /> J&J · Two minds. One workspace.</span>
        <span className="flex items-center gap-1.5"><CheckCircle2 className="h-2.5 w-2.5 text-success" /> Private invitation-only build</span>
      </div>
    </div>
  )
}
