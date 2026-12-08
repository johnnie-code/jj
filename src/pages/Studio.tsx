import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Editor, { type OnMount } from '@monaco-editor/react'
import { motion } from 'framer-motion'
import {
  Check,
  ChevronDown,
  Code2,
  Copy,
  Download,
  FileCode2,
  FilePlus2,
  FolderKanban,
  Loader2,
  MoreHorizontal,
  Play,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, IconButton } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input, Select, Textarea } from '@/components/ui/Field'
import { Menu, MenuItem, MenuSeparator } from '@/components/ui/Menu'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useWorkspace } from '@/features/workspace/WorkspaceProvider'
import { useActions } from '@/features/workspace/useActions'
import { useToast } from '@/components/ui/Toast'
import { LANGUAGES } from '@/lib/constants'
import { cn, formatBytes, relativeTime } from '@/lib/utils'
import type { CodeSnippet } from '@/types/models'

interface EditorTab {
  key: string
  id?: string
  title: string
  description: string
  language: string
  code: string
  projectId: string | null
  dirty: boolean
}

const STARTER: Record<string, string> = {
  typescript: `// A shared scratchpad for the two of you.\nexport function hello(name: string): string {\n  return \`Hello, \${name}.\`\n}\n`,
  javascript: `export function hello(name) {\n  return \`Hello, \${name}.\`\n}\n`,
  python: `def hello(name: str) -> str:\n    return f"Hello, {name}."\n`,
  html: `<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8" />\n    <title>J&J</title>\n  </head>\n  <body>\n    <h1>Two minds. One workspace.</h1>\n  </body>\n</html>\n`,
  css: `:root {\n  --accent: #9B87F5;\n}\n`,
  sql: `select now();\n`,
  bash: `# write something worth keeping\n`,
  markdown: `# Untitled\n\nWrite it down before it disappears.\n`,
}

function starter(language: string) {
  return STARTER[language] ?? `// ${LANGUAGES.find((entry) => entry.id === language)?.label ?? 'Code'} scratchpad\n`
}

function languageLabel(language: string) {
  return LANGUAGES.find((entry) => entry.id === language)?.label ?? language
}

export default function StudioPage() {
  const { data, viewer, profileById } = useWorkspace()
  const actions = useActions()
  const toast = useToast()
  const snippets = useMemo(
    () => [...(data?.snippets ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [data?.snippets],
  )

  const [tabs, setTabs] = useState<EditorTab[]>([])
  const [activeKey, setActiveKey] = useState<string>('')
  const [query, setQuery] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<CodeSnippet | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [savedFlash, setSavedFlash] = useState(false)
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null)
  const initialized = useRef(false)

  const active = tabs.find((tab) => tab.key === activeKey) ?? null

  const addTab = useCallback((tab: EditorTab) => {
    setTabs((current) => {
      if (current.some((entry) => entry.key === tab.key)) return current
      return [...current, tab]
    })
    setActiveKey(tab.key)
  }, [])

  useEffect(() => {
    if (initialized.current) return
    if (snippets.length === 0 && data) {
      addTab({
        key: 'new',
        title: 'untitled',
        description: '',
        language: 'typescript',
        code: starter('typescript'),
        projectId: null,
        dirty: false,
      })
      initialized.current = true
      return
    }
    if (snippets[0]) {
      const snippet = snippets[0]
      addTab({
        key: snippet.id,
        id: snippet.id,
        title: snippet.title,
        description: snippet.description,
        language: snippet.language,
        code: snippet.code,
        projectId: snippet.projectId,
        dirty: false,
      })
      initialized.current = true
    }
  }, [snippets, data, addTab])

  const openSnippet = (snippet: CodeSnippet) => {
    addTab({
      key: snippet.id,
      id: snippet.id,
      title: snippet.title,
      description: snippet.description,
      language: snippet.language,
      code: snippet.code,
      projectId: snippet.projectId,
      dirty: false,
    })
  }

  const newFile = () => {
    const key = `draft-${Date.now()}`
    addTab({
      key,
      title: 'untitled',
      description: '',
      language: active?.language ?? 'typescript',
      code: starter(active?.language ?? 'typescript'),
      projectId: active?.projectId ?? null,
      dirty: true,
    })
  }

  const update = (patch: Partial<EditorTab>) => {
    if (!active) return
    setTabs((current) =>
      current.map((tab) => (tab.key === active.key ? { ...tab, ...patch, dirty: true } : tab)),
    )
  }

  const closeTab = (key: string) => {
    setTabs((current) => {
      const next = current.filter((tab) => tab.key !== key)
      if (activeKey === key) setActiveKey(next[next.length - 1]?.key ?? '')
      return next
    })
  }

  const save = useCallback(async () => {
    if (!actions || !active) return
    if (!active.title.trim()) {
      toast.error('Give the file a name before saving.')
      return
    }
    if (!active.code.trim()) {
      toast.error('There is no code to save yet.')
      return
    }
    setSaving(true)
    try {
      await actions.saveSnippet({
        id: active.id,
        title: active.title,
        description: active.description,
        language: active.language,
        code: active.code,
        projectId: active.projectId,
      })
      setTabs((current) =>
        current.map((tab) => (tab.key === active.key ? { ...tab, dirty: false } : tab)),
      )
      setSavedFlash(true)
      window.setTimeout(() => setSavedFlash(false), 1600)
      if (!active.id) {
        closeTab(active.key)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save the file.')
    } finally {
      setSaving(false)
    }
  }, [actions, active, toast])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void save()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [save])

  const onMount: OnMount = (editor, monaco) => {
    editorRef.current = editor
    monaco.editor.defineTheme('jj-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '626472', fontStyle: 'italic' },
        { token: 'string', foreground: '63D9A2' },
        { token: 'keyword', foreground: '9B87F5' },
        { token: 'number', foreground: 'F2C879' },
        { token: 'type', foreground: '7EA7FF' },
      ],
      colors: {
        'editor.background': '#0B0C11',
        'editor.foreground': '#C9CAD3',
        'editorLineNumber.foreground': '#3F414D',
        'editorLineNumber.activeForeground': '#92939E',
        'editor.selectionBackground': '#9B87F533',
        'editor.lineHighlightBackground': '#FFFFFF05',
        'editorCursor.foreground': '#9B87F5',
        'editorIndentGuide.background1': '#FFFFFF0A',
        'editorWidget.background': '#101117',
        'editorSuggestWidget.background': '#101117',
        'editorSuggestWidget.border': '#FFFFFF14',
      },
    })
    monaco.editor.setTheme('jj-dark')
  }

  const filtered = useMemo(() => {
    if (!query.trim()) return snippets
    const q = query.toLowerCase()
    return snippets.filter(
      (snippet) =>
        snippet.title.toLowerCase().includes(q) ||
        snippet.description.toLowerCase().includes(q) ||
        snippet.language.toLowerCase().includes(q),
    )
  }, [snippets, query])

  const copy = async () => {
    if (!active) return
    try {
      await navigator.clipboard.writeText(active.code)
      toast.success('Copied to clipboard')
    } catch {
      toast.error('Clipboard access was blocked by the browser.')
    }
  }

  const download = () => {
    if (!active) return
    const extension = LANGUAGES.find((entry) => entry.id === active.language)?.ext ?? 'txt'
    const blob = new Blob([active.code], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${active.title.trim() || 'snippet'}.${extension}`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <PageHeader
        eyebrow="Code Studio"
        title="A quiet room for ideas in code."
        description="A full editor with shared files. Save a snippet and your partner opens the same code, live."
        actions={
          <>
            <Button variant="secondary" icon={<FilePlus2 className="h-3.5 w-3.5" />} onClick={newFile}>
              New file
            </Button>
            <Button
              variant="primary"
              icon={saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : savedFlash ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
              onClick={() => void save()}
              disabled={!active || saving}
            >
              {saving ? 'Saving…' : savedFlash ? 'Saved' : 'Save'}
            </Button>
          </>
        }
      />

      <div className="grid gap-3 lg:grid-cols-[250px_1fr]">
        <aside className="flex min-h-0 flex-col gap-3">
          <div className="rounded-card glass p-3">
            <div className="flex items-center justify-between px-1">
              <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                <Code2 className="h-3 w-3" /> Shared files
              </span>
              <span className="text-[9.5px] text-muted">{snippets.length}</span>
            </div>
            <div className="relative mt-2.5">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a file" className="h-8 pl-7.5 text-[11px]" />
            </div>
            <div className="mt-2 max-h-[340px] space-y-0.5 overflow-y-auto scroll-thin">
              {filtered.map((snippet) => {
                const isOpen = tabs.some((tab) => tab.id === snippet.id)
                return (
                  <button
                    key={snippet.id}
                    onClick={() => openSnippet(snippet)}
                    className={cn(
                      'group flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left transition-colors',
                      active?.id === snippet.id ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]',
                    )}
                  >
                    <FileCode2 className={cn('h-3.5 w-3.5 shrink-0', active?.id === snippet.id ? 'text-[var(--accent)]' : 'text-muted')} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] text-sub">{snippet.title}</span>
                      <span className="block truncate text-[9px] text-muted">{languageLabel(snippet.language)} · {relativeTime(snippet.updatedAt)}</span>
                    </span>
                    {isOpen && <span className="h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />}
                  </button>
                )
              })}
              {filtered.length === 0 && (
                <p className="px-2 py-6 text-center text-[10px] leading-4 text-muted">
                  {snippets.length === 0 ? 'No saved files yet. Write something and press Save.' : 'No files match.'}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-card glass p-3.5">
            <p className="text-[10.5px] font-medium text-ink">Studio notes</p>
            <ul className="mt-2 space-y-2 text-[9.5px] leading-4 text-muted">
              <li>⌘/Ctrl + S saves the active file.</li>
              <li>Saved files are shared with your partner instantly.</li>
              <li>Code runs nowhere — this is a place to think, not execute.</li>
            </ul>
          </div>
        </aside>

        <section className="flex min-h-0 flex-col overflow-hidden rounded-card glass">
          <div className="flex items-center gap-1 overflow-x-auto border-b border-white/[0.06] bg-black/20 px-2 pt-2 no-scrollbar">
            {tabs.map((tab) => (
              <div
                key={tab.key}
                className={cn(
                  'group flex shrink-0 items-center gap-1.5 rounded-t-[9px] border border-b-0 px-2.5 py-1.5 text-[10.5px] transition-colors',
                  tab.key === activeKey
                    ? 'border-white/[0.08] bg-[#0B0C11] text-ink'
                    : 'border-transparent text-muted hover:bg-white/[0.03] hover:text-sub',
                )}
              >
                <button onClick={() => setActiveKey(tab.key)} className="flex items-center gap-1.5">
                  <FileCode2 className="h-3 w-3" />
                  {tab.title || 'untitled'}
                  {tab.dirty && <span className="h-1.5 w-1.5 rounded-full bg-warning" />}
                </button>
                <button onClick={() => closeTab(tab.key)} className="text-muted opacity-0 transition-opacity hover:text-ink group-hover:opacity-100" aria-label="Close tab">
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            <button onClick={newFile} className="ml-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted hover:bg-white/[0.05] hover:text-ink" aria-label="New file">
              <FilePlus2 className="h-3 w-3" />
            </button>
          </div>

          {active ? (
            <>
              <div className="flex flex-wrap items-end gap-2 border-b border-white/[0.06] px-3 py-2.5">
                <div className="min-w-[150px] flex-1">
                  <Input
                    value={active.title}
                    onChange={(event) => update({ title: event.target.value })}
                    placeholder="File name"
                    className="h-8 border-transparent bg-transparent px-2 text-[12.5px] font-medium hover:border-white/[0.08] focus:border-[var(--accent)]"
                  />
                </div>
                <div className="w-[132px]">
                  <Select
                    value={active.language}
                    onChange={(event) => {
                      const language = event.target.value
                      update({ language })
                    }}
                    className="h-8 text-[10.5px]"
                  >
                    {LANGUAGES.map((language) => (
                      <option key={language.id} value={language.id}>{language.label}</option>
                    ))}
                  </Select>
                </div>
                <div className="w-[170px]">
                  <Select value={active.projectId ?? ''} onChange={(event) => update({ projectId: event.target.value || null })} className="h-8 text-[10.5px]">
                    <option value="">No project</option>
                    {(data?.projects ?? []).filter((project) => !project.archived).map((project) => (
                      <option key={project.id} value={project.id}>{project.name}</option>
                    ))}
                  </Select>
                </div>
                <div className="flex items-center gap-0.5">
                  <IconButton label="Copy code" onClick={() => void copy()} className="h-8 w-8">
                    <Copy className="h-3.5 w-3.5" />
                  </IconButton>
                  <IconButton label="Download file" onClick={download} className="h-8 w-8">
                    <Download className="h-3.5 w-3.5" />
                  </IconButton>
                  <Menu
                    width={180}
                    trigger={({ toggle }) => (
                      <IconButton label="File actions" onClick={toggle} className="h-8 w-8">
                        <MoreHorizontal className="h-3.5 w-3.5" />
                      </IconButton>
                    )}
                  >
                    <MenuItem icon={<FilePlus2 className="h-3.5 w-3.5" />} onClick={newFile}>New file</MenuItem>
                    {active.id && (
                      <>
                        <MenuSeparator />
                        <MenuItem
                          danger
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                          onClick={() => {
                            const snippet = snippets.find((entry) => entry.id === active.id)
                            if (snippet) setDeleting(snippet)
                          }}
                        >
                          Delete file
                        </MenuItem>
                      </>
                    )}
                  </Menu>
                </div>
              </div>

              <div className="border-b border-white/[0.05] px-3 py-2">
                <Textarea
                  value={active.description}
                  onChange={(event) => update({ description: event.target.value })}
                  rows={1}
                  placeholder="What is this file for? (optional)"
                  className="min-h-0 border-transparent bg-transparent px-2 py-1 text-[10.5px] text-sub focus:border-transparent"
                />
              </div>

              <div className="h-[480px] flex-1">
                <Editor
                  height="100%"
                  language={active.language}
                  value={active.code}
                  onChange={(value) => update({ code: value ?? '' })}
                  onMount={onMount}
                  theme="vs-dark"
                  loading={
                    <div className="flex h-[420px] items-center justify-center gap-2 text-[11px] text-muted">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading the editor…
                    </div>
                  }
                  options={{
                    fontFamily: "'JetBrains Mono', 'SF Mono', ui-monospace, monospace",
                    fontSize: 12,
                    lineHeight: 20,
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    padding: { top: 14, bottom: 14 },
                    renderLineHighlight: 'line',
                    cursorSmoothCaretAnimation: 'on',
                    tabSize: 2,
                    wordWrap: 'off',
                    scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
                  }}
                />
              </div>

              <div className="flex items-center justify-between border-t border-white/[0.06] bg-black/20 px-4 py-2 text-[9.5px] text-muted">
                <div className="flex items-center gap-3">
                  <span>{languageLabel(active.language)}</span>
                  <span>{formatBytes(new Blob([active.code]).size)}</span>
                  <span>{active.code.split('\n').length} lines</span>
                </div>
                <div className="flex items-center gap-2">
                  {active.id && <Badge tone="muted">Shared</Badge>}
                  <span className={cn(active.dirty ? 'text-warning' : 'text-success')}>
                    {active.dirty ? 'Unsaved changes' : 'All changes saved'}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24">
              <FileCode2 className="h-7 w-7 text-muted" />
              <p className="text-[12px] text-sub">No file open.</p>
              <Button size="sm" variant="secondary" icon={<FilePlus2 className="h-3 w-3" />} onClick={newFile}>Start a file</Button>
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={deleting ? `Delete “${deleting.title}”?` : 'Delete file?'}
        description="It disappears from the shared studio for both of you."
        confirmLabel="Delete file"
        loading={deleteLoading}
        onConfirm={async () => {
          if (!actions || !deleting) return
          setDeleteLoading(true)
          try {
            await actions.deleteSnippet(deleting.id)
            setTabs((current) => current.filter((tab) => tab.id !== deleting.id))
            setDeleting(null)
            toast.success('File deleted')
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Could not delete the file.')
          } finally {
            setDeleteLoading(false)
          }
        }}
      />
    </div>
  )
}
