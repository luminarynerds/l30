/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { AdminShell } from '../components/shells/AdminShell'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { useTranslation } from '@/i18n'
import { useDashboardProfile } from '@/hooks/useDashboardProfile'
import DashboardOnboarding from '../components/staff/dashboard/DashboardOnboarding'
import DashboardShell from '../components/staff/dashboard/DashboardShell'

export default function StaffDashboardPage(): React.ReactElement {
  const { t } = useTranslation()
  const { user, isLoading: authLoading, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const { isLoading: profileLoading, saveProfile, needsOnboarding } = useDashboardProfile()

  useEffect(() => { if (!authLoading && (!user || (user.role === 'patron' && !user.is_board_member))) { toast.error(t('toast.acquisitionManagement.staffAccessRequired')); navigate('/account') } }, [authLoading, isAuthenticated, user, navigate, t])

  if (authLoading || profileLoading) return <div className="flex items-center justify-center min-h-[400px]" role="status" aria-live="polite"><Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" /><span className="sr-only">Loading dashboard...</span></div>
  if (!user || (user.role === 'patron' && !user.is_board_member)) return <></>

  if (needsOnboarding) {
    return (
      <DashboardOnboarding
        userName={user.first_name}
        onComplete={async (data) => { await saveProfile(data) }}
      />
    )
  }

  return (
    <AdminShell title="Staff Dashboard" subtitle={`Welcome back, ${user.first_name}!`}>
      <DashboardShell />
    </AdminShell>
  )
}
