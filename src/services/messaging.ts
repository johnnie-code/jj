import { adapter } from '@/data'
import type { Message } from '@/types/models'
import { uid } from '@/lib/utils'
import { MAX_MESSAGE_LENGTH, MAX_FILE_SIZE } from '@/lib/constants'
import { logActivity, notifyPartner, type ActionContext } from './common'

export async function sendMessage(
  ctx: ActionContext,
  input: { body: string; replyToId?: string | null; attachments?: File[] },
) {
  const body = input.body.trim()
  const attachments = input.attachments ?? []
  if (!body && attachments.length === 0) throw new Error('Write something to send.')
  if (body.length > MAX_MESSAGE_LENGTH) {
    throw new Error(`Messages are limited to ${MAX_MESSAGE_LENGTH} characters.`)
  }
  if (!ctx.conversationId) throw new Error('Conversation is not ready yet.')

  const now = new Date().toISOString()
  const message = (await adapter.insert('messages', {
    id: uid('msg'),
    conversationId: ctx.conversationId,
    workspaceId: ctx.workspaceId,
    senderId: ctx.userId,
    body,
    replyToId: input.replyToId ?? null,
    editedAt: null,
    deletedAt: null,
    readAt: null,
    createdAt: now,
  })) as unknown as Message

  for (const file of attachments) {
    if (file.size > MAX_FILE_SIZE) throw new Error(`${file.name} is larger than 25 MB.`)
    const uploaded = await adapter.upload(ctx.workspaceId, file, 'messages')
    await adapter.insert('attachments', {
      id: uid('att'),
      messageId: message.id,
      workspaceId: ctx.workspaceId,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type || 'application/octet-stream',
      storagePath: uploaded.path,
      url: uploaded.url,
      createdAt: now,
    })
  }

  await notifyPartner(ctx, {
    type: 'message',
    title: `${ctx.actorName} sent a message`,
    body: body ? body.slice(0, 140) : `${attachments.length} attachment${attachments.length === 1 ? '' : 's'}`,
    entityType: 'message',
    entityId: message.id,
  })
  await logActivity(ctx, {
    type: 'message',
    entityType: 'message',
    entityId: message.id,
    summary: 'sent a message',
    metadata: { preview: body.slice(0, 80) },
  })
  await ctx.refresh(true)
  return message
}

export async function editMessage(ctx: ActionContext, messageId: string, body: string) {
  const trimmed = body.trim()
  if (!trimmed) throw new Error('A message cannot be empty.')
  await adapter.update('messages', messageId, { body: trimmed, editedAt: new Date().toISOString() })
  await ctx.refresh(true)
}

export async function deleteMessage(ctx: ActionContext, messageId: string) {
  await adapter.update('messages', messageId, {
    body: '',
    deletedAt: new Date().toISOString(),
    readAt: new Date().toISOString(),
  })
  await ctx.refresh(true)
}

export async function markConversationRead(ctx: ActionContext, messages: Message[]) {
  const unread = messages.filter((m) => m.senderId !== ctx.userId && !m.readAt && !m.deletedAt).slice(-100)
  if (unread.length === 0) return
  const now = new Date().toISOString()
  await Promise.all(unread.map((m) => adapter.update('messages', m.id, { readAt: now })))
  await ctx.refresh(true)
}
