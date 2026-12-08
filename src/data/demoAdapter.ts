import type { CollectionName, WorkspaceData } from '@/types/models'
import type { DataAdapter, PresenceChannel, TypingChannel, UploadResult } from './adapter'
import { ConfigError } from './adapter'
import { createSeed } from './demoSeed'
import { del, get, set } from '@/lib/storage'
import { putBlob, getBlob, deleteBlob } from './demoBlobs'
import { uid } from '@/lib/utils'

const STATE_KEY = 'jj.demo.workspace.v1'
const CHANNEL = 'jj-demo-realtime'

type ArrayCollection = Exclude<CollectionName, 'workspaces' | 'conversations'>

const ARRAY_FIELDS: Record<ArrayCollection, keyof WorkspaceData> = {
  profiles: 'profiles',
  members: 'members',
  invitations: 'invitations',
  messages: 'messages',
  attachments: 'attachments',
  projects: 'projects',
  milestones: 'milestones',
  tasks: 'tasks',
  subtasks: 'subtasks',
  folders: 'folders',
  files: 'files',
  snippets: 'snippets',
  events: 'events',
  notifications: 'notifications',
  activity: 'activity',
  repositories: 'repositories',
  connections: 'connections',
  notes: 'notes',
  comments: 'comments',
}

function readState(): WorkspaceData {
  const stored = get<WorkspaceData>(STATE_KEY)
  if (stored && stored.workspace) return normalize(stored)
  const seed = createSeed()
  set(STATE_KEY, seed)
  return seed
}

function normalize(data: WorkspaceData): WorkspaceData {
  return {
    ...data,
    attachments: data.attachments ?? [],
    invitations: data.invitations ?? [],
    notes: data.notes ?? [],
    comments: data.comments ?? [],
    repositories: data.repositories ?? [],
    connections: data.connections ?? [],
  }
}

function writeState(data: WorkspaceData) {
  set(STATE_KEY, data)
}

/** Resolve IndexedDB-backed demo uploads into object URLs for previews. */
async function hydrateUrls(data: WorkspaceData): Promise<WorkspaceData> {
  const files = await Promise.all(
    data.files.map(async (file) => {
      if (file.storagePath.startsWith('demo://')) {
        const blob = await getBlob(file.storagePath)
        return { ...file, url: blob ? URL.createObjectURL(blob) : file.url }
      }
      return file
    }),
  )
  const attachments = await Promise.all(
    data.attachments.map(async (attachment) => {
      if (attachment.storagePath.startsWith('demo://')) {
        const blob = await getBlob(attachment.storagePath)
        return { ...attachment, url: blob ? URL.createObjectURL(blob) : attachment.url }
      }
      return attachment
    }),
  )
  return { ...data, files, attachments }
}

export class DemoAdapter implements DataAdapter {
  mode = 'demo' as const
  private channel: BroadcastChannel | null = null
  private listeners = new Set<() => void>()

  private broadcast(type: string, payload: Record<string, unknown> = {}) {
    if (typeof BroadcastChannel === 'undefined') return
    this.channel ??= new BroadcastChannel(CHANNEL)
    this.channel.postMessage({ type, ...payload })
  }

  private notify() {
    for (const listener of this.listeners) listener()
  }

  async load(_userId: string): Promise<WorkspaceData> {
    return hydrateUrls(readState())
  }

  async insert(collection: CollectionName, values: Record<string, unknown>) {
    const data = readState()
    const row = { ...values }
    if (!row.id) row.id = uid(collection.slice(0, 4))
    const now = new Date().toISOString()
    if (!row.createdAt) row.createdAt = now
    if (!row.updatedAt) row.updatedAt = now

    if (collection === 'workspaces') {
      throw new Error('A second workspace cannot be created in demo mode.')
    }
    if (collection === 'conversations') {
      if (!data.conversation) data.conversation = row as unknown as WorkspaceData['conversation']
      writeState(data)
      this.broadcast('changed', { collection })
      return row
    }

    const field = ARRAY_FIELDS[collection]
    const list = data[field] as unknown as Record<string, unknown>[]
    list.push(row)
    writeState(data)
    this.broadcast('changed', { collection })
    this.notify()
    return row
  }

  async update(collection: CollectionName, id: string, patch: Record<string, unknown>) {
    const data = readState()
    const next = { ...patch, updatedAt: patch.updatedAt ?? new Date().toISOString() }

    if (collection === 'workspaces') {
      data.workspace = { ...data.workspace, ...next } as WorkspaceData['workspace']
      writeState(data)
      this.broadcast('changed', { collection })
      this.notify()
      return data.workspace as unknown as Record<string, unknown>
    }
    if (collection === 'conversations') {
      if (data.conversation) data.conversation = { ...data.conversation, ...next }
      writeState(data)
      this.broadcast('changed', { collection })
      return data.conversation as unknown as Record<string, unknown>
    }

    const field = ARRAY_FIELDS[collection]
    const list = data[field] as unknown as Record<string, unknown>[]
    const index = list.findIndex((row) => row.id === id)
    if (index === -1) throw new Error(`${collection} record not found.`)
    list[index] = { ...list[index], ...next, id }
    writeState(data)
    this.broadcast('changed', { collection })
    this.notify()
    return list[index]
  }

  async remove(collection: CollectionName, id: string) {
    const data = readState()
    if (collection === 'workspaces' || collection === 'conversations') {
      throw new Error('This record cannot be deleted.')
    }
    const field = ARRAY_FIELDS[collection]
    const list = data[field] as unknown as Record<string, unknown>[]
    const index = list.findIndex((row) => row.id === id)
    if (index === -1) return

    // Mirror the database's ON DELETE behaviour.
    if (collection === 'projects') {
      data.tasks = data.tasks.map((t) => (t.projectId === id ? { ...t, projectId: null } : t))
      data.milestones = data.milestones.filter((m) => m.projectId !== id)
      data.files = data.files.map((f) => (f.projectId === id ? { ...f, projectId: null } : f))
      data.notes = data.notes.filter((n) => n.projectId !== id)
      data.comments = (data.comments ?? []).filter((c) => c.projectId !== id)
      data.events = data.events.map((e) => (e.projectId === id ? { ...e, projectId: null } : e))
    }
    if (collection === 'tasks') {
      data.subtasks = data.subtasks.filter((s) => s.taskId !== id)
    }
    if (collection === 'messages') {
      data.attachments = data.attachments.filter((a) => a.messageId !== id)
    }
    if (collection === 'files') {
      const file = data.files[index]
      if (file?.storagePath.startsWith('demo://')) void deleteBlob(file.storagePath)
    }

    list.splice(index, 1)
    writeState(data)
    this.broadcast('changed', { collection })
    this.notify()
  }

  async upload(workspaceId: string, file: File, prefix: string): Promise<UploadResult> {
    const path = `demo://${workspaceId}/${prefix}/${uid('f')}-${file.name.replace(/[^\w.\-]+/g, '_')}`
    await putBlob(path, file)
    return { path, url: URL.createObjectURL(file) }
  }

  async removeStorage(path: string) {
    if (path.startsWith('demo://')) await deleteBlob(path)
  }

  subscribe(_workspaceId: string, onChange: () => void) {
    this.listeners.add(onChange)
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel ??= new BroadcastChannel(CHANNEL)
      const handler = (event: MessageEvent) => {
        if (event.data?.type === 'changed') onChange()
      }
      this.channel.addEventListener('message', handler)
      return () => {
        this.listeners.delete(onChange)
        this.channel?.removeEventListener('message', handler)
      }
    }
    return () => this.listeners.delete(onChange)
  }

  subscribeTyping(_workspaceId: string, userId: string, onChange: (fromUserId: string) => void): TypingChannel {
    if (typeof BroadcastChannel === 'undefined') {
      return { send: () => undefined, close: () => undefined }
    }
    this.channel ??= new BroadcastChannel(CHANNEL)
    const handler = (event: MessageEvent) => {
      const data = event.data
      if (data?.type === 'typing' && data.userId !== userId) onChange(data.userId as string)
    }
    this.channel.addEventListener('message', handler)
    return {
      send: () => this.channel?.postMessage({ type: 'typing', userId, at: Date.now() }),
      close: () => this.channel?.removeEventListener('message', handler),
    }
  }

  subscribePresence(workspaceId: string, userId: string, onChange: (userId: string, online: boolean) => void): PresenceChannel {
    const data = readState()
    const partner = data.profiles.find((p) => p.id !== userId)
    if (partner) {
      const lastSeen = partner.lastSeenAt ? Date.parse(partner.lastSeenAt) : 0
      onChange(partner.id, Date.now() - lastSeen < 10 * 60_000)
    }

    const publish = () => {
      const current = readState()
      const me = current.profiles.find((p) => p.id === userId)
      if (me) {
        me.lastSeenAt = new Date().toISOString()
        writeState(current)
      }
    }
    publish()
    const timer = window.setInterval(publish, 30_000)
    void workspaceId
    return {
      touch: publish,
      close: () => window.clearInterval(timer),
    }
  }

  async invokeGithub<T>(): Promise<T> {
    throw new ConfigError(
      'GitHub integration needs a Supabase backend. Configure VITE_SUPABASE_URL and deploy the GitHub edge function.',
    )
  }
}
