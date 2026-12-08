import { useMemo, useState, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  MoreHorizontal,
  Plus,
  Trash2,
} from 'lucide-react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns'
import { PageHeader } from '@/components/layout/PageHeader'
import { Avatar } from '@/components/ui/Avatar'
import { Button, IconButton } from '@/components/ui/Button'
import { Field, Input, Select, Switch, Textarea } from '@/components/ui/Field'
import { Menu, MenuItem, MenuSeparator } from '@/components/ui/Menu'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useWorkspace } from '@/features/workspace/WorkspaceProvider'
import { useActions } from '@/features/workspace/useActions'
import { useToast } from '@/components/ui/Toast'
import { cn, formatTime, relativeTime } from '@/lib/utils'
import type { CalendarEvent } from '@/types/models'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

interface EventDraft {
  id?: string
  title: string
  description: string
  date: string
  startTime: string
  endTime: string
  allDay: boolean
  location: string
  projectId: string
}

function emptyDraft(date: Date): EventDraft {
  return {
    title: '',
    description: '',
    date: format(date, 'yyyy-MM-dd'),
    startTime: '10:00',
    endTime: '11:00',
    allDay: false,
    location: '',
    projectId: '',
  }
}

function eventDraft(event: CalendarEvent): EventDraft {
  const start = parseISO(event.startAt)
  const end = parseISO(event.endAt)
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    date: format(start, 'yyyy-MM-dd'),
    startTime: format(start, 'HH:mm'),
    endTime: format(end, 'HH:mm'),
    allDay: event.allDay,
    location: event.location ?? '',
    projectId: event.projectId ?? '',
  }
}

export default function CalendarPage() {
  const { data, profileById } = useWorkspace()
  const actions = useActions()
  const toast = useToast()
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()))
  const [draft, setDraft] = useState<EventDraft | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<CalendarEvent | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const events = data?.events ?? []

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 })
    const end = endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 })
    return eachDayOfInterval({ start, end })
  }, [cursor])

  const eventsForDay = (day: Date) =>
    events
      .filter((event) => isSameDay(parseISO(event.startAt), day))
      .sort((a, b) => a.startAt.localeCompare(b.startAt))

  const upcoming = useMemo(
    () =>
      [...events]
        .filter((event) => new Date(event.endAt).getTime() >= Date.now())
        .sort((a, b) => a.startAt.localeCompare(b.startAt))
        .slice(0, 6),
    [events],
  )

  const openNew = (day: Date) => {
    setError(null)
    setDraft(emptyDraft(day))
  }

  const openEdit = (event: CalendarEvent) => {
    setError(null)
    setDraft(eventDraft(event))
  }

  const save = async (submit: FormEvent) => {
    submit.preventDefault()
    if (!actions || !draft) return
    if (!draft.title.trim()) {
      setError('An event needs a title.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const startIso = draft.allDay
        ? new Date(`${draft.date}T00:00:00`).toISOString()
        : new Date(`${draft.date}T${draft.startTime}:00`).toISOString()
      const endIso = draft.allDay
        ? new Date(`${draft.date}T23:59:00`).toISOString()
        : new Date(`${draft.date}T${draft.endTime}:00`).toISOString()
      await actions.saveEvent({
        id: draft.id,
        title: draft.title,
        description: draft.description,
        startAt: startIso,
        endAt: endIso,
        allDay: draft.allDay,
        location: draft.location.trim() || null,
        projectId: draft.projectId || null,
      })
      toast.success(draft.id ? 'Event updated' : 'Event added')
      setDraft(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the event.')
    } finally {
      setSaving(false)
    }
  }

  const monthLabel = format(cursor, 'MMMM yyyy')

  return (
    <div>
      <PageHeader
        eyebrow="Calendar"
        title="Time you have claimed."
        description="Deadlines, reviews, dinners and quiet blocks. Both of you see the same calendar."
        actions={
          <Button variant="primary" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => openNew(new Date())}>
            New event
          </Button>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <section className="overflow-hidden rounded-card glass">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3">
            <div className="flex items-center gap-2">
              <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-ink">{monthLabel}</h2>
              <span className="rounded-full border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 text-[9px] text-muted">
                {events.filter((event) => isSameMonth(parseISO(event.startAt), cursor)).length} events
              </span>
            </div>
            <div className="flex items-center gap-1">
              <IconButton label="Previous month" onClick={() => setCursor((current) => subMonths(current, 1))}>
                <ChevronLeft className="h-4 w-4" />
              </IconButton>
              <button
                onClick={() => setCursor(startOfMonth(new Date()))}
                className="rounded-lg px-2.5 py-1.5 text-[10.5px] font-medium text-sub hover:bg-white/[0.05] hover:text-ink"
              >
                Today
              </button>
              <IconButton label="Next month" onClick={() => setCursor((current) => addMonths(current, 1))}>
                <ChevronRight className="h-4 w-4" />
              </IconButton>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-white/[0.05] bg-black/15">
            {WEEKDAYS.map((day) => (
              <div key={day} className="px-2 py-2 text-center text-[9px] font-semibold uppercase tracking-[0.1em] text-muted">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {days.map((day) => {
              const dayEvents = eventsForDay(day)
              const inMonth = isSameMonth(day, cursor)
              const today = isToday(day)
              return (
                <div
                  key={day.toISOString()}
                  onClick={() => openNew(day)}
                  className={cn(
                    'group min-h-[92px] cursor-pointer border-b border-r border-white/[0.04] p-1.5 transition-colors hover:bg-white/[0.022] sm:min-h-[104px]',
                    !inMonth && 'opacity-35',
                    today && 'bg-[rgba(var(--accent-rgb),0.04)]',
                  )}
                >
                  <div className="flex items-center justify-between px-0.5">
                    <span
                      className={cn(
                        'flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-medium',
                        today ? 'bg-[var(--accent)] text-[#0B0910]' : 'text-sub',
                      )}
                    >
                      {format(day, 'd')}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="text-[8px] text-muted">{dayEvents.length}</span>
                    )}
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {dayEvents.slice(0, 2).map((event) => {
                      const project = data?.projects.find((entry) => entry.id === event.projectId)
                      return (
                        <button
                          key={event.id}
                          onClick={(click) => {
                            click.stopPropagation()
                            openEdit(event)
                          }}
                          className="flex w-full items-center gap-1 rounded-[4px] px-1 py-0.5 text-left transition-colors hover:bg-white/[0.06]"
                        >
                          <span
                            className="h-1 w-1 shrink-0 rounded-full"
                            style={{ background: project?.color ?? 'var(--accent)' }}
                          />
                          <span className="min-w-0 flex-1 truncate text-[8.5px] leading-3 text-sub">
                            {event.allDay ? '' : `${format(parseISO(event.startAt), 'HH:mm')} `}
                            {event.title}
                          </span>
                        </button>
                      )
                    })}
                    {dayEvents.length > 2 && (
                      <button
                        onClick={(click) => {
                          click.stopPropagation()
                          openEdit(dayEvents[0])
                        }}
                        className="px-1 text-[8px] text-muted hover:text-sub"
                      >
                        +{dayEvents.length - 2} more
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
          <div className="flex items-center justify-between px-4 py-2 text-[9px] text-muted">
            <span>Click any day to add an event.</span>
            <span>{format(days[0], 'MMM d')} – {format(days[days.length - 1], 'MMM d')}</span>
          </div>
        </section>

        <section className="space-y-4">
          <div className="rounded-card glass">
            <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
              <h2 className="text-[12.5px] font-semibold text-ink">Coming up</h2>
              <CalendarDays className="h-3.5 w-3.5 text-muted" />
            </div>
            {upcoming.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <CalendarDays className="mx-auto h-5 w-5 text-muted" />
                <p className="mt-2.5 text-[11.5px] font-medium text-ink">Nothing scheduled.</p>
                <p className="mt-1 text-[10px] text-muted">A clear horizon. Add something when it matters.</p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.045]">
                {upcoming.map((event) => {
                  const start = parseISO(event.startAt)
                  const project = data?.projects.find((entry) => entry.id === event.projectId)
                  const author = profileById(event.createdBy)
                  return (
                    <div key={event.id} className="group flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-white/[0.022]">
                      <button onClick={() => openEdit(event)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                        <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-[10px] border border-white/[0.08] bg-white/[0.035]">
                          <span className="text-[7.5px] uppercase tracking-wide text-muted">{format(start, 'MMM')}</span>
                          <span className="text-[13px] font-semibold leading-tight text-ink">{format(start, 'd')}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[11.5px] font-medium text-ink">{event.title}</p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] text-muted">
                            <span className="flex items-center gap-1"><Clock3 className="h-2.5 w-2.5" /> {event.allDay ? 'All day' : formatTime(event.startAt)}</span>
                            {event.location && <span className="flex items-center gap-1 truncate"><MapPin className="h-2.5 w-2.5" /> {event.location}</span>}
                            {project && <span>{project.name}</span>}
                          </div>
                        </div>
                      </button>
                      <Menu
                        width={170}
                        trigger={({ toggle }) => (
                          <IconButton label="Event actions" onClick={toggle} className="h-7 w-7">
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </IconButton>
                        )}
                      >
                        <MenuItem icon={<CalendarDays className="h-3.5 w-3.5" />} onClick={() => openEdit(event)}>Edit event</MenuItem>
                        <MenuSeparator />
                        <MenuItem danger icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDeleting(event)}>Delete event</MenuItem>
                      </Menu>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="rounded-card glass p-4">
            <h2 className="text-[11px] font-semibold text-ink">Who is around</h2>
            <div className="mt-2.5 space-y-2">
              {(data?.profiles ?? []).map((profile) => (
                <div key={profile.id} className="flex items-center gap-2.5">
                  <Avatar profile={profile} size={24} />
                  <span className="min-w-0 flex-1 truncate text-[10.5px] text-sub">{profile.displayName}</span>
                  <span className="text-[9px] text-muted">
                    {profile.lastSeenAt ? relativeTime(profile.lastSeenAt) : 'Offline'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      <Modal
        open={Boolean(draft)}
        onClose={() => setDraft(null)}
        title={draft?.id ? 'Edit event' : 'New event'}
        description={draft?.id ? 'Change the details for both of you.' : 'Claim a little time on the shared calendar.'}
        footer={
          <>
            {draft?.id && (
              <Button
                variant="danger"
                icon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={() => {
                  const event = events.find((entry) => entry.id === draft.id)
                  if (event) {
                    setDeleting(event)
                    setDraft(null)
                  }
                }}
              >
                Delete
              </Button>
            )}
            <div className="flex-1" />
            <Button variant="ghost" onClick={() => setDraft(null)} disabled={saving}>Cancel</Button>
            <Button variant="primary" type="submit" form="event-form" loading={saving}>
              {draft?.id ? 'Save changes' : 'Add event'}
            </Button>
          </>
        }
      >
        {draft && (
          <form id="event-form" onSubmit={save} className="space-y-4">
            <Field label="Title" htmlFor="event-title">
              <Input
                id="event-title"
                value={draft.title}
                onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                placeholder="What is happening?"
                autoFocus
                required
              />
            </Field>
            <Field label="Notes" htmlFor="event-description" optional>
              <Textarea
                id="event-description"
                value={draft.description}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                rows={2}
                placeholder="Agenda, a reminder, a place to meet…"
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Date" htmlFor="event-date">
                <Input id="event-date" type="date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} required />
              </Field>
              <Field label="Starts" htmlFor="event-start">
                <Input
                  id="event-start"
                  type="time"
                  value={draft.startTime}
                  onChange={(event) => setDraft({ ...draft, startTime: event.target.value })}
                  disabled={draft.allDay}
                />
              </Field>
              <Field label="Ends" htmlFor="event-end">
                <Input
                  id="event-end"
                  type="time"
                  value={draft.endTime}
                  onChange={(event) => setDraft({ ...draft, endTime: event.target.value })}
                  disabled={draft.allDay}
                />
              </Field>
            </div>
            <div className="flex items-center justify-between rounded-[11px] border border-white/[0.07] bg-white/[0.025] px-3 py-2.5">
              <div>
                <p className="text-[11.5px] font-medium text-ink">All day</p>
                <p className="text-[9.5px] text-muted">Blocks the whole day without a time.</p>
              </div>
              <Switch checked={draft.allDay} onChange={(allDay) => setDraft({ ...draft, allDay })} label="All day event" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Location" htmlFor="event-location" optional>
                <Input id="event-location" value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} placeholder="Studio, call, café…" />
              </Field>
              <Field label="Project" htmlFor="event-project" optional>
                <Select id="event-project" value={draft.projectId} onChange={(event) => setDraft({ ...draft, projectId: event.target.value })}>
                  <option value="">No project</option>
                  {(data?.projects ?? []).filter((project) => !project.archived).map((project) => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                  ))}
                </Select>
              </Field>
            </div>
            {error && (
              <div className="flex items-start gap-2 rounded-[11px] border border-danger/25 bg-danger/[0.08] px-3 py-2.5 text-[11.5px] leading-5 text-danger">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
              </div>
            )}
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={deleting ? `Delete “${deleting.title}”?` : 'Delete event?'}
        description="It disappears from the shared calendar for both of you."
        confirmLabel="Delete event"
        loading={deleteLoading}
        onConfirm={async () => {
          if (!actions || !deleting) return
          setDeleteLoading(true)
          try {
            await actions.deleteEvent(deleting.id)
            toast.success('Event deleted')
            setDeleting(null)
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Could not delete the event.')
          } finally {
            setDeleteLoading(false)
          }
        }}
      />
    </div>
  )
}
