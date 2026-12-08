import { adapter } from '@/data'
import { get } from '@/lib/storage'
import { DEMO_WORKSPACE_ID } from '@/data/demoSeed'
import type { AppNotification, WorkspaceData } from '@/types/models'
import type { ActionContext } from './common'

export async function markNotificationRead(_ctx: ActionContext, notification: AppNotification) {
  if (notification.readAt) return
  await adapter.update('notifications', notification.id, { readAt: new Date().toISOString() })
}

export async function markAllNotificationsRead(ctx: ActionContext) {
  const now = new Date().toISOString()
  const workspaceId = ctx.workspaceId
  const data =
    adapter.mode === 'demo'
      ? (get<WorkspaceData>('jj.demo.workspace.v1') ?? null)
      : null
  const unread = (data?.notifications ?? []).filter(
    (n) => n.workspaceId === workspaceId && n.userId === ctx.userId && !n.readAt,
  )
  if (data) {
    await Promise.all(unread.map((n) => adapter.update('notifications', n.id, { readAt: now })))
  } else {
    // Cloud mode: the RLS policy keeps this scoped to the current user.
    const { supabase } = await import('@/lib/supabase')
    await supabase!
      .from('notifications')
      .update({ read_at: now })
      .eq('workspace_id', workspaceId)
      .eq('user_id', ctx.userId)
      .is('read_at', null)
  }
  await ctx.refresh(true)
}

export async function dismissNotification(_ctx: ActionContext, notificationId: string) {
  await adapter.remove('notifications', notificationId)
}

export const DEMO_WORKSPACE = DEMO_WORKSPACE_ID
