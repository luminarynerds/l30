/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from 'react'
import * as Sentry from '@sentry/browser'
import toast from 'react-hot-toast'
import {
  Printer,
  ExternalLink,
  Phone,
  MapPin,
  ChevronDown,
  ChevronRight,
  BookOpen,
} from 'lucide-react'
import { useTranslation } from '@/i18n'
import {
  getResourceGuide,
} from '@/api/domains/services/parent-onboarding-api'
import type {
  ResourceGuideSection,
  ResourceGuideItem,
} from '@/api/domains/services/parent-onboarding-api'

interface ParentResourceGuideProps {
  branchId?: number
}

export default function ParentResourceGuide({ branchId }: ParentResourceGuideProps) {
  const { t } = useTranslation()
  const [sections, setSections] = useState<ResourceGuideSection[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set())

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const data = await getResourceGuide()
        if (cancelled) return
        setSections(data)
        // Expand all sections by default
        setExpandedSections(new Set(data.map(s => s.id)))
      } catch (err) {
        Sentry.captureException(err)
        toast.error(t('errors.loadFailed', 'Failed to load resource guide'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [branchId, t])

  const toggleSection = (id: number) => {
    setExpandedSections(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const handlePrint = () => {
    window.print()
  }

  if (loading) {
    return (
      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 p-6 motion-safe:animate-pulse">
        <div className="h-6 bg-earth-200 dark:bg-earth-700 rounded w-1/3 mb-6" />
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i}>
              <div className="h-5 bg-earth-200 dark:bg-earth-700 rounded w-1/4 mb-2" />
              <div className="h-4 bg-earth-200 dark:bg-earth-700 rounded w-3/4" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Print-friendly styles */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .print-break { page-break-inside: avoid; }
          .print-section { border: 1px solid #e5e7eb; padding: 16px; margin-bottom: 12px; border-radius: 8px; }
          body { font-size: 12pt; color: #000; background: #fff; }
        }
      `}</style>

      <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-lsc-border dark:border-earth-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-lsc-orange" aria-hidden="true" />
            <h2 className="text-lg font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
              {t('parentOnboarding.resourceGuide', 'Parent Resource Guide')}
            </h2>
          </div>
          <button
            type="button"
            onClick={handlePrint}
            className="no-print flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-earth-600 dark:text-earth-400 hover:text-earth-800 dark:hover:text-earth-200 border border-lsc-border dark:border-earth-600 rounded-lg hover:bg-earth-50 dark:hover:bg-earth-700 transition-colors"
          >
            <Printer className="w-4 h-4" />
            {t('common.print', 'Print')}
          </button>
        </div>

        {/* Sections */}
        <div className="divide-y divide-earth-200 dark:divide-earth-700">
          {sections.length === 0 ? (
            <p className="p-5 text-sm text-earth-600 dark:text-earth-400 italic">
              {t('parentOnboarding.noResources', 'No resources available.')}
            </p>
          ) : (
            sections.map(section => {
              const isExpanded = expandedSections.has(section.id)
              return (
                <div key={section.id} className="print-section print-break">
                  {/* Section header */}
                  <button
                    type="button"
                    onClick={() => toggleSection(section.id)}
                    className="no-print w-full flex items-center justify-between p-4 hover:bg-earth-50 dark:hover:bg-earth-700/50 transition-colors text-left"
                  >
                    <div className="flex items-center gap-2">
                      {section.icon && (
                        <span className="text-lsc-orange" aria-hidden="true">
                          {section.icon}
                        </span>
                      )}
                      <h3 className="font-serif font-semibold text-lsc-dark dark:text-lsc-cream">
                        {section.title}
                      </h3>
                      <span className="text-xs text-earth-600 dark:text-earth-400 ml-1">
                        ({section.items.length})
                      </span>
                    </div>
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-earth-600" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-earth-600" />
                    )}
                  </button>

                  {/* Print-only header (always visible) */}
                  <div className="hidden print:block p-4 pb-0">
                    <h3 className="font-serif font-semibold text-earth-900">
                      {section.title}
                    </h3>
                  </div>

                  {/* Section description */}
                  {section.description && isExpanded && (
                    <p className="px-4 pb-2 text-sm text-earth-600 dark:text-earth-400">
                      {section.description}
                    </p>
                  )}

                  {/* Items */}
                  {isExpanded && (
                    <div className="px-4 pb-4 space-y-3">
                      {section.items.map(item => (
                        <ResourceItem key={item.id} item={item} />
                      ))}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
    </>
  )
}

function ResourceItem({ item }: { item: ResourceGuideItem }) {
  return (
    <div className="bg-earth-50 dark:bg-earth-700/50 rounded-lg p-3 print-break">
      <h4 className="text-sm font-semibold text-earth-800 dark:text-earth-200">
        {item.title}
      </h4>

      {item.description && (
        <p className="text-sm text-earth-600 dark:text-earth-400 mt-1">
          {item.description}
        </p>
      )}

      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-earth-600 dark:text-earth-400">
        {item.phone && (
          <a
            href={`tel:${item.phone}`}
            className="flex items-center gap-1 hover:text-lsc-orange transition-colors"
          >
            <Phone className="w-3 h-3" />
            {item.phone}
          </a>
        )}
        {item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 hover:text-lsc-orange transition-colors"
          >
            <ExternalLink className="w-3 h-3" />
            Website
          </a>
        )}
        {item.address && (
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {item.address}
          </span>
        )}
      </div>

      {item.eligibility && (
        <p className="text-xs text-earth-600 dark:text-earth-400 mt-1.5">
          <span className="font-medium">Eligibility:</span> {item.eligibility}
        </p>
      )}

      {item.notes && (
        <p className="text-xs text-earth-600 dark:text-earth-400 mt-1 italic">
          {item.notes}
        </p>
      )}
    </div>
  )
}
