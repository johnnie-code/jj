import type { ReactNode } from 'react'

/** A deliberately small, safe markdown renderer for notes and README previews. */

function inline(text: string, keyPrefix: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g)
  return tokens.filter(Boolean).map((token, index) => {
    const key = `${keyPrefix}-${index}`
    if (token.startsWith('**') && token.endsWith('**')) {
      return <strong key={key} className="font-semibold text-ink">{token.slice(2, -2)}</strong>
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return <code key={key}>{token.slice(1, -1)}</code>
    }
    if (token.startsWith('*') && token.endsWith('*')) {
      return <em key={key}>{token.slice(1, -1)}</em>
    }
    const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (link) {
      const href = link[2]
      const safe = /^(https?:\/\/|\/)/.test(href)
      return safe ? (
        <a key={key} href={href} target="_blank" rel="noreferrer">{link[1]}</a>
      ) : (
        <span key={key}>{link[1]}</span>
      )
    }
    return <span key={key}>{token}</span>
  })
}

export function Markdown({ source, className = '' }: { source: string; className?: string }) {
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let paragraph: string[] = []
  let list: string[] = []
  let code: string[] | null = null
  let codeLang = ''

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push(<p key={`p-${blocks.length}`}>{inline(paragraph.join(' '), `p-${blocks.length}`)}</p>)
      paragraph = []
    }
  }
  const flushList = () => {
    if (list.length) {
      blocks.push(
        <ul key={`ul-${blocks.length}`}>
          {list.map((item, index) => (
            <li key={index}>{inline(item, `li-${blocks.length}-${index}`)}</li>
          ))}
        </ul>,
      )
      list = []
    }
  }

  for (const line of lines) {
    if (code) {
      if (line.trim().startsWith('```')) {
        blocks.push(
          <pre key={`code-${blocks.length}`} className="not-prose">
            <code className="!bg-transparent !p-0 text-[11.5px] leading-5 text-sub">{code.join('\n')}</code>
          </pre>,
        )
        code = null
        codeLang = ''
      } else {
        code.push(line)
      }
      continue
    }
    if (line.trim().startsWith('```')) {
      flushParagraph()
      flushList()
      code = []
      codeLang = line.trim().slice(3)
      continue
    }
    if (!line.trim()) {
      flushParagraph()
      flushList()
      continue
    }
    const heading = line.match(/^(#{1,3})\s+(.*)$/)
    if (heading) {
      flushParagraph()
      flushList()
      const level = heading[1].length
      const content = inline(heading[2], `h-${blocks.length}`)
      const key = `h-${blocks.length}`
      if (level === 1) blocks.push(<h1 key={key}>{content}</h1>)
      else if (level === 2) blocks.push(<h2 key={key}>{content}</h2>)
      else blocks.push(<h3 key={key}>{content}</h3>)
      continue
    }
    if (/^[-*]\s+/.test(line.trim())) {
      flushParagraph()
      list.push(line.trim().replace(/^[-*]\s+/, ''))
      continue
    }
    if (line.trim().startsWith('>')) {
      flushParagraph()
      flushList()
      blocks.push(
        <blockquote key={`bq-${blocks.length}`} className="mb-3 border-l-2 border-[var(--accent)]/50 pl-3 text-muted">
          {inline(line.trim().slice(1).trim(), `bq-${blocks.length}`)}
        </blockquote>,
      )
      continue
    }
    paragraph.push(line.trim())
  }
  flushParagraph()
  flushList()
  if (code) {
    blocks.push(
      <pre key={`code-${blocks.length}`}>
        <code className="!bg-transparent !p-0 text-[11.5px] leading-5">{code.join('\n')}</code>
      </pre>,
    )
  }

  void codeLang
  return <div className={`prose-jj ${className}`}>{blocks}</div>
}
