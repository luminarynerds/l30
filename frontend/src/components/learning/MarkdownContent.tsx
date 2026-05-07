/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * MarkdownContent - Renders markdown or HTML content safely.
 * Detects format automatically: if content has HTML tags, renders as HTML.
 * Otherwise, converts markdown to HTML first. Always sanitizes output.
 */
import { useMemo } from 'react'
import DOMPurify from 'dompurify'

const DOMPURIFY_CONFIG = {
  ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'code', 'pre', 'div', 'span', 'section', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'img', 'details', 'summary', 'dl', 'dt', 'dd'],
  ALLOWED_ATTR: ['href', 'target', 'rel', 'class', 'id', 'src', 'alt', 'width', 'height'],
  KEEP_CONTENT: true
}

function isHtml(text: string): boolean {
  return /<(p|div|h[1-6]|ul|ol|table|br)\b/i.test(text)
}

/**
 * Lightweight markdown to HTML converter.
 * Handles: headers, bold, italic, links, lists, tables, blockquotes, code blocks, horizontal rules.
 * No external dependencies.
 */
function markdownToHtml(md: string): string {
  let html = md

  // Code blocks (fenced) - must be before other processing
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_match, _lang, code) => {
    return `<pre><code>${code.replace(/</g, '&lt;').replace(/>/g, '&gt;').trimEnd()}</code></pre>`
  })

  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>')

  // Tables
  html = html.replace(/^(\|.+\|)\n(\|[\s-:|]+\|)\n((?:\|.+\|\n?)*)/gm, (_match, header, _sep, body) => {
    const headerCells = header.split('|').filter((c: string) => c.trim()).map((c: string) => `<th>${c.trim()}</th>`).join('')
    const rows = body.trim().split('\n').map((row: string) => {
      const cells = row.split('|').filter((c: string) => c.trim()).map((c: string) => `<td>${c.trim()}</td>`).join('')
      return `<tr>${cells}</tr>`
    }).join('')
    return `<table><thead><tr>${headerCells}</tr></thead><tbody>${rows}</tbody></table>`
  })

  // Headers
  html = html.replace(/^######\s+(.+)$/gm, '<h6>$1</h6>')
  html = html.replace(/^#####\s+(.+)$/gm, '<h5>$1</h5>')
  html = html.replace(/^####\s+(.+)$/gm, '<h4>$1</h4>')
  html = html.replace(/^###\s+(.+)$/gm, '<h3>$1</h3>')
  html = html.replace(/^##\s+(.+)$/gm, '<h2>$1</h2>')
  html = html.replace(/^#\s+(.+)$/gm, '<h1>$1</h1>')

  // Horizontal rules
  html = html.replace(/^---+$/gm, '<hr />')

  // Blockquotes
  html = html.replace(/^>\s+(.+)$/gm, '<blockquote><p>$1</p></blockquote>')
  // Merge adjacent blockquotes
  html = html.replace(/<\/blockquote>\n<blockquote>/g, '\n')

  // Bold and italic
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>')

  // Links
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')

  // Unordered lists
  html = html.replace(/^(?:- (.+)\n?)+/gm, (match) => {
    const items = match.trim().split('\n').map(line => {
      const content = line.replace(/^- /, '')
      return `<li>${content}</li>`
    }).join('')
    return `<ul>${items}</ul>`
  })

  // Ordered lists
  html = html.replace(/^(?:\d+\.\s+(.+)\n?)+/gm, (match) => {
    const items = match.trim().split('\n').map(line => {
      const content = line.replace(/^\d+\.\s+/, '')
      return `<li>${content}</li>`
    }).join('')
    return `<ol>${items}</ol>`
  })

  // Checkbox lists (inside list items)
  html = html.replace(/<li>\[ \]/g, '<li class="task-list-item"><input type="checkbox" disabled />')
  html = html.replace(/<li>\[x\]/g, '<li class="task-list-item"><input type="checkbox" checked disabled />')

  // Paragraphs - wrap remaining lines that aren't already wrapped
  const lines = html.split('\n')
  const result: string[] = []
  let inBlock = false

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) {
      if (!inBlock) result.push('')
      continue
    }
    if (trimmed.startsWith('<h') || trimmed.startsWith('<ul') || trimmed.startsWith('<ol') ||
        trimmed.startsWith('<table') || trimmed.startsWith('<pre') || trimmed.startsWith('<blockquote') ||
        trimmed.startsWith('<hr') || trimmed.startsWith('</')) {
      inBlock = trimmed.startsWith('<pre') || trimmed.startsWith('<table')
      if (trimmed.includes('</pre>') || trimmed.includes('</table>')) inBlock = false
      result.push(line)
      continue
    }
    if (inBlock) {
      if (trimmed.includes('</pre>') || trimmed.includes('</table>')) inBlock = false
      result.push(line)
      continue
    }
    result.push(`<p>${line}</p>`)
  }

  return result.join('\n')
}

interface MarkdownContentProps {
  content: string
  className?: string
}

export function MarkdownContent({ content, className }: MarkdownContentProps) {
  const html = useMemo(() => {
    if (!content) return ''
    const source = isHtml(content) ? content : markdownToHtml(content)
    return DOMPurify.sanitize(source, DOMPURIFY_CONFIG)
  }, [content])

  if (!html) return null

  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
