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

  const activeClass = 'px-4 py-2 text-sm font-medium border-b-2 border-lsc-orange text-lsc-orange'
  const inactiveClass = 'px-4 py-2 text-sm font-medium border-b-2 border-transparent text-earth-500 hover:text-earth-700'

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-earth-900 dark:text-earth-100">
        {t('staff.onboarding.title', 'Staff Onboarding')}
      </h1>
      <div className="flex gap-2 border-b border-earth-200 dark:border-earth-700">
        <button
          onClick={() => setSearchParams({ tab: 'overview' })}
          className={tab === 'overview' ? activeClass : inactiveClass}
        >
          {t('staff.onboarding.overview', 'Overview')}
        </button>
        {isManager && (
          <button
            onClick={() => setSearchParams({ tab: 'new' })}
            className={tab === 'new' ? activeClass : inactiveClass}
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
