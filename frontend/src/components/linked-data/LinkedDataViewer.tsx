/**
 * LinkedDataViewer Component
 *
 * Displays RDF data in JSON-LD or Turtle format with syntax highlighting
 * and format switching capability.
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { Code, Copy, Check, ChevronDown, ExternalLink } from 'lucide-react'
import { COPY_FEEDBACK_DURATION_MS } from '@/constants/timeouts'

interface LinkedDataViewerProps {
  /** Function to fetch JSON-LD data */
  fetchJsonLd: () => Promise<Record<string, unknown>>
  /** Function to fetch Turtle data */
  fetchTurtle: () => Promise<string>
  /** Title to display above the viewer */
  title?: string
  /** Initial format to display */
  initialFormat?: 'jsonld' | 'turtle'
  /** Additional CSS classes */
  className?: string
}

type Format = 'jsonld' | 'turtle'

/**
 * Viewer for displaying Linked Data in JSON-LD or Turtle format
 */
export default function LinkedDataViewer({
  fetchJsonLd,
  fetchTurtle,
  title = 'Linked Data',
  initialFormat = 'jsonld',
  className = '',
}: LinkedDataViewerProps): React.ReactElement {
  const [format, setFormat] = useState<Format>(initialFormat)
  const [jsonLdData, setJsonLdData] = useState<Record<string, unknown> | null>(null)
  const [turtleData, setTurtleData] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      if (format === 'jsonld') {
        const data = await fetchJsonLd()
        setJsonLdData(data)
      } else if (format === 'turtle') {
        const data = await fetchTurtle()
        setTurtleData(data)
      }
    } catch (_err) {
      setError(_err instanceof Error ? _err.message : 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }, [format, fetchJsonLd, fetchTurtle])

  useEffect(() => {
    // Only load if we don't already have the data for this format
    if ((format === 'jsonld' && !jsonLdData) || (format === 'turtle' && !turtleData)) {
      loadData()
    }
  }, [format, jsonLdData, turtleData, loadData])

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current)
      }
    }
  }, [])

  const getCurrentContent = (): string => {
    if (format === 'jsonld' && jsonLdData) {
      return JSON.stringify(jsonLdData, null, 2)
    } else if (format === 'turtle' && turtleData) {
      return turtleData
    }
    return ''
  }

  const handleCopy = async () => {
    // Clear any existing timeout
    if (copyTimeoutRef.current) {
      clearTimeout(copyTimeoutRef.current)
    }

    try {
      await navigator.clipboard.writeText(getCurrentContent())
      setCopied(true)
      copyTimeoutRef.current = setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION_MS)
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement('textarea')
      textarea.value = getCurrentContent()
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopied(true)
      copyTimeoutRef.current = setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION_MS)
    }
  }

  const renderJsonLd = (data: Record<string, unknown>, indent = 0): React.ReactNode => {
    const indentStr = '  '.repeat(indent)

    return Object.entries(data).map(([key, value], index, arr) => {
      const isLast = index === arr.length - 1
      const comma = isLast ? '' : ','

      // Special styling for JSON-LD keywords
      const keyClass = key.startsWith('@')
        ? 'text-purple-600 dark:text-purple-400'
        : 'text-brand-accent dark:text-brand-accent-light'

      if (value === null) {
        return (
          <div key={key}>
            <span className="text-brand-dark/70 dark:text-brand-cream/70">{indentStr}</span>
            <span className={keyClass}>"{key}"</span>
            <span className="text-brand-dark dark:text-brand-cream">: </span>
            <span className="text-orange-600 dark:text-orange-400">null</span>
            <span className="text-brand-dark dark:text-brand-cream">{comma}</span>
          </div>
        )
      }

      if (typeof value === 'string') {
        // Check if it's a URI
        const isUri = value.startsWith('http://') || value.startsWith('https://')
        return (
          <div key={key}>
            <span className="text-brand-dark/70 dark:text-brand-cream/70">{indentStr}</span>
            <span className={keyClass}>"{key}"</span>
            <span className="text-brand-dark dark:text-brand-cream">: </span>
            {isUri ? (
              <a
                href={value}
                target="_blank"
                rel="noopener noreferrer"
                className="text-green-600 dark:text-green-400 hover:underline inline-flex items-center gap-1"
              >
                "{value}"
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <span className="text-green-600 dark:text-green-400">"{value}"</span>
            )}
            <span className="text-brand-dark dark:text-brand-cream">{comma}</span>
          </div>
        )
      }

      if (typeof value === 'number' || typeof value === 'boolean') {
        return (
          <div key={key}>
            <span className="text-brand-dark/70 dark:text-brand-cream/70">{indentStr}</span>
            <span className={keyClass}>"{key}"</span>
            <span className="text-brand-dark dark:text-brand-cream">: </span>
            <span className="text-orange-600 dark:text-orange-400">{String(value)}</span>
            <span className="text-brand-dark dark:text-brand-cream">{comma}</span>
          </div>
        )
      }

      if (Array.isArray(value)) {
        if (value.length === 0) {
          return (
            <div key={key}>
              <span className="text-brand-dark/70 dark:text-brand-cream/70">{indentStr}</span>
              <span className={keyClass}>"{key}"</span>
              <span className="text-brand-dark dark:text-brand-cream">: []</span>
              <span className="text-brand-dark dark:text-brand-cream">{comma}</span>
            </div>
          )
        }
        return (
          <div key={key}>
            <span className="text-brand-dark/70 dark:text-brand-cream/70">{indentStr}</span>
            <span className={keyClass}>"{key}"</span>
            <span className="text-brand-dark dark:text-brand-cream">: [</span>
            {value.map((item, i) => {
              const itemComma = i < value.length - 1 ? ',' : ''
              if (typeof item === 'object' && item !== null) {
                return (
                  <div key={i}>
                    <span className="text-brand-dark/70 dark:text-brand-cream/70">{'  '.repeat(indent + 1)}</span>
                    <span className="text-brand-dark dark:text-brand-cream">{'{'}</span>
                    {renderJsonLd(item as Record<string, unknown>, indent + 2)}
                    <span className="text-brand-dark/70 dark:text-brand-cream/70">{'  '.repeat(indent + 1)}</span>
                    <span className="text-brand-dark dark:text-brand-cream">{'}'}{itemComma}</span>
                  </div>
                )
              }
              return (
                <div key={i}>
                  <span className="text-brand-dark/70 dark:text-brand-cream/70">{'  '.repeat(indent + 1)}</span>
                  <span className="text-green-600 dark:text-green-400">"{String(item)}"</span>
                  <span className="text-brand-dark dark:text-brand-cream">{itemComma}</span>
                </div>
              )
            })}
            <span className="text-brand-dark/70 dark:text-brand-cream/70">{indentStr}</span>
            <span className="text-brand-dark dark:text-brand-cream">]{comma}</span>
          </div>
        )
      }

      if (typeof value === 'object') {
        return (
          <div key={key}>
            <span className="text-brand-dark/70 dark:text-brand-cream/70">{indentStr}</span>
            <span className={keyClass}>"{key}"</span>
            <span className="text-brand-dark dark:text-brand-cream">: {'{'}</span>
            {renderJsonLd(value as Record<string, unknown>, indent + 1)}
            <span className="text-brand-dark/70 dark:text-brand-cream/70">{indentStr}</span>
            <span className="text-brand-dark dark:text-brand-cream">{'}'}{comma}</span>
          </div>
        )
      }

      return null
    })
  }

  const renderTurtle = (data: string): React.ReactNode => {
    return data.split('\n').map((line, index) => {
      // Parse Turtle syntax for highlighting
      let styledLine: React.ReactNode = line

      // Prefix declarations
      if (line.startsWith('@prefix') || line.startsWith('PREFIX')) {
        const match = line.match(/^(@prefix|PREFIX)\s+(\w+):\s+<([^>]+)>/)
        if (match) {
          styledLine = (
            <>
              <span className="text-purple-600 dark:text-purple-400">{match[1]}</span>
              <span className="text-brand-dark dark:text-brand-cream"> </span>
              <span className="text-brand-accent dark:text-brand-accent-light">{match[2]}:</span>
              <span className="text-brand-dark dark:text-brand-cream"> </span>
              <span className="text-green-600 dark:text-green-400">&lt;{match[3]}&gt;</span>
              <span className="text-brand-dark dark:text-brand-cream"> .</span>
            </>
          )
        }
      }
      // URI in angle brackets
      else if (line.includes('<http')) {
        styledLine = line.split(/(<[^>]+>)/).map((part, i) => {
          if (part.startsWith('<') && part.endsWith('>')) {
            const uri = part.slice(1, -1)
            return (
              <a
                key={i}
                href={uri}
                target="_blank"
                rel="noopener noreferrer"
                className="text-green-600 dark:text-green-400 hover:underline"
              >
                {part}
              </a>
            )
          }
          // Highlight prefixed URIs
          const prefixMatch = part.match(/(\w+):(\w+)/)
          if (prefixMatch) {
            return (
              <span key={i}>
                <span className="text-brand-accent dark:text-brand-accent-light">{prefixMatch[1]}:</span>
                <span className="text-cyan-600 dark:text-cyan-400">{prefixMatch[2]}</span>
              </span>
            )
          }
          return <span key={i}>{part}</span>
        })
      }
      // String literals
      else if (line.includes('"')) {
        styledLine = line.split(/("[^"]*"(?:@\w+|\^\^<[^>]+>)?)/).map((part, i) => {
          if (part.startsWith('"')) {
            return <span key={i} className="text-orange-600 dark:text-orange-400">{part}</span>
          }
          return <span key={i}>{part}</span>
        })
      }
      // Comments
      else if (line.trim().startsWith('#')) {
        styledLine = <span className="text-brand-dark/70 dark:text-brand-cream/70 italic">{line}</span>
      }

      return (
        <div key={index} className="whitespace-pre">
          {styledLine}
        </div>
      )
    })
  }

  const content = getCurrentContent()
  const previewLines = 10
  const lines = content.split('\n')
  const needsExpansion = lines.length > previewLines

  return (
    <div className={`rounded-xl border border-brand-border dark:border-earth-700 overflow-hidden ${className}`}>
      {/* Header */}
      <div className="bg-brand-cream dark:bg-earth-800 px-4 py-3 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Code className="w-4 h-4 text-brand-accent" aria-hidden="true" />
          <span className="font-medium text-brand-dark dark:text-brand-cream">{title}</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Format Switcher */}
          <div className="flex rounded-lg bg-brand-white dark:bg-brand-surface border border-brand-border dark:border-earth-700 overflow-hidden">
            <button
              onClick={() => setFormat('jsonld')}
              className={`px-3 py-1 text-sm font-medium transition-colors ${
                format === 'jsonld'
                  ? 'bg-brand-accent text-white'
                  : 'text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-700'
              }`}
            >
              JSON-LD
            </button>
            <button
              onClick={() => setFormat('turtle')}
              className={`px-3 py-1 text-sm font-medium transition-colors ${
                format === 'turtle'
                  ? 'bg-brand-accent text-white'
                  : 'text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-700'
              }`}
            >
              Turtle
            </button>
          </div>

          {/* Copy Button */}
          <button
            onClick={handleCopy}
            disabled={loading || !!error}
            className="p-2 rounded-lg hover:bg-brand-cream dark:hover:bg-earth-700 text-brand-dark/70 dark:text-brand-cream/70 disabled:opacity-50 transition-colors"
            title="Copy to clipboard"
          >
            {copied ? (
              <Check className="w-4 h-4 text-green-500" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="bg-brand-white dark:bg-brand-surface">
        {loading ? (
          <div className="p-4 text-center text-brand-dark/70 dark:text-brand-cream/70">
            Loading {format === 'jsonld' ? 'JSON-LD' : 'Turtle'} data...
          </div>
        ) : error ? (
          <div className="p-4 text-center text-red-600 dark:text-red-400">
            {error}
          </div>
        ) : (
          <>
            <pre className="p-4 text-sm font-mono overflow-x-auto max-h-96">
              {format === 'jsonld' && jsonLdData ? (
                <>
                  <span className="text-brand-dark dark:text-brand-cream">{'{'}</span>
                  {renderJsonLd(jsonLdData, 1)}
                  <span className="text-brand-dark dark:text-brand-cream">{'}'}</span>
                </>
              ) : format === 'turtle' && turtleData ? (
                isExpanded ? renderTurtle(turtleData) : renderTurtle(lines.slice(0, previewLines).join('\n'))
              ) : null}
            </pre>

            {needsExpansion && (
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full py-2 px-4 flex items-center justify-center gap-2 text-sm text-brand-accent hover:bg-brand-cream dark:hover:bg-earth-700 border-t border-brand-border dark:border-earth-700 transition-colors"
              >
                <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                {isExpanded ? 'Show less' : `Show all ${lines.length} lines`}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
