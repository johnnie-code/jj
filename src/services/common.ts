import { adapter } from '@/data'
import type { NotificationType, Profile } from '@/types/models'
import { uid } from '@/lib/utils'

export interface ActorContext {
  workspaceId: string
  userId: string
  actorName: string
  conversationId: string | null
  partner: Profile | null
}

export interface ActionContext extends ActorContext {
  refresh: (silent?: boolean) => Promise<void>
}

export async function logActivity(
  ctx: ActorContext,
  input: {
    type: string
    entityType: string
    entityId?: string | null
    summary: string
    metadata?: Record<string, unknown>
  },
) {
  await adapter.insert('activity', {
    id: uid('act'),
    workspaceId: ctx.workspaceId,
    actorId: ctx.userId,
    type: input.type,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    summary: input.summary,
    metadata: input.metadata ?? {},
    createdAt: new Date().toISOString(),
  })
}

interface NotifyInput {
  type: NotificationType
  title: string
  body: string
  entityType?: string
  entityId?: string | null
  /** Users to skip. The acting user is always skipped. */
  skipUserIds?: string[]
}

/**
 * Creates a notification for the partner only (never the acting user) and
 * respects the partner's per-category preferences.
 */
export async function notifyPartner(ctx: ActorContext, input: NotifyInput) {
  const partner = ctx.partner
  if (!partner || partner.id === ctx.userId) return
  if (input.skipUserIds?.includes(partner.id)) return

  const preferenceKey = preferenceKeyFor(input.type)
  if (preferenceKey && partner.preferences?.notifications) {
    const enabled = partner.preferences.notifications[preferenceKey]
    if (enabled === false) return
  }

  await adapter.insert('notifications', {
    id: uid('ntf'),
    workspaceId: ctx.workspaceId,
    userId: partner.id,
    type: input.type,
    title: input.title,
    body: input.body,
    entityType: input.entityType ?? null,
    entityId: input.entityId ?? null,
    readAt: null,
    createdAt: new Date().toISOString(),
  })
}

function preferenceKeyFor(type: NotificationType): keyof Profile['preferences']['notifications'] | null {
  switch (type) {
    case 'message':
      return 'messages'
    case 'project_updated':
    case 'snippet':
      return 'projects'
    case 'task_assigned':
    case 'task_completed':
      return 'tasks'
    case 'file_shared':
      return 'files'
    case 'github':
      return 'github'
    case 'calendar':
      return 'calendar'
    default:
      return null
  }
}
