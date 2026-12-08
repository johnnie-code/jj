import { adapter } from '@/data'
import type { CalendarEvent, CodeSnippet, Milestone, Note, Project, ProjectStatus } from '@/types/models'
import { uid } from '@/lib/utils'
import { logActivity, notifyPartner, type ActionContext } from './common'

/* ------------------------------- Projects -------------------------------- */

export interface ProjectInput {
  name: string
  description: string
  status: ProjectStatus
  repoFullName: string | null
  color: string
  progress: number
}

export async function createProject(ctx: ActionContext, input: ProjectInput) {
  const name = input.name.trim()
  if (!name) throw new Error('A project needs a name.')
  if (name.length > 80) throw new Error('Project names are limited to 80 characters.')
  const now = new Date().toISOString()
  const project = (await adapter.insert('projects', {
    id: uid('prj'),
    workspaceId: ctx.workspaceId,
    name,
    description: input.description.trim(),
    status: input.status,
    repoFullName: input.repoFullName || null,
    color: input.color,
    progress: Math.min(100, Math.max(0, Math.round(input.progress))),
    archived: false,
    createdBy: ctx.userId,
    createdAt: now,
    updatedAt: now,
  })) as unknown as Project

  await logActivity(ctx, {
    type: 'project',
    entityType: 'project',
    entityId: project.id,
    summary: 'created a project',
    metadata: { name },
  })
  await notifyPartner(ctx, {
    type: 'project_updated',
    title: 'New project',
    body: name,
    entityType: 'project',
    entityId: project.id,
  })
  await ctx.refresh(true)
  return project
}

export async function updateProject(ctx: ActionContext, project: Project, patch: Partial<ProjectInput> & { archived?: boolean }) {
  if (patch.name !== undefined && !patch.name.trim()) throw new Error('A project needs a name.')
  const clean: Record<string, unknown> = { ...patch }
  if (patch.name) clean.name = patch.name.trim()
  if (patch.description !== undefined) clean.description = patch.description.trim()
  if (patch.progress !== undefined) clean.progress = Math.min(100, Math.max(0, Math.round(patch.progress)))
  if (patch.repoFullName !== undefined) clean.repoFullName = patch.repoFullName || null
  clean.updatedAt = new Date().toISOString()
  await adapter.update('projects', project.id, clean)
  await ctx.refresh(true)
}

export async function archiveProject(ctx: ActionContext, project: Project, archived: boolean) {
  await adapter.update('projects', project.id, { archived, updatedAt: new Date().toISOString() })
  await logActivity(ctx, {
    type: 'project',
    entityType: 'project',
    entityId: project.id,
    summary: archived ? 'archived a project' : 'restored a project',
    metadata: { name: project.name },
  })
  await ctx.refresh(true)
}

export async function deleteProject(ctx: ActionContext, project: Project) {
  await adapter.remove('projects', project.id)
  await logActivity(ctx, {
    type: 'project',
    entityType: 'project',
    entityId: null,
    summary: 'deleted a project',
    metadata: { name: project.name },
  })
  await ctx.refresh(true)
}

export async function addMilestone(
  ctx: ActionContext,
  project: Project,
  input: { title: string; dueDate: string | null },
) {
  const title = input.title.trim()
  if (!title) throw new Error('A milestone needs a title.')
  const milestone = (await adapter.insert('milestones', {
    id: uid('ms'),
    projectId: project.id,
    workspaceId: ctx.workspaceId,
    title,
    dueDate: input.dueDate,
    completed: false,
    createdAt: new Date().toISOString(),
  })) as unknown as Milestone
  await notifyPartner(ctx, {
    type: 'project_updated',
    title: `${project.name} updated`,
    body: `New milestone: ${title}`,
    entityType: 'project',
    entityId: project.id,
  })
  await ctx.refresh(true)
  return milestone
}

export async function toggleMilestone(ctx: ActionContext, project: Project, milestone: Milestone) {
  await adapter.update('milestones', milestone.id, { completed: !milestone.completed })
  await logActivity(ctx, {
    type: 'project',
    entityType: 'project',
    entityId: project.id,
    summary: milestone.completed ? 'reopened a milestone' : 'completed a milestone',
    metadata: { title: milestone.title },
  })
  if (!milestone.completed) {
    await notifyPartner(ctx, {
      type: 'project_updated',
      title: `${project.name} updated`,
      body: `Milestone completed: ${milestone.title}`,
      entityType: 'project',
      entityId: project.id,
    })
  }
  await ctx.refresh(true)
}

export async function deleteMilestone(ctx: ActionContext, milestoneId: string) {
  await adapter.remove('milestones', milestoneId)
  await ctx.refresh(true)
}

/* --------------------------------- Notes --------------------------------- */

export async function saveNote(
  ctx: ActionContext,
  input: { id?: string; projectId: string | null; title: string; body: string },
) {
  const title = input.title.trim()
  if (!title) throw new Error('A note needs a title.')
  const now = new Date().toISOString()
  if (input.id) {
    await adapter.update('notes', input.id, { title, body: input.body, updatedAt: now })
  } else {
    await adapter.insert('notes', {
      id: uid('note'),
      workspaceId: ctx.workspaceId,
      projectId: input.projectId,
      title,
      body: input.body,
      createdBy: ctx.userId,
      createdAt: now,
      updatedAt: now,
    })
    await notifyPartner(ctx, {
      type: 'project_updated',
      title: 'New note',
      body: title,
      entityType: 'note',
      entityId: null,
    })
  }
  await ctx.refresh(true)
}

export async function deleteNote(ctx: ActionContext, noteId: string) {
  await adapter.remove('notes', noteId)
  await ctx.refresh(true)
}

/* ---------------------------- Discussions -------------------------------- */

export async function addProjectComment(ctx: ActionContext, project: Project, body: string) {
  const trimmed = body.trim()
  if (!trimmed) throw new Error('Write something first.')
  if (trimmed.length > 2000) throw new Error('Comments are limited to 2000 characters.')
  const comment = (await adapter.insert('comments', {
    id: uid('cmt'),
    workspaceId: ctx.workspaceId,
    projectId: project.id,
    authorId: ctx.userId,
    body: trimmed,
    createdAt: new Date().toISOString(),
  })) as unknown as { id: string }
  await notifyPartner(ctx, {
    type: 'project_updated',
    title: `New discussion in ${project.name}`,
    body: trimmed.slice(0, 140),
    entityType: 'project',
    entityId: project.id,
  })
  await ctx.refresh(true)
  return comment
}

export async function deleteProjectComment(ctx: ActionContext, commentId: string) {
  await adapter.remove('comments', commentId)
  await ctx.refresh(true)
}

/* --------------------------------- Studio -------------------------------- */

export async function saveSnippet(
  ctx: ActionContext,
  input: { id?: string; title: string; description: string; language: string; code: string; projectId: string | null },
) {
  const title = input.title.trim()
  if (!title) throw new Error('A snippet needs a title.')
  if (!input.code.trim()) throw new Error('Nothing to save yet — write some code first.')
  const now = new Date().toISOString()
  if (input.id) {
    await adapter.update('snippets', input.id, {
      title,
      description: input.description.trim(),
      language: input.language,
      code: input.code,
      projectId: input.projectId,
      updatedBy: ctx.userId,
      updatedAt: now,
    })
    await logActivity(ctx, {
      type: 'snippet',
      entityType: 'snippet',
      entityId: input.id,
      summary: `updated ${title}`,
      metadata: { language: input.language },
    })
  } else {
    const snippet = (await adapter.insert('snippets', {
      id: uid('snip'),
      workspaceId: ctx.workspaceId,
      projectId: input.projectId,
      title,
      description: input.description.trim(),
      language: input.language,
      code: input.code,
      createdBy: ctx.userId,
      updatedBy: ctx.userId,
      createdAt: now,
      updatedAt: now,
    })) as unknown as CodeSnippet
    await logActivity(ctx, {
      type: 'snippet',
      entityType: 'snippet',
      entityId: snippet.id,
      summary: `created ${title}`,
      metadata: { language: input.language },
    })
    await notifyPartner(ctx, {
      type: 'snippet',
      title: 'New shared snippet',
      body: title,
      entityType: 'snippet',
      entityId: snippet.id,
    })
  }
  await ctx.refresh(true)
}

export async function deleteSnippet(ctx: ActionContext, snippetId: string) {
  await adapter.remove('snippets', snippetId)
  await ctx.refresh(true)
}

/* -------------------------------- Calendar -------------------------------- */

export async function saveEvent(
  ctx: ActionContext,
  input: {
    id?: string
    title: string
    description: string
    startAt: string
    endAt: string
    allDay: boolean
    location: string | null
    projectId: string | null
  },
) {
  const title = input.title.trim()
  if (!title) throw new Error('An event needs a title.')
  if (!input.startAt || !input.endAt) throw new Error('Choose a start and end time.')
  if (new Date(input.endAt).getTime() < new Date(input.startAt).getTime()) {
    throw new Error('The end time must be after the start time.')
  }
  const now = new Date().toISOString()
  if (input.id) {
    await adapter.update('events', input.id, {
      title,
      description: input.description.trim(),
      startAt: input.startAt,
      endAt: input.endAt,
      allDay: input.allDay,
      location: input.location,
      projectId: input.projectId,
      updatedAt: now,
    })
  } else {
    const event = (await adapter.insert('events', {
      id: uid('evt'),
      workspaceId: ctx.workspaceId,
      projectId: input.projectId,
      title,
      description: input.description.trim(),
      startAt: input.startAt,
      endAt: input.endAt,
      allDay: input.allDay,
      location: input.location,
      createdBy: ctx.userId,
      createdAt: now,
      updatedAt: now,
    })) as unknown as CalendarEvent
    await logActivity(ctx, {
      type: 'calendar',
      entityType: 'event',
      entityId: event.id,
      summary: 'scheduled an event',
      metadata: { title },
    })
    await notifyPartner(ctx, {
      type: 'calendar',
      title: title,
      body: new Date(input.startAt).toLocaleString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }),
      entityType: 'event',
      entityId: event.id,
    })
  }
  await ctx.refresh(true)
}

export async function deleteEvent(ctx: ActionContext, eventId: string) {
  await adapter.remove('events', eventId)
  await ctx.refresh(true)
}
