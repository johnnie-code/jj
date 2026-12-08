import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  Clock3,
  FolderKanban,
  Github,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, IconButton } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { AvatarStack } from '@/components/ui/Avatar'
import { Menu, MenuItem, MenuSeparator } from '@/components/ui/Menu'
import { Progress, Segmented } from '@/components/ui/Controls'
import { Input } from '@/components/ui/Field'
import { EmptyState } from '@/components/ui/EmptyState'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { ProjectFormModal } from '@/components/projects/ProjectFormModal'
import { useWorkspace } from '@/features/workspace/WorkspaceProvider'
import { useActions } from '@/features/workspace/useActions'
import { useToast } from '@/components/ui/Toast'
import { PROJECT_STATUS_LABEL, PROJECT_STATUS_TONE } from '@/lib/constants'
import { cn, relativeTime } from '@/lib/utils'
import type { Profile, Project } from '@/types/models'

type Filter = 'all' | 'active' | 'planning' | 'completed' | 'archived'

export default function ProjectsPage() {
  const { data, viewer, partner } = useWorkspace()
  const actions = useActions()
  const toast = useToast()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Project | null>(null)
  const [deleting, setDeleting] = useState<Project | null>(null)
  const [deletingLoading, setDeletingLoading] = useState(false)

  const showForm = params.get('new') === '1' || Boolean(editing)

  const projects = useMemo(() => {
    const all = data?.projects ?? []
    const filtered = all.filter((project) => {
      if (filter === 'archived') return project.archived
      if (project.archived) return false
      if (filter === 'active') return project.status === 'in_progress' || project.status === 'on_hold'
      if (filter === 'planning') return project.status === 'planning'
      if (filter === 'completed') return project.status === 'completed'
      return true
    })
    if (!query.trim()) return filtered
    const q = query.toLowerCase()
    return filtered.filter((project) => project.name.toLowerCase().includes(q) || project.description.toLowerCase().includes(q))
  }, [data?.projects, filter, query])

  const closeForm = () => {
    setEditing(null)
    if (params.get('new') === '1') {
      params.delete('new')
      setParams(params, { replace: true })
    }
  }

  const archivedCount = (data?.projects ?? []).filter((p) => p.archived).length

  return (
    <div>
      <PageHeader
        eyebrow="Projects"
        title="What you are building together."
        description="Every project is its own small room: tasks, notes, files, discussions and the repository that holds it together."
        actions={
          <Button variant="primary" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setParams({ new: '1' })}>
            New project
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <Segmented
          value={filter}
          onChange={setFilter}
          layoutId="projects-filter"
          options={[
            { value: 'all', label: 'All', count: (data?.projects ?? []).filter((p) => !p.archived).length },
            { value: 'active', label: 'Active' },
            { value: 'planning', label: 'Planning' },
            { value: 'completed', label: 'Completed' },
            ...(archivedCount ? [{ value: 'archived' as Filter, label: 'Archived', count: archivedCount }] : []),
          ]}
        />
        <div className="relative w-full sm:w-[240px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search projects"
            className="h-9 pl-8.5 text-[12px]"
          />
        </div>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title={filter === 'archived' ? 'Nothing archived yet.' : query ? 'No projects match that search.' : 'Nothing here yet. Build something together.'}
          description={
            filter === 'archived'
              ? 'Finished work you want out of the way will live here.'
              : 'Start with a name and one sentence about what it is. The rest will follow.'
          }
          action={
            filter !== 'archived' && (
              <Button variant="primary" size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setParams({ new: '1' })}>
                Create a project
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((project, index) => {
            const tasks = (data?.tasks ?? []).filter((task) => task.projectId === project.id)
            const done = tasks.filter((task) => task.status === 'done').length
            const milestones = (data?.milestones ?? []).filter((milestone) => milestone.projectId === project.id)
            const doneMilestones = milestones.filter((milestone) => milestone.completed).length
            const isEditingThis = editing?.id === project.id

            return (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.24), ease: [0.22, 1, 0.36, 1] }}
                onClick={() => navigate(`/projects/${project.id}`)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') navigate(`/projects/${project.id}`)
                }}
                role="button"
                tabIndex={0}
                className={cn(
                  'group relative cursor-pointer overflow-hidden rounded-card glass p-4 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-white/[0.14] hover:shadow-lift',
                  project.archived && 'opacity-65',
                )}
              >
                <span
                  className="absolute inset-x-0 top-0 h-[2px] opacity-70"
                  style={{ background: `linear-gradient(90deg, transparent, ${project.color}, transparent)` }}
                />
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] text-[13px] font-semibold"
                      style={{ background: `${project.color}1F`, border: `1px solid ${project.color}3D`, color: project.color }}
                    >
                      {project.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-[13px] font-medium text-ink">{project.name}</h3>
                      <div className="mt-1 flex items-center gap-1.5">
                        <Badge tone={PROJECT_STATUS_TONE[project.status]} dot>
                          {PROJECT_STATUS_LABEL[project.status]}
                        </Badge>
                        {project.archived && <Badge tone="muted">Archived</Badge>}
                      </div>
                    </div>
                  </div>
                  <div onClick={(event) => event.stopPropagation()} className="-mr-1 -mt-1">
                    <Menu
                      width={190}
                      trigger={({ toggle }) => (
                        <IconButton label="Project actions" onClick={toggle} className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </IconButton>
                      )}
                    >
                      <MenuItem icon={<ArrowUpRight className="h-3.5 w-3.5" />} onClick={() => navigate(`/projects/${project.id}`)}>
                        Open project
                      </MenuItem>
                      <MenuItem
                        icon={<Pencil className="h-3.5 w-3.5" />}
                        onClick={() => {
                          if (!isEditingThis) setEditing(project)
                        }}
                      >
                        Edit project
                      </MenuItem>
                      <MenuItem
                        icon={project.archived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
                        onClick={() => {
                          void actions?.archiveProject(project, !project.archived).then(() =>
                            toast.success(project.archived ? 'Project restored' : 'Project archived'),
                          )
                        }}
                      >
                        {project.archived ? 'Restore' : 'Archive'}
                      </MenuItem>
                      <MenuSeparator />
                      <MenuItem danger icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDeleting(project)}>
                        Delete project
                      </MenuItem>
                    </Menu>
                  </div>
                </div>

                <p className="mt-3 line-clamp-2 min-h-[32px] text-[11px] leading-4 text-sub">
                  {project.description || 'No description yet.'}
                </p>

                <div className="mt-3.5 flex items-center justify-between text-[9.5px] text-muted">
                  <span>{done}/{tasks.length} tasks</span>
                  <span>{doneMilestones}/{milestones.length} milestones</span>
                  <span>{project.progress}%</span>
                </div>
                <Progress value={project.progress} className="mt-1.5" height={4} tone={project.status === 'completed' ? 'success' : 'accent'} />

                <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5">
                  <AvatarStack profiles={[viewer, partner].filter(Boolean) as Profile[]} size={20} />
                  <div className="flex items-center gap-2 text-[9.5px] text-muted">
                    {project.repoFullName && (
                      <span className="flex items-center gap-1">
                        <Github className="h-2.5 w-2.5" />
                        {project.repoFullName.split('/')[1]}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Clock3 className="h-2.5 w-2.5" />
                      {relativeTime(project.updatedAt)}
                    </span>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      <ProjectFormModal open={showForm} onClose={closeForm} project={editing} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={deleting ? `Delete “${deleting.name}”?` : 'Delete project?'}
        description="The project, its milestones, notes and discussions are removed. Linked tasks and files stay in the workspace, unlinked."
        confirmLabel="Delete project"
        loading={deletingLoading}
        onConfirm={async () => {
          if (!actions || !deleting) return
          setDeletingLoading(true)
          try {
            await actions.deleteProject(deleting)
            toast.success('Project deleted')
            setDeleting(null)
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Could not delete the project.')
          } finally {
            setDeletingLoading(false)
          }
        }}
      />
    </div>
  )
}
