import * as Sentry from "@sentry/browser"
/**
 * SparqlQueryBuilder Component
 *
 * Interactive SPARQL query builder with syntax highlighting,
 * example queries, and results display.
 */

import { useState, useEffect, useCallback } from 'react'
import { COPY_FEEDBACK_DURATION_MS } from '@/constants/timeouts'
import {
  Play,
  Copy,
  Check,
  ChevronDown,
  Download,
  Table,
  Code,
  AlertCircle,
  Loader2,
  HelpCircle,
} from 'lucide-react'
import {
  executeSparql,
  getSparqlPrefixes,
  getSparqlExamples,
  type SparqlResults,
  type SparqlBinding,
} from '@/api/linked-data-api'
import { useTranslation } from '@/i18n'

interface SparqlQueryBuilderProps {
  /** Initial query to display */
  initialQuery?: string
  /** Additional CSS classes */
  className?: string
}

interface ExampleQuery {
  name: string
  description: string
  query: string
}

/**
 * Interactive SPARQL query builder and executor
 */
export default function SparqlQueryBuilder({
  initialQuery,
  className = '',
}: SparqlQueryBuilderProps): React.ReactElement {
  const { t } = useTranslation()
  const [query, setQuery] = useState(initialQuery || '')
  const [results, setResults] = useState<SparqlResults | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [prefixes, setPrefixes] = useState<Record<string, string>>({})
  const [examples, setExamples] = useState<ExampleQuery[]>([])
  const [showExamples, setShowExamples] = useState(false)
  const [showPrefixes, setShowPrefixes] = useState(false)
  const [resultFormat, setResultFormat] = useState<'table' | 'json'>('table')
  const [downloadFormat, setDownloadFormat] = useState<'json' | 'csv'>('json')

  useEffect(() => {
    loadPrefixesAndExamples()
  }, [])

  const loadPrefixesAndExamples = async () => {
    try {
      const [prefixData, exampleData] = await Promise.all([
        getSparqlPrefixes(),
        getSparqlExamples(),
      ])
      setPrefixes(prefixData.prefixes)
      setExamples(exampleData.examples)

      // Set initial query if not provided
      if (!initialQuery && exampleData.examples.length > 0) {
        setQuery(exampleData.examples[0]!.query)
      }
    } catch (_err) {
      Sentry.captureException(_err instanceof Error ? _err : new Error(String(_err)))
    }
  }

  const executeQuery = useCallback(async () => {
    if (!query.trim()) {
      setError('Please enter a query')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const result = await executeSparql(query)
      if (result.error) {
        setError(result.error)
        setResults(null)
      } else {
        setResults(result)
      }
    } catch (_err) {
      setError(_err instanceof Error ? _err.message : 'Query execution failed')
      setResults(null)
    } finally {
      setLoading(false)
    }
  }, [query])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Ctrl/Cmd + Enter to execute
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      executeQuery()
    }
  }

  const copyQuery = async () => {
    try {
      await navigator.clipboard.writeText(query)
      setCopied(true)
      setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION_MS)
    } catch {
      // Fallback
      const textarea = document.createElement('textarea')
      textarea.value = query
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      setCopied(true)
      setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION_MS)
    }
  }

  const downloadResults = () => {
    if (!results) return

    let content: string
    let mimeType: string
    let extension: string

    if (downloadFormat === 'json') {
      content = JSON.stringify(results, null, 2)
      mimeType = 'application/json'
      extension = 'json'
    } else {
      // CSV
      const vars = results.head.vars
      const rows = [vars.join(',')]
      for (const binding of results.results.bindings) {
        const row = vars.map((v) => {
          const value = binding[v]?.value || ''
          // Escape CSV
          if (value.includes(',') || value.includes('"') || value.includes('\n')) {
            return `"${value.replace(/"/g, '""')}"`
          }
          return value
        })
        rows.push(row.join(','))
      }
      content = rows.join('\n')
      mimeType = 'text/csv'
      extension = 'csv'
    }

    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sparql-results.${extension}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const loadExample = (example: ExampleQuery) => {
    setQuery(example.query)
    setShowExamples(false)
  }

  const insertPrefix = (prefix: string, uri: string) => {
    const prefixLine = `PREFIX ${prefix}: <${uri}>\n`
    if (!query.includes(prefixLine)) {
      setQuery(prefixLine + query)
    }
    setShowPrefixes(false)
  }

  const renderValue = (binding: SparqlBinding): React.ReactNode => {
    if (binding.type === 'uri') {
      return (
        <a
          href={binding.value}
          target="_blank"
          rel="noopener noreferrer"
          className="text-brand-accent dark:text-brand-accent-light hover:underline break-all"
        >
          {binding.value}
        </a>
      )
    }

    if (binding['xml:lang']) {
      return (
        <span>
          {binding.value}
          <span className="text-xs text-brand-dark/70 dark:text-brand-cream/70 ml-1">
            @{binding['xml:lang']}
          </span>
        </span>
      )
    }

    if (binding.datatype) {
      return (
        <span>
          {binding.value}
          <span className="text-xs text-brand-dark/70 dark:text-brand-cream/70 ml-1">
            ^^{binding.datatype.split('#').pop()}
          </span>
        </span>
      )
    }

    return binding.value
  }

  return (
    <div className={`bg-brand-white dark:bg-earth-800 rounded-xl shadow-md overflow-hidden ${className}`}>
      {/* Header */}
      <div className="bg-brand-cream dark:bg-earth-900 px-4 py-3 border-b border-brand-border dark:border-earth-700 flex items-center justify-between">
        <h2 className="font-medium text-brand-dark dark:text-brand-cream flex items-center gap-2">
          <Code className="w-5 h-5 text-brand-accent" />
          SPARQL Query Builder
        </h2>

        <div className="flex items-center gap-2">
          {/* Prefixes dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowPrefixes(!showPrefixes)}
              className="px-3 py-1.5 text-sm flex items-center gap-1 rounded-lg hover:bg-brand-white dark:hover:bg-brand-surface text-brand-dark/70 dark:text-brand-cream/70 transition-colors"
            >
              Prefixes
              <ChevronDown className={`w-4 h-4 transition-transform ${showPrefixes ? 'rotate-180' : ''}`} />
            </button>

            {showPrefixes && (
              <div className="absolute right-0 mt-1 w-80 bg-brand-white dark:bg-earth-800 rounded-lg shadow-lg border border-brand-border dark:border-earth-700 z-20 max-h-64 overflow-auto">
                {Object.entries(prefixes).map(([prefix, uri]) => (
                  <button
                    key={prefix}
                    onClick={() => insertPrefix(prefix, uri)}
                    className="w-full px-3 py-2 text-left hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors"
                  >
                    <span className="font-mono text-sm text-brand-accent">{prefix}:</span>
                    <span className="text-xs text-brand-dark/70 dark:text-brand-cream/70 ml-2 break-all">
                      {uri}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Examples dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowExamples(!showExamples)}
              className="px-3 py-1.5 text-sm flex items-center gap-1 rounded-lg hover:bg-brand-white dark:hover:bg-brand-surface text-brand-dark/70 dark:text-brand-cream/70 transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
              Examples
              <ChevronDown className={`w-4 h-4 transition-transform ${showExamples ? 'rotate-180' : ''}`} />
            </button>

            {showExamples && (
              <div className="absolute right-0 mt-1 w-80 bg-brand-white dark:bg-earth-800 rounded-lg shadow-lg border border-brand-border dark:border-earth-700 z-20">
                {examples.map((example, idx) => (
                  <button
                    key={idx}
                    onClick={() => loadExample(example)}
                    className="w-full px-4 py-3 text-left hover:bg-brand-cream dark:hover:bg-brand-surface transition-colors border-b border-brand-border dark:border-earth-700 last:border-b-0"
                  >
                    <div className="font-medium text-brand-dark dark:text-brand-cream text-sm">
                      {example.name}
                    </div>
                    <div className="text-xs text-brand-dark/70 dark:text-brand-cream/70 mt-0.5">
                      {example.description}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Query Editor */}
      <div className="p-4 border-b border-brand-border dark:border-earth-700">
        <div className="relative">
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('components.linkedData.sparqlQueryBuilder.enterYourSparqlQueryHere')}
            className="w-full h-48 font-mono text-sm p-4 bg-brand-cream/50 dark:bg-brand-surface rounded-lg border border-brand-border dark:border-earth-700 text-brand-dark dark:text-brand-cream resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
            spellCheck={false}
          />

          {/* Keyboard hint */}
          <div className="absolute bottom-2 right-2 text-xs text-brand-dark/60 dark:text-brand-cream/70">
            Press Ctrl+Enter to execute
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-2">
            <button
              onClick={executeQuery}
              disabled={loading || !query.trim()}
              className="px-4 py-2 bg-brand-accent hover:bg-brand-accent/90 disabled:bg-brand-accent/50 disabled:cursor-not-allowed text-white rounded-lg font-medium flex items-center gap-2 transition-colors"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              Execute
            </button>

            <button
              onClick={copyQuery}
              className="px-3 py-2 rounded-lg hover:bg-brand-cream dark:hover:bg-brand-surface text-brand-dark/70 dark:text-brand-cream/70 transition-colors"
              title="Copy query"
            >
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="p-4">
        {error && (
          <div className="flex items-start gap-2 p-4 bg-red-50 dark:bg-red-900/20 rounded-lg mb-4">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="text-red-700 dark:text-red-400 text-sm">{error}</div>
          </div>
        )}

        {results && !error && (
          <>
            {/* Results header */}
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm text-brand-dark/70 dark:text-brand-cream/70">
                {results.results.bindings.length} results
              </div>

              <div className="flex items-center gap-2">
                {/* View toggle */}
                <div className="flex rounded-lg bg-brand-cream dark:bg-brand-surface border border-brand-border dark:border-earth-700 overflow-hidden">
                  <button
                    onClick={() => setResultFormat('table')}
                    className={`px-3 py-1 text-sm flex items-center gap-1 transition-colors ${
                      resultFormat === 'table'
                        ? 'bg-brand-accent text-white'
                        : 'text-brand-dark dark:text-brand-cream hover:bg-brand-white dark:hover:bg-earth-700'
                    }`}
                  >
                    <Table className="w-3 h-3" />
                    Table
                  </button>
                  <button
                    onClick={() => setResultFormat('json')}
                    className={`px-3 py-1 text-sm flex items-center gap-1 transition-colors ${
                      resultFormat === 'json'
                        ? 'bg-brand-accent text-white'
                        : 'text-brand-dark dark:text-brand-cream hover:bg-brand-white dark:hover:bg-earth-700'
                    }`}
                  >
                    <Code className="w-3 h-3" />
                    JSON
                  </button>
                </div>

                {/* Download */}
                <div className="flex items-center gap-1">
                  <select
                    value={downloadFormat}
                    onChange={(e) => setDownloadFormat(e.target.value as 'json' | 'csv')}
                    className="px-2 py-1 text-sm rounded-l-lg border border-r-0 border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream"
                  >
                    <option value="json">JSON</option>
                    <option value="csv">CSV</option>
                  </select>
                  <button
                    onClick={downloadResults}
                    className="px-3 py-1 text-sm rounded-r-lg border border-brand-border dark:border-earth-700 bg-brand-white dark:bg-brand-surface text-brand-dark dark:text-brand-cream hover:bg-brand-cream dark:hover:bg-earth-700 transition-colors flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    Download
                  </button>
                </div>
              </div>
            </div>

            {/* Results content */}
            {resultFormat === 'table' ? (
              <div className="overflow-x-auto border border-brand-border dark:border-earth-700 rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-brand-cream dark:bg-brand-surface">
                    <tr>
                      {results.head.vars.map((v) => (
                        <th
                          key={v}
                          className="px-4 py-2 text-left font-medium text-brand-dark dark:text-brand-cream border-b border-brand-border dark:border-earth-700"
                        >
                          ?{v}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {results.results.bindings.map((binding, idx) => (
                      <tr
                        key={idx}
                        className="hover:bg-brand-cream/50 dark:hover:bg-brand-surface/50"
                      >
                        {results.head.vars.map((v) => (
                          <td
                            key={v}
                            className="px-4 py-2 text-brand-dark dark:text-brand-cream border-b border-brand-border dark:border-earth-700"
                          >
                            {binding[v] ? renderValue(binding[v]) : '-'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <pre className="p-4 bg-brand-cream/50 dark:bg-brand-surface rounded-lg overflow-x-auto text-sm font-mono text-brand-dark dark:text-brand-cream">
                {JSON.stringify(results, null, 2)}
              </pre>
            )}
          </>
        )}

        {!results && !error && !loading && (
          <div className="text-center text-brand-dark/70 dark:text-brand-cream/70 py-8">
            Enter a SPARQL query and click Execute to see results
          </div>
        )}
      </div>
    </div>
  )
}
