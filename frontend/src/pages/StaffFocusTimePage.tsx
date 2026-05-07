/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react'
import { useSearchParams } from 'react-router-dom'
import clsx from 'clsx'
import { Clock, CheckSquare, BarChart3 } from 'lucide-react'
import { AdminShell } from '../components/shells/AdminShell'
import { FocusTimeScheduler } from '../components/staff/FocusTimeScheduler'
import { FocusTimeApprovalDashboard } from '../components/staff/FocusTimeApprovalDashboard'
import { FocusTimeAnalyticsDashboard } from '../components/staff/FocusTimeAnalyticsDashboard'
import { useAuth } from '../contexts/AuthContext'
import { useTranslation } from '@/i18n'

type FocusTimeTab = 'schedule' | 'approvals' | 'analytics'

const MANAGER_ROLES = ['admin', 'super_admin', 'director']

export default function StaffFocusTimePage(): React.ReactElement {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const isManager = !!user && MANAGER_ROLES.includes(user.role)
  const activeTab = (searchParams.get('tab') as FocusTimeTab) || 'schedule'
  const setActiveTab = (tab: FocusTimeTab) => setSearchParams({ tab })

  return (
    <AdminShell title={t('focusTime.title', 'Focus Time')}>
      <div>
        <h1 className="text-2xl font-serif font-bold text-lsc-dark dark:text-lsc-cream">
          {t('focusTime.title', 'Focus Time')}
        </h1>
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">
          {t('focusTime.subtitle', 'Schedule and manage focused work blocks')}
        </p>
      </div>

      <div className="flex gap-1 border-b border-lsc-border dark:border-earth-700">
        <button
          onClick={() => setActiveTab('schedule')}
          className={clsx(
            'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors',
            activeTab === 'schedule'
              ? 'text-lsc-orange border-lsc-orange'
              : 'text-lsc-dark/70 dark:text-lsc-cream/70 border-transparent hover:text-lsc-dark dark:hover:text-lsc-cream'
          )}
        >
          <Clock aria-hidden="true" className="w-4 h-4" />
          {t('focusTime.tabs.schedule', 'Schedule')}
        </button>
        {isManager && (
          <button
            onClick={() => setActiveTab('approvals')}
            className={clsx(
              'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors',
              activeTab === 'approvals'
                ? 'text-lsc-orange border-lsc-orange'
                : 'text-lsc-dark/70 dark:text-lsc-cream/70 border-transparent hover:text-lsc-dark dark:hover:text-lsc-cream'
            )}
          >
            <CheckSquare aria-hidden="true" className="w-4 h-4" />
            {t('focusTime.tabs.approvals', 'Approvals')}
          </button>
        )}
        {isManager && (
          <button
            onClick={() => setActiveTab('analytics')}
            className={clsx(
              'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors',
              activeTab === 'analytics'
                ? 'text-lsc-orange border-lsc-orange'
                : 'text-lsc-dark/70 dark:text-lsc-cream/70 border-transparent hover:text-lsc-dark dark:hover:text-lsc-cream'
            )}
          >
            <BarChart3 aria-hidden="true" className="w-4 h-4" />
            {t('focusTime.tabs.analytics', 'Analytics')}
          </button>
        )}
      </div>

      {activeTab === 'schedule' && (
        <FocusTimeScheduler />
      )}
      {activeTab === 'approvals' && isManager && (
        <FocusTimeApprovalDashboard />
      )}
      {activeTab === 'analytics' && isManager && (
        <FocusTimeAnalyticsDashboard />
      )}
    </AdminShell>
  )
}
