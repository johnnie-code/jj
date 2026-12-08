import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  CheckSquare2,
  Code2,
  FileText,
  FolderKanban,
  MessageSquare,
  Search,
  StickyNote,
  X,
} from 'lucide-react'
import { useWorkspace } from '@/features/workspace/WorkspaceProvider'
import { cn, formatBytes, relativeTime } from '@/lib/utils'

interface Result {
  id: string
  type: 'Message' | 'Project' | 'Task' | 'File' | 'Snippet' | 'Note'
  title: string
  subtitle: string
  meta?: string
  to: string
  icon: typeof Search
}

export function CommandPalette() {
  const { data } = useWorkspace()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((value) => !value)
      }
      if (event.key === 'Escape') setOpen(false)
    }
    const onOpen = () => setOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener('jj:open-search', onOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('jj:open-search', onOpen)
    }
  }, [])

  useEffect(() => {
    if (!open) {
      setQuery('')
      setDebounced('')
      setActive(0)
      return
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60)
    return () => window.clearTimeout(timer)
  }, [open])

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(query.trim().toLowerCase()), 120)
    return () => window.clearTimeout(timer)
  }, [query])

  const results = useMemo<Result[]>(() => {
    if (!data || !debounced) return []
    const q = debounced
    const out: Result[] = []
    const hits = (text: string) => text.toLowerCase().includes(q)

    for (const message of data.messages) {
      if (message.deletedAt) continue
      if (hits(message.body)) {
        const sender = data.profiles.find((p) => p.id === message.senderId)
        out.push({
          id: `m-${message.id}`,
          type: 'Message',
          title: message.body.slice(0, 90),
          subtitle: `${sender?.displayName ?? 'Member'} · ${relativeTime(message.createdAt)}`,
          to: '/messages',
          icon: MessageSquare,
        })
      }
    }
    for (const project of data.projects) {
      if (hits(project.name) || hits(project.description)) {
        out.push({
          id: `p-${project.id}`,
          type: 'Project',
          title: project.name,
          subtitle: project.description || 'Project',
          to: `/projects/${project.id}`,
          icon: FolderKanban,
        })
      }
    }
    for (const task of data.tasks) {
      if (hits(task.title) || hits(task.description)) {
        const project = data.projects.find((p) => p.id === task.projectId)
        out.push({
          id: `t-${task.id}`,
          type: 'Task',
          title: task.title,
          subtitle: project?.name ?? 'Personal task',
          meta: task.status.replace('_', ' '),
          to: `/tasks?focus=${task.id}`,
          icon: CheckSquare2,
        })
      }
    }
    for (const file of data.files) {
      if (hits(file.name)) {
        out.push({
          id: `f-${file.id}`,
          type: 'File',
          title: file.name,
          subtitle: `${formatBytes(file.size)} · ${relativeTime(file.createdAt)}`,
          to: `/files?q=${encodeURIComponent(file.name)}`,
          icon: FileText,
        })
      }
    }
    for (const snippet of data.snippets) {
      if (hits(snippet.title) || hits(snippet.description) || hits(snippet.code)) {
        out.push({
          id: `s-${snippet.id}`,
          type: 'Snippet',
          title: snippet.title,
          subtitle: snippet.description || snippet.language,
          meta: snippet.language,
          to: `/studio?edit=${snippet.id}`,
          icon: Code2,
        })
      }
    }
    for (const note of data.notes) {
      if (hits(note.title) || hits(note.body)) {
        out.push({
          id: `n-${note.id}`,
          type: 'Note',
          title: note.title,
          subtitle: note.body.replace(/\s+/g, ' ').slice(0, 90),
          to: note.projectId ? `/projects/${note.projectId}?tab=notes&note=${note.id}` : '/projects',
          icon: StickyNote,
        })
      }
    }
    return out.slice(0, 24)
  }, [data, debounced])

  useEffect(() => {
    setActive(0)
  }, [debounced])

  const go = useCallback(
    (result: Result) => {
      navigate(result.to)
      setOpen(false)
    },
    [navigate],
  )

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((value) => Math.min(value + 1, Math.max(0, results.length - 1)))
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((value) => Math.max(0, value - 1))
    }
    if (event.key === 'Enter' && results[active]) {
      event.preventDefault()
      go(results[active])
    }
  }

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const grouped = useMemo(() => {
    const map = new Map<string, Result[]>()
    for (const result of results) {
      map.set(result.type, [...(map.get(result.type) ?? []), result])
    }
    return map
  }, [results])

  let cursor = -1

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh]">
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.995 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-[620px] overflow-hidden rounded-modal border border-white/[0.11] bg-[#0E0F15]/97 shadow-modal backdrop-blur-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.07] px-4">
              <Search className="h-4 w-4 shrink-0 text-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Search messages, projects, tasks, files, snippets…"
                className="h-[54px] w-full bg-transparent text-[13.5px] text-ink outline-none placeholder:text-muted"
              />
              <button
                onClick={() => setOpen(false)}
                className="flex h-6 w-6 items-center justify-center rounded-md text-muted hover:bg-white/[0.07] hover:text-ink"
                aria-label="Close search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div ref={listRef} className="max-h-[54vh] overflow-y-auto p-2 scroll-thin">
              {!debounced ? (
                <div className="px-3 py-8 text-center">
                  <p className="text-[12.5px] text-sub">Search across everything the two of you share.</p>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                    {['settings', 'aperture', 'graph', 'launch', 'note'].map((term) => (
                      <button
                        key={term}
                        onClick={() => setQuery(term)}
                        className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[10.5px] text-sub transition-colors hover:bg-white/[0.08] hover:text-ink"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              ) : results.length === 0 ? (
                <div className="px-3 py-10 text-center">
                  <p className="text-[12.5px] text-sub">No matches for “{query}”.</p>
                  <p className="mt-1 text-[11px] text-muted">Try a shorter phrase.</p>
                </div>
              ) : (
                Array.from(grouped.entries()).map(([type, items]) => (
                  <div key={type} className="mb-1">
                    <p className="px-2.5 pb-1 pt-2 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted">
                      {type}s
                    </p>
                    {items.map((result) => {
                      cursor += 1
                      const index = cursor
                      return (
                        <button
                          key={result.id}
                          data-index={index}
                          onMouseEnter={() => setActive(index)}
                          onClick={() => go(result)}
                          className={cn(
                            'flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left transition-colors',
                            active === index ? 'bg-white/[0.075]' : 'hover:bg-white/[0.045]',
                          )}
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-white/[0.07] bg-white/[0.04] text-muted">
                            <result.icon className="h-3.5 w-3.5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12px] font-medium text-ink">{result.title}</span>
                            <span className="block truncate text-[10.5px] text-muted">{result.subtitle}</span>
                          </span>
                          {result.meta && <span className="shrink-0 text-[9.5px] text-muted">{result.meta}</span>}
                          <ArrowRight className="h-3 w-3 shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                        </button>
                      )
                    })}
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.07] px-4 py-2 text-[10px] text-muted">
              <span>↑↓ to move · ↵ to open · esc to close</span>
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                {results.length} result{results.length === 1 ? '' : 's'}
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
