/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, lazy, Suspense, useCallback } from 'react'
import { Loader2 } from 'lucide-react'
import { ToneProvider } from '@/contexts/ToneContext'
import { useDashboardProfile } from '@/hooks/useDashboardProfile'
import { updateDashboardProfile, DashboardFunction, DashboardTone } from '@/api/staff-api/dashboard-profile'
import { useAuth } from '@/contexts/AuthContext'
import RoleSwitcher from './RoleSwitcher'
import DashboardSettings from './DashboardSettings'

const FrontDeskDashboard = lazy(() => import('./dashboards/FrontDeskDashboard'))
const BoardOpsDashboard = lazy(() => import('./dashboards/BoardOpsDashboard'))
const BoardPresidentDashboard = lazy(() => import('./dashboards/BoardPresidentDashboard'))
const ShelverDashboard = lazy(() => import('./dashboards/ShelverDashboard'))
const MarketingDashboard = lazy(() => import('./dashboards/MarketingDashboard'))
const KidsDashboard = lazy(() => import('./dashboards/KidsDashboard'))

const DASHBOARD_COMPONENTS: Record<DashboardFunction, React.LazyExoticComponent<() => React.JSX.Element>> = {
  front_desk: FrontDeskDashboard,
  board_ops: BoardOpsDashboard,
  board_president: BoardPresidentDashboard,
  kids_services: KidsDashboard,
  marketing: MarketingDashboard,
  page_shelver: ShelverDashboard,
}

function DashboardSpinner() {
  return (
    <div className="flex items-center justify-center min-h-[400px]" role="status" aria-live="polite">
      <Loader2 className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
      <span className="sr-only">Loading dashboard...</span>
    </div>
  )
}

export default function DashboardShell() {
  const { token } = useAuth()
  const { profile, isLoading, saveProfile } = useDashboardProfile()
  const [activeFunction, setActiveFunction] = useState<DashboardFunction | null>(null)

  const functions = profile?.dashboard_functions ?? []
  const currentFunction = activeFunction ?? functions[0] ?? 'front_desk'
  const ActiveDashboard = DASHBOARD_COMPONENTS[currentFunction]

  const handleToneChange = useCallback(async (tone: DashboardTone) => {
    if (!token || !functions.length) return
    await updateDashboardProfile(token, {
      dashboard_functions: functions,
      dashboard_tone: tone,
    })
  }, [token, functions])

  const handleSettingsSave = useCallback(async (newFunctions: DashboardFunction[], newTone: DashboardTone) => {
    await saveProfile({ dashboard_functions: newFunctions, dashboard_tone: newTone })
    if (!newFunctions.includes(currentFunction)) {
      setActiveFunction(newFunctions[0])
    }
  }, [saveProfile, currentFunction])

  if (isLoading) return <DashboardSpinner />

  return (
    <ToneProvider initialTone={profile?.dashboard_tone ?? 'standard'} onToneChange={handleToneChange}>
      <div className="flex gap-4">
        <RoleSwitcher
          functions={functions}
          active={currentFunction}
          onSwitch={setActiveFunction}
        />
        <div className="flex-1 min-w-0 space-y-4">
          <div className="flex items-center justify-end">
            <DashboardSettings
              currentFunctions={functions}
              currentTone={profile?.dashboard_tone ?? 'standard'}
              onSave={handleSettingsSave}
            />
          </div>
          <Suspense fallback={<DashboardSpinner />}>
            <ActiveDashboard />
          </Suspense>
        </div>
      </div>
    </ToneProvider>
  )
}
