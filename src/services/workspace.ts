import { adapter } from '@/data'
import type { Invitation, Profile, UserPreferences, Workspace } from '@/types/models'
import { uid } from '@/lib/utils'
import type { ActionContext } from './common'
import { logActivity } from './common'

export async function updateProfile(
  ctx: ActionContext,
  profile: Profile,
  patch: Partial<Pick<Profile, 'displayName' | 'title' | 'bio' | 'avatarUrl' | 'accentColor' | 'preferences' | 'githubUsername'>>,
) {
  const clean: Record<string, unknown> = { ...patch, updatedAt: new Date().toISOString() }
  if (patch.displayName !== undefined) {
    const name = patch.displayName.trim()
    if (!name) throw new Error('Your name cannot be empty.')
    if (name.length > 60) throw new Error('Names are limited to 60 characters.')
    clean.displayName = name
  }
  if (patch.title !== undefined) clean.title = patch.title?.trim().slice(0, 80) || null
  if (patch.bio !== undefined) clean.bio = patch.bio?.trim().slice(0, 280) || null
  await adapter.update('profiles', profile.id, clean)
  await ctx.refresh(true)
}

export async function updatePreferences(ctx: ActionContext, profile: Profile, preferences: UserPreferences) {
  await adapter.update('profiles', profile.id, {
    preferences,
    updatedAt: new Date().toISOString(),
  })
  await ctx.refresh(true)
}

export async function updateWorkspace(ctx: ActionContext, workspace: Workspace, patch: { name?: string; tagline?: string }) {
  const clean: Record<string, unknown> = { updatedAt: new Date().toISOString() }
  if (patch.name !== undefined) {
    const name = patch.name.trim()
    if (!name) throw new Error('The workspace needs a name.')
    if (name.length > 60) throw new Error('Workspace names are limited to 60 characters.')
    clean.name = name
  }
  if (patch.tagline !== undefined) clean.tagline = patch.tagline.trim().slice(0, 120)
  await adapter.update('workspaces', workspace.id, clean)
  await ctx.refresh(true)
}

export async function createInvitation(ctx: ActionContext, email: string, invitations: Invitation[]) {
  const cleanEmail = email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Enter a valid email address.')
  }
  const existing = invitations.find(
    (invitation) => invitation.email.toLowerCase() === cleanEmail && invitation.status === 'pending',
  )
  if (existing) throw new Error('An invitation is already pending for this email.')

  const invitation = (await adapter.insert('invitations', {
    id: uid('inv'),
    workspaceId: ctx.workspaceId,
    email: cleanEmail,
    role: 'member',
    token: crypto.randomUUID().replace(/-/g, ''),
    invitedBy: ctx.userId,
    status: 'pending',
    createdAt: new Date().toISOString(),
    acceptedAt: null,
  })) as unknown as { token: string; id: string }

  await logActivity(ctx, {
    type: 'workspace',
    entityType: 'invitation',
    entityId: invitation.id,
    summary: 'invited a member',
    metadata: { email: cleanEmail },
  })
  await ctx.refresh(true)
  return invitation
}

export async function revokeInvitation(ctx: ActionContext, invitationId: string) {
  await adapter.update('invitations', invitationId, { status: 'revoked' })
  await ctx.refresh(true)
}
