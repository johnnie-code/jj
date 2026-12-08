import { adapter } from '@/data'
import type { Folder, SharedFile } from '@/types/models'
import { uid } from '@/lib/utils'
import { ALLOWED_EXTENSIONS, ALLOWED_FILE_TYPES, MAX_FILE_SIZE } from '@/lib/constants'
import { logActivity, notifyPartner, type ActionContext } from './common'

function extensionOf(name: string) {
  return name.split('.').pop()?.toLowerCase() ?? ''
}

export function validateFile(file: File) {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`${file.name} is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is 25 MB.`)
  }
  const ext = extensionOf(file.name)
  const allowed = ALLOWED_FILE_TYPES.includes(file.type) || ALLOWED_EXTENSIONS.includes(ext)
  if (!allowed) {
    throw new Error(`${file.name} is not a supported file type.`)
  }
}

export async function uploadSharedFiles(
  ctx: ActionContext,
  input: { files: File[]; folderId: string | null; projectId: string | null },
) {
  if (input.files.length === 0) throw new Error('Choose at least one file.')
  for (const file of input.files) validateFile(file)

  const created: SharedFile[] = []
  for (const file of input.files) {
    const uploaded = await adapter.upload(ctx.workspaceId, file, 'files')
    const row = (await adapter.insert('files', {
      id: uid('file'),
      workspaceId: ctx.workspaceId,
      folderId: input.folderId,
      projectId: input.projectId,
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
      storagePath: uploaded.path,
      url: uploaded.url,
      uploadedBy: ctx.userId,
      createdAt: new Date().toISOString(),
    })) as unknown as SharedFile
    created.push(row)
  }

  await logActivity(ctx, {
    type: 'file',
    entityType: 'file',
    entityId: created[0]?.id ?? null,
    summary: created.length === 1 ? `uploaded ${created[0].name}` : `uploaded ${created.length} files`,
    metadata: { count: created.length },
  })
  await notifyPartner(ctx, {
    type: 'file_shared',
    title: created.length === 1 ? `${ctx.actorName} shared a file` : `${ctx.actorName} shared ${created.length} files`,
    body: created.map((f) => f.name).join(', ').slice(0, 160),
    entityType: 'file',
    entityId: created[0]?.id ?? null,
  })
  await ctx.refresh(true)
  return created
}

export async function createFolder(ctx: ActionContext, name: string, parentId: string | null) {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('A folder needs a name.')
  if (trimmed.length > 80) throw new Error('Folder names are limited to 80 characters.')
  const folder = (await adapter.insert('folders', {
    id: uid('fld'),
    workspaceId: ctx.workspaceId,
    name: trimmed,
    parentId,
    createdBy: ctx.userId,
    createdAt: new Date().toISOString(),
  })) as unknown as Folder
  await ctx.refresh(true)
  return folder
}

export async function renameFolder(ctx: ActionContext, folder: Folder, name: string) {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('A folder needs a name.')
  await adapter.update('folders', folder.id, { name: trimmed })
  await ctx.refresh(true)
}

export async function deleteFolder(
  ctx: ActionContext,
  folder: Folder,
  folders: Folder[],
  files: SharedFile[],
) {
  for (const child of folders.filter((f) => f.parentId === folder.id)) {
    await adapter.update('folders', child.id, { parentId: null })
  }
  for (const file of files.filter((f) => f.folderId === folder.id)) {
    await adapter.update('files', file.id, { folderId: null })
  }
  await adapter.remove('folders', folder.id)
  await ctx.refresh(true)
}

export async function renameFile(ctx: ActionContext, file: SharedFile, name: string) {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('A file needs a name.')
  await adapter.update('files', file.id, { name: trimmed })
  await ctx.refresh(true)
}

export async function moveFile(ctx: ActionContext, file: SharedFile, folderId: string | null) {
  await adapter.update('files', file.id, { folderId })
  await ctx.refresh(true)
}

export async function deleteFile(ctx: ActionContext, file: SharedFile) {
  await adapter.removeStorage(file.storagePath)
  await adapter.remove('files', file.id)
  await ctx.refresh(true)
}
