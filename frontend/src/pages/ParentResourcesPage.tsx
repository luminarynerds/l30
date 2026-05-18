/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery } from '@tanstack/react-query'
import * as Sentry from "@/lib/sentry-lazy"
import {
  Loader2,
  BookOpen,
  Phone,
  MapPin,
  ExternalLink,
  Printer,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Heart,
} from 'lucide-react'
import {
  getResourceGuide,
  type ResourceGuideSection,
  type ResourceGuideItem,
} from '@/api/parent-onboarding-api'
import { useTranslation } from '@/i18n'
import { useState } from 'react'
import { AdminShell } from '../components/shells/AdminShell'

const SECTION_ICONS: Record<string, React.ReactNode> = {
  health: <Heart className="w-5 h-5 text-status-danger-500" />,
  education: <BookOpen className="w-5 h-5 text-status-info-500" />,
}

export default function ParentResourcesPage() {
  const { t } = useTranslation()
  const [expandedSections, setExpandedSections] = useState<Set<number>>(new Set())

  const {
    data: sections,
    isLoading,
    error,
  } = useQuery<ResourceGuideSection[]>({
    queryKey: ['parent-onboarding-resource-guide'],
    queryFn: getResourceGuide,
  })

  if (error) {
    Sentry.captureException(error)
  }

  function toggleSection(sectionId: number) {
    setExpandedSections((prev) => {
      const next = new Set(prev)
      if (next.has(sectionId)) {
        next.delete(sectionId)
      } else {
        next.add(sectionId)
      }
      return next
    })
  }

  function expandAll() {
    if (sections) {
      setExpandedSections(new Set(sections.map((s) => s.id)))
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-rose" />
      </div>
    )
  }

  if (error || !sections) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-xl p-6 text-center">
          <AlertTriangle className="w-8 h-8 text-status-danger-500 mx-auto mb-2" />
          <p className="text-status-danger-700 dark:text-status-danger-300">{t('Failed to load resources')}</p>
        </div>
      </div>
    )
  }

  return (
    <AdminShell title="Parent Resources">
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2 print:mb-8">
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          {t('Welcome to Parenthood')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70 max-w-2xl mx-auto">
          {t('Your guide to local resources, services, and support for new and expecting parents in our community.')}
        </p>
        <div className="flex items-center justify-center gap-3 print:hidden">
          <button
            onClick={expandAll}
            className="text-sm text-lsc-rose hover:text-lsc-rose/80 transition-colors"
          >
            {t('Expand All')}
          </button>
          <span className="text-lsc-dark/30 dark:text-lsc-cream/60">|</span>
          <button
            onClick={() => setExpandedSections(new Set())}
            className="text-sm text-lsc-rose hover:text-lsc-rose/80 transition-colors"
          >
            {t('Collapse All')}
          </button>
          <span className="text-lsc-dark/30 dark:text-lsc-cream/60">|</span>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 text-sm text-lsc-dark/70 dark:text-lsc-cream/70 hover:text-lsc-dark dark:hover:text-lsc-cream transition-colors"
          >
            <Printer className="w-4 h-4" />
            {t('Print')}
          </button>
        </div>
      </div>

      {/* Sections */}
      {sections.length === 0 ? (
        <div className="text-center py-12">
          <BookOpen className="w-12 h-12 text-lsc-dark/20 dark:text-lsc-cream/60 mx-auto mb-3" />
          <p className="text-lsc-dark/70 dark:text-lsc-cream/60">{t('No resources available yet')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((section) => {
            const isExpanded = expandedSections.has(section.id)
            return (
              <div
                key={section.id}
                className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 overflow-hidden print:border-none print:shadow-none"
              >
                <button
                  onClick={() => toggleSection(section.id)}
                  className="w-full flex items-center justify-between p-5 text-left hover:bg-lsc-cream/50 dark:hover:bg-earth-700/30 transition-colors print:hover:bg-transparent"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-lsc-cream dark:bg-earth-700/50 rounded-lg print:bg-transparent">
                      {SECTION_ICONS[section.icon ?? ''] ?? <BookOpen className="w-5 h-5 text-lsc-rose" />}
                    </div>
                    <div>
                      <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
                        {section.title}
                      </h2>
                      {section.description && (
                        <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mt-0.5">
                          {section.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="print:hidden">
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/50" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/50" />
                    )}
                  </div>
                </button>

                {(isExpanded || false) && (
                  <div className="border-t border-lsc-border dark:border-earth-700 print:border-t-0">
                    {section.items.length === 0 ? (
                      <p className="p-5 text-sm text-lsc-dark/70 dark:text-lsc-cream/60">
                        {t('No items in this section')}
                      </p>
                    ) : (
                      <div className="divide-y divide-lsc-border dark:divide-earth-700">
                        {section.items.map((item: ResourceGuideItem) => (
                          <div key={item.id} className="p-5">
                            <h3 className="text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-1">
                              {item.title}
                            </h3>
                            {item.description && (
                              <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
                                {item.description}
                              </p>
                            )}
                            <div className="flex flex-wrap gap-3 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
                              {item.phone && (
                                <a
                                  href={`tel:${item.phone}`}
                                  className="flex items-center gap-1 hover:text-lsc-rose transition-colors"
                                >
                                  <Phone className="w-3.5 h-3.5" />
                                  {item.phone}
                                </a>
                              )}
                              {item.address && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5" />
                                  {item.address}
                                </span>
                              )}
                              {item.url && (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-1 hover:text-lsc-rose transition-colors"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  {t('Website')}
                                </a>
                              )}
                            </div>
                            {item.eligibility && (
                              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mt-2">
                                <span className="font-medium">{t('Eligibility')}:</span> {item.eligibility}
                              </p>
                            )}
                            {item.notes && (
                              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/60 mt-1 italic">
                                {item.notes}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
    </AdminShell>
  )
}
