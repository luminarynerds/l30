/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * BibframeWorkDetail Component
 *
 * Displays detailed information about a BIBFRAME Work entity,
 * including its instances, contributors, subjects, and linked data.
 */

import { useState, useEffect } from 'react'
import {
  BookOpen,
  Users,
  Tag,
  Link,
  ExternalLink,
  ChevronRight,
  Globe,
  Calendar,
  Building,
  Loader2,
} from 'lucide-react'
import LinkedDataViewer from './LinkedDataViewer'
import {
  BibframeWork,
  BibframeInstance,
  getWork,
  getInstances,
  getWorkJsonLd,
  getWorkTurtle,
  formatWorkType,
  formatInstanceType,
  formatCarrierType,
  getAuthorityUrl,
} from '@/api/linked-data-api'

interface BibframeWorkDetailProps {
  /** Work ID to display */
  workId: number
  /** Authentication token */
  token?: string
  /** Additional CSS classes */
  className?: string
  /** Callback when an instance is clicked */
  onInstanceClick?: (instance: BibframeInstance) => void
}

/**
 * Detailed view of a BIBFRAME Work with its relationships
 */
export default function BibframeWorkDetail({
  workId,
  token,
  className = '',
  onInstanceClick,
}: BibframeWorkDetailProps): React.ReactElement {
  const [work, setWork] = useState<BibframeWork | null>(null)
  const [instances, setInstances] = useState<BibframeInstance[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'overview' | 'instances' | 'linkeddata'>('overview')

  useEffect(() => {
    loadWork()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workId])

  const loadWork = async () => {
    setLoading(true)
    setError(null)

    try {
      const [workData, instancesData] = await Promise.all([
        getWork(workId, { includeInstances: true, includeAuthorities: true }, token),
        getInstances({ work_id: workId }, token),
      ])
      setWork(workData)
      setInstances(instancesData.items)
    } catch (_err) {
      setError(_err instanceof Error ? _err.message : 'Failed to load work')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className={`flex items-center justify-center p-8 ${className}`}>
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-lsc-rose" />
        <span className="ml-2 text-lsc-dark dark:text-lsc-cream">Loading work details...</span>
      </div>
    )
  }

  if (error || !work) {
    return (
      <div className={`p-8 text-center text-status-danger-600 dark:text-status-danger-400 ${className}`}>
        {error || 'Work not found'}
      </div>
    )
  }

  return (
    <div className={`bg-lsc-white dark:bg-earth-800 rounded-xl shadow-md overflow-hidden ${className}`}>
      {/* Header */}
      <div className="bg-gradient-to-r from-lsc-rose to-lsc-rose/80 px-6 py-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2 py-1 text-xs font-medium bg-lsc-white dark:bg-earth-800/20 text-white rounded-lg">
                {formatWorkType(work.work_type)}
              </span>
              {work.language && (
                <span className="px-2 py-1 text-xs font-medium bg-lsc-white dark:bg-earth-800/20 text-white rounded-lg flex items-center gap-1">
                  <Globe className="w-3 h-3" />
                  {work.language.toUpperCase()}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-serif font-semibold text-white mb-1">{work.title}</h1>
            {work.subtitle && (
              <p className="text-white/80 text-lg">{work.subtitle}</p>
            )}
            {work.uri && (
              <a
                href={work.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 mt-2 text-sm text-white/70 hover:text-white"
              >
                <Link className="w-3 h-3" />
                {work.uri}
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-lsc-border dark:border-earth-700">
        <nav className="flex">
          {(['overview', 'instances', 'linkeddata'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
                activeTab === tab
                  ? 'border-lsc-rose text-lsc-rose'
                  : 'border-transparent text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream'
              }`}
            >
              {tab === 'overview' && 'Overview'}
              {tab === 'instances' && `Instances (${instances.length})`}
              {tab === 'linkeddata' && 'Linked Data'}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="p-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Summary */}
            {work.summary && (
              <div>
                <h3 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">Summary</h3>
                <p className="text-lsc-dark dark:text-lsc-cream">{work.summary}</p>
              </div>
            )}

            {/* Contributors */}
            {work.contributors && work.contributors.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Contributors
                </h3>
                <div className="flex flex-wrap gap-2">
                  {work.contributors.map((contributor) => (
                    <div
                      key={contributor.id}
                      className="px-3 py-2 bg-lsc-cream dark:bg-lsc-brown rounded-lg"
                    >
                      <span className="text-lsc-dark dark:text-lsc-cream font-medium">{contributor.name}</span>
                      <span className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm ml-2">
                        ({contributor.contributor_type})
                      </span>
                      {contributor.viaf_id && (
                        <a
                          href={getAuthorityUrl('viaf', contributor.viaf_id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-2 text-xs text-lsc-rose hover:underline"
                        >
                          VIAF
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Subjects */}
            {work.subjects && work.subjects.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-3 flex items-center gap-2">
                  <Tag className="w-4 h-4" />
                  Subjects
                </h3>
                <div className="flex flex-wrap gap-2">
                  {work.subjects.map((subject) => (
                    <span
                      key={subject.id}
                      className="px-3 py-1 bg-earth-100 dark:bg-earth-800/30 text-lsc-rose dark:text-lsc-rose-light rounded-full text-sm"
                    >
                      {subject.label}
                      {subject.lcsh_id && (
                        <a
                          href={getAuthorityUrl('lcsh', subject.lcsh_id)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-1 hover:underline"
                        >
                          <ExternalLink className="w-3 h-3 inline" />
                        </a>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Classification */}
            {(work.dewey_classification || work.lc_classification) && (
              <div className="grid grid-cols-2 gap-4">
                {work.dewey_classification && (
                  <div>
                    <h3 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                      Dewey Classification
                    </h3>
                    <span className="font-mono text-lsc-dark dark:text-lsc-cream">{work.dewey_classification}</span>
                  </div>
                )}
                {work.lc_classification && (
                  <div>
                    <h3 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                      LC Classification
                    </h3>
                    <span className="font-mono text-lsc-dark dark:text-lsc-cream">{work.lc_classification}</span>
                  </div>
                )}
              </div>
            )}

            {/* Series */}
            {work.series_title && (
              <div>
                <h3 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">Series</h3>
                <p className="text-lsc-dark dark:text-lsc-cream">
                  {work.series_title}
                  {work.series_number && <span className="ml-2">#{work.series_number}</span>}
                </p>
              </div>
            )}

            {/* Genre/Form */}
            {work.genre_form && work.genre_form.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">Genre/Form</h3>
                <div className="flex flex-wrap gap-2">
                  {work.genre_form.map((genre, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-1 bg-category-100 dark:bg-category-900/30 text-category-700 dark:text-category-300 rounded text-sm"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Origin Info */}
            {(work.origin_date || work.origin_place) && (
              <div className="flex gap-6">
                {work.origin_date && (
                  <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                    <Calendar className="w-4 h-4" />
                    <span>{work.origin_date}</span>
                  </div>
                )}
                {work.origin_place && (
                  <div className="flex items-center gap-2 text-lsc-dark/70 dark:text-lsc-cream/70">
                    <Building className="w-4 h-4" />
                    <span>{work.origin_place}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'instances' && (
          <div className="space-y-4">
            {instances.length === 0 ? (
              <p className="text-center text-lsc-dark/70 dark:text-lsc-cream/70 py-8">
                No instances found for this work.
              </p>
            ) : (
               
               
              instances.map((instance) => (
                 
                <div
                  key={instance.id}
                  tabIndex={onInstanceClick ? 0 : undefined}
                  role={onInstanceClick ? "button" : undefined}
                  onKeyDown={(e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onInstanceClick?.(instance); } }}
                  onClick={() => onInstanceClick?.(instance)}
                  className={`p-4 border border-lsc-border dark:border-earth-700 rounded-lg hover:border-lsc-rose/50 transition-colors ${
                    onInstanceClick ? 'cursor-pointer' : ''
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <BookOpen className="w-4 h-4 text-lsc-rose" />
                        <span className="font-medium text-lsc-dark dark:text-lsc-cream">
                          {instance.title}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        <span className="px-2 py-0.5 bg-lsc-cream dark:bg-lsc-brown rounded">
                          {formatInstanceType(instance.instance_type)}
                        </span>
                        <span className="px-2 py-0.5 bg-lsc-cream dark:bg-lsc-brown rounded">
                          {formatCarrierType(instance.carrier_type)}
                        </span>
                        {instance.isbn_13 && (
                          <span className="font-mono">ISBN: {instance.isbn_13}</span>
                        )}
                      </div>
                      {instance.publisher && (
                        <p className="mt-2 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                          {instance.publisher}
                          {instance.publication_year && `, ${instance.publication_year}`}
                        </p>
                      )}
                    </div>
                    {onInstanceClick && (
                      <ChevronRight className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'linkeddata' && (
          <LinkedDataViewer
            fetchJsonLd={() => getWorkJsonLd(workId)}
            fetchTurtle={() => getWorkTurtle(workId)}
            title="BIBFRAME Work"
          />
        )}
      </div>
    </div>
  )
}
