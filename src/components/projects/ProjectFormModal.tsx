import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { useWorkspace } from '@/features/workspace/WorkspaceProvider'
import { useActions } from '@/features/workspace/useActions'
import { useToast } from '@/components/ui/Toast'
import { PROJECT_COLORS, PROJECT_STATUS_LABEL } from '@/lib/constants'
import type { Project, ProjectStatus } from '@/types/models'
import { cn } from '@/lib/utils'

export function ProjectFormModal({
  open,
  onClose,
  project,
}: {
  open: boolean
  onClose: () => void
  project?: Project | null
}) {
  const { data } = useWorkspace()
  const actions = useActions()
  const toast = useToast()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<ProjectStatus>('planning')
  const [repo, setRepo] = useState('')
  const [color, setColor] = useState(PROJECT_COLORS[0])
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(project?.name ?? '')
    setDescription(project?.description ?? '')
    setStatus(project?.status ?? 'planning')
    setRepo(project?.repoFullName ?? '')
    setColor(project?.color ?? PROJECT_COLORS[0])
    setProgress(project?.progress ?? 0)
    setError(null)
  }, [open, project])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!actions) return
    setError(null)
    setLoading(true)
    try {
      const payload = {
        name,
        description,
        status,
        repoFullName: repo.trim() || null,
        color,
        progress,
      }
      if (project) {
        await actions.updateProject(project, payload)
        toast.success('Project updated', name)
      } else {
        await actions.createProject(payload)
        toast.success('Project created', name)
      }
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the project.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={project ? 'Edit project' : 'New project'}
      description={
        project
          ? 'Adjust the shape of this shared project.'
          : 'A name, a sentence, and a direction. You can refine everything later.'
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="project-form" loading={loading}>
            {project ? 'Save changes' : 'Create project'}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={submit} className="space-y-4">
        <Field label="Project name" htmlFor="project-name">
          <Input
            id="project-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Aperture"
            maxLength={80}
            required
            autoFocus
          />
        </Field>
        <Field label="Description" htmlFor="project-description" hint={`${description.length}/400`}>
          <Textarea
            id="project-description"
            value={description}
            onChange={(event) => setDescription(event.target.value.slice(0, 400))}
            placeholder="What are you building together?"
            rows={3}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Status" htmlFor="project-status">
            <Select
              id="project-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as ProjectStatus)}
            >
              {(Object.keys(PROJECT_STATUS_LABEL) as ProjectStatus[]).map((value) => (
                <option key={value} value={value}>
                  {PROJECT_STATUS_LABEL[value]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="GitHub repository" htmlFor="project-repo" hint="Optional">
            <Input
              id="project-repo"
              value={repo}
              onChange={(event) => setRepo(event.target.value)}
              placeholder="owner/repository"
              list="project-repos"
            />
            <datalist id="project-repos">
              {(data?.repositories ?? []).map((repository) => (
                <option key={repository.id} value={repository.fullName} />
              ))}
            </datalist>
          </Field>
        </div>

        <Field label="Accent colour">
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {PROJECT_COLORS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setColor(option)}
                aria-label={`Use ${option}`}
                className={cn(
                  'h-7 w-7 rounded-full border-2 transition-all',
                  color === option ? 'scale-110 border-white/80' : 'border-transparent opacity-70 hover:opacity-100',
                )}
                style={{ background: option }}
              />
            ))}
          </div>
        </Field>

        <Field label="Progress" hint={`${progress}%`}>
          <input
            type="range"
            min={0}
            max={100}
            value={progress}
            onChange={(event) => setProgress(Number(event.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/[0.09] accent-[var(--accent)]"
            style={{
              background: `linear-gradient(90deg, ${color} ${progress}%, rgba(255,255,255,0.09) ${progress}%)`,
            }}
          />
        </Field>

        {error && (
          <div className="flex items-start gap-2 rounded-[11px] border border-danger/25 bg-danger/[0.08] px-3 py-2.5 text-[11.5px] leading-5 text-danger">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </div>
        )}
      </form>
    </Modal>
  )
}
