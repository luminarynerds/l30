import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CreateOnboardingForm } from '../components/staff/CreateOnboardingForm'
import { StaffListWithOnboardingStatus } from '../components/staff/StaffListWithOnboardingStatus'
import { useAuth } from '../contexts/AuthContext'
import { useTranslation } from '../i18n/I18nContext'

const MANAGER_ROLES = ['ADMIN', 'DIRECTOR', 'SUPER_ADMIN']

export default function StaffOnboardingPage(): React.ReactElement {
  const [searchParams, setSearchParams] = useSearchParams()
  const { user } = useAuth()
  const { t } = useTranslation()
  const isManager = user?.role ? MANAGER_ROLES.includes(user.role) : false
  const tab = searchParams.get('tab') || 'overview'

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-100">
        {t('staff.onboarding.title', 'Staff Onboarding')}
      </h1>
      <div className="flex gap-2 border-b border-earth-200 dark:border-earth-700">
        <button
          onClick={() => setSearchParams({ tab: 'overview' })}
          className={}
        >
          {t('staff.onboarding.overview', 'Overview')}
        </button>
        {isManager && (
          <button
            onClick={() => setSearchParams({ tab: 'new' })}
            className={}
          >
            {t('staff.onboarding.new', 'New Onboarding')}
          </button>
        )}
      </div>
      {tab === 'overview' && <StaffListWithOnboardingStatus />}
      {tab === 'new' && isManager && <CreateOnboardingForm onSuccess={() => setSearchParams({ tab: 'overview' })} />}
    </div>
  )
}
