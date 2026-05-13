/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/* eslint-disable no-case-declarations */
import React, { useState } from 'react'
import {
  History,
  Search,
  Copy,
  Calendar,
  AlertCircle,
  CheckCircle,
  TrendingUp,
} from 'lucide-react'
import { t } from '@/i18n'
import { parseDate } from '@/utils/format-utils'

interface HistoricalClosure {
  id: number
  reason: string
  startDate: string
  endDate: string
  duration: number
  impact: 'low' | 'medium' | 'high'
  patronsAffected: number
  eventsAffected: number
  successRating: number // 1-5
  notes?: string
}

interface ClosureHistoryBrowserProps {
  closures: HistoricalClosure[]
  onSelectReason?: (reason: string) => void
}

type SortBy = 'date' | 'impact' | 'duration' | 'success'
type ImpactFilter = 'all' | 'low' | 'medium' | 'high'

export const ClosureHistoryBrowser: React.FC<ClosureHistoryBrowserProps> = ({
  closures,
  onSelectReason,
}) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [impactFilter, setImpactFilter] = useState<ImpactFilter>('all')
  const [sortBy, setSortBy] = useState<SortBy>('date')
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const filteredClosures = closures
    .filter(
      (c) =>
        c.reason.toLowerCase().includes(searchTerm.toLowerCase()) &&
        (impactFilter === 'all' || c.impact === impactFilter)
    )
    .sort((a, b) => {
      switch (sortBy) {
        case 'date':
          return new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
        case 'impact':
          const impactOrder = { high: 3, medium: 2, low: 1 }
          return impactOrder[b.impact] - impactOrder[a.impact]
        case 'duration':
          return b.duration - a.duration
        case 'success':
          return b.successRating - a.successRating
        default:
          return 0
      }
    })

  const stats = {
    total: closures.length,
    avgDuration:
      closures.length > 0
        ? Math.round(
            closures.reduce((sum, c) => sum + c.duration, 0) / closures.length
          )
        : 0,
    highImpact: closures.filter((c) => c.impact === 'high').length,
    avgSuccess:
      closures.length > 0
        ? (
            closures.reduce((sum, c) => sum + c.successRating, 0) / closures.length
          ).toFixed(1)
        : 0,
  }

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'high':
        return 'bg-status-danger-100 dark:bg-status-danger-900/30 text-status-danger-800 dark:text-status-danger-300'
      case 'medium':
        return 'bg-status-warning-100 dark:bg-status-warning-900/30 text-status-warning-800 dark:text-status-warning-300'
      case 'low':
        return 'bg-status-success-100 dark:bg-status-success-900/30 text-status-success-800 dark:text-status-success-300'
      default:
        return 'bg-earth-100 dark:bg-earth-700 text-earth-800 dark:text-earth-100'
    }
  }

  const getImpactIcon = (impact: string) => {
    switch (impact) {
      case 'high':
        return <AlertCircle className="w-4 h-4" />
      case 'medium':
        return <TrendingUp className="w-4 h-4" />
      case 'low':
        return <CheckCircle className="w-4 h-4" />
      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded-lg p-4">
          <p className="text-xs font-medium text-lsc-rose dark:text-lsc-rose-light uppercase">
            Total Closures
          </p>
          <p className="text-2xl font-bold text-earth-900 dark:text-earth-200 mt-1">{stats.total}</p>
        </div>

        <div className="bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded-lg p-4">
          <p className="text-xs font-medium text-status-warning-600 dark:text-status-warning-400 uppercase">
            Avg Duration
          </p>
          <p className="text-2xl font-bold text-status-warning-900 dark:text-status-warning-100 mt-1">
            {stats.avgDuration} hrs
          </p>
        </div>

        <div className="bg-status-danger-50 dark:bg-status-danger-900/20 border border-status-danger-200 dark:border-status-danger-800 rounded-lg p-4">
          <p className="text-xs font-medium text-status-danger-600 dark:text-status-danger-400 uppercase">
            High Impact
          </p>
          <p className="text-2xl font-bold text-status-danger-900 dark:text-status-danger-100 mt-1">
            {stats.highImpact}
          </p>
        </div>

        <div className="bg-status-success-50 dark:bg-status-success-900/20 border border-status-success-200 dark:border-status-success-800 rounded-lg p-4">
          <p className="text-xs font-medium text-status-success-600 dark:text-status-success-400 uppercase">
            Avg Success
          </p>
          <p className="text-2xl font-bold text-status-success-900 dark:text-status-success-100 mt-1">
            {stats.avgSuccess}/5
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg p-4 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70" />
          <input
            type="text"
            placeholder={t('placeholder.closure-management.searchClosureReasons')}
            aria-label={t('aria.closure-management.searchClosureReasons')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-lsc-border dark:border-earth-700 rounded focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light dark:bg-earth-700 dark:text-lsc-cream"
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
              Impact Filter
            </label>
            <select
              value={impactFilter}
              onChange={(e) => setImpactFilter(e.target.value as ImpactFilter)}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light text-sm dark:bg-earth-700 dark:text-lsc-cream"
            >
              <option value="all">All</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">
              Sort By
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded focus:outline-none focus:ring-2 focus:ring-lsc-rose dark:focus:ring-lsc-rose-light text-sm dark:bg-earth-700 dark:text-lsc-cream"
            >
              <option value="date">Date (Recent)</option>
              <option value="impact">Impact (High)</option>
              <option value="duration">Duration (Long)</option>
              <option value="success">Success (High)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Closure History List */}
      <div className="space-y-3">
        {filteredClosures.length === 0 ? (
          <div className="text-center py-12 bg-earth-50 dark:bg-earth-900 border border-lsc-border dark:border-earth-700 rounded-lg">
            <History className="w-12 h-12 text-lsc-dark/70 dark:text-lsc-cream/70 mx-auto mb-3" />
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 font-medium">No closures found</p>
            <p className="text-lsc-dark/70 dark:text-lsc-cream/70 text-sm mt-1">
              Try adjusting your filters or search terms
            </p>
          </div>
        ) : (
          filteredClosures.map((closure) => (
            <div
              key={closure.id}
              className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg overflow-hidden hover:shadow-md transition"
            >
              <button
                onClick={() =>
                  setExpandedId(expandedId === closure.id ? null : closure.id)
                }
                className="w-full p-4 text-left"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="font-serif font-bold text-lsc-dark dark:text-lsc-cream">
                        {closure.reason}
                      </h4>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${getImpactColor(
                          closure.impact
                        )}`}
                      >
                        {getImpactIcon(closure.impact)}
                        {closure.impact.charAt(0).toUpperCase() +
                          closure.impact.slice(1)}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-4 text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {parseDate(closure.startDate)?.toLocaleDateString() ?? '-'} -{' '}
                        {parseDate(closure.endDate)?.toLocaleDateString() ?? '-'}
                      </div>
                      <div>
                        <span className="font-medium">{closure.duration}</span> hrs
                      </div>
                      <div>
                        <span className="font-medium">{closure.patronsAffected}</span>{' '}
                        patrons
                      </div>
                      <div>
                        <span className="font-medium">{closure.eventsAffected}</span>{' '}
                        events
                      </div>
                      <div>
                        ⭐ {closure.successRating.toFixed(1)}/5
                      </div>
                    </div>
                  </div>

                  {onSelectReason && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelectReason(closure.reason)
                      }}
                      className="ml-4 px-3 py-2 text-lsc-rose dark:text-lsc-rose-light hover:bg-earth-50 dark:bg-earth-800/20 dark:hover:bg-earth-800/20 rounded font-medium flex items-center gap-1 transition text-sm"
                    >
                      <Copy className="w-4 h-4" />
                      Reuse
                    </button>
                  )}
                </div>
              </button>

              {expandedId === closure.id && closure.notes && (
                <div className="bg-earth-50 dark:bg-earth-900 border-t border-lsc-border dark:border-earth-700 p-4 text-sm">
                  <p className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-2">Notes:</p>
                  <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{closure.notes}</p>

                  <div className="mt-4 pt-4 border-t border-lsc-border dark:border-earth-700 grid grid-cols-3 gap-4 text-xs">
                    <div>
                      <p className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                        Patrons Notified
                      </p>
                      <p className="text-lsc-dark dark:text-lsc-cream font-bold">
                        ✓ {closure.patronsAffected}
                      </p>
                    </div>
                    <div>
                      <p className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                        Events Canceled
                      </p>
                      <p className="text-lsc-dark dark:text-lsc-cream font-bold">
                        ✓ {closure.eventsAffected}
                      </p>
                    </div>
                    <div>
                      <p className="font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                        Success Rating
                      </p>
                      <p className="text-lsc-dark dark:text-lsc-cream font-bold">
                        ⭐ {closure.successRating}/5
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
