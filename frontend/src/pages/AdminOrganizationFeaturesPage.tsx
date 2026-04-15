import * as Sentry from '@sentry/browser'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Settings, Save, RefreshCw, ChevronDown } from 'lucide-react'
import type { AgeGroupLimits, AgeGroupLimitConfig } from '../api/organization-features-api'
import { applyFeaturePreset } from '../api/organization-features-api'
import { StaffLayout } from '../components/staff/StaffLayout'
import { useTranslation } from '@/i18n'
import ConfirmDialog from '@/components/ConfirmDialog'
import {
  SettingsCard,
  SettingsGrid,
  NumberField,
  ToggleRow,
  InfoBanner,
} from '@/components/admin'
import { useOrganizationFeaturesFields } from '@/hooks/useOrganizationFeaturesFields'

interface FeaturesFormData extends Record<string, unknown> {
  gamification_enabled: boolean
  reading_programs_enabled: boolean
  board_features_enabled: boolean
  training_modules_enabled: boolean
  community_features_enabled: boolean
  email_notifications_enabled: boolean
  ernie_sightings_enabled: boolean
  cookie_of_week_enabled: boolean
  banned_books_tracking_enabled: boolean
  patron_portal_enabled: boolean
  self_checkout_enabled: boolean
  default_daily_goal_minutes: number
  max_holds_per_patron: number
  max_checkouts_per_patron: number
  age_group_limits: AgeGroupLimits | null
}

const DEFAULT_AGE_GROUP_LIMITS: AgeGroupLimits = {
  juvenile: { max_checkouts: 5, max_holds: 3, checkout_duration_days: 14 },
  teen: { max_checkouts: 7, max_holds: 5, checkout_duration_days: 21 },
  adult: { max_checkouts: 10, max_holds: 10, checkout_duration_days: 28 },
  senior: { max_checkouts: 10, max_holds: 10, checkout_duration_days: 28 },
}

const DEFAULTS: FeaturesFormData = {
  gamification_enabled: false,
  reading_programs_enabled: false,
  board_features_enabled: false,
  training_modules_enabled: false,
  community_features_enabled: false,
  email_notifications_enabled: false,
  ernie_sightings_enabled: false,
  cookie_of_week_enabled: false,
  banned_books_tracking_enabled: false,
  patron_portal_enabled: false,
  self_checkout_enabled: false,
  default_daily_goal_minutes: 30,
  max_holds_per_patron: 10,
  max_checkouts_per_patron: 10,
  age_group_limits: null,
}

export default function AdminOrganizationFeaturesPage() {
  const { t } = useTranslation()
  const { value: formData, setValue, setField, loading, saving, save, refresh } =
    useOrganizationFeaturesFields<FeaturesFormData>(DEFAULTS, {
      successMessage: t('admin.adminOrganizationFeatures.organizationFeaturesUpdatedSuccessfully'),
      errorMessage: t('toast.adminOrganizationFeatures.failedToUpdateOrganizationFeatures'),
    })

  const [reason, setReason] = useState('')
  const [ageGroupOpen, setAgeGroupOpen] = useState(false)
  const [applyingPreset, setApplyingPreset] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmMessage, setConfirmMessage] = useState('')
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null)

  const handleApplyPreset = async (preset: 'barebones' | 'full' | 'small_library') => {
    const labels: Record<string, string> = {
      barebones: 'Barebones ILS',
      full: 'All Features',
      small_library: 'Small Library',
    }
    const label = labels[preset] || preset
    setConfirmMessage(`Apply "${label}" preset? This will bulk-update all feature toggles.`)
    setPendingAction(() => () => executeApplyPreset(preset))
    setConfirmOpen(true)
  }

  const executeApplyPreset = async (preset: 'barebones' | 'full' | 'small_library') => {
    const labels: Record<string, string> = { barebones: 'Barebones ILS', full: 'All Features', small_library: 'Small Library' }
    const label = labels[preset] || preset
    try {
      setApplyingPreset(true)
      await applyFeaturePreset(preset)
      await refresh()
      toast.success(
        t('toast.adminOrganizationFeatures.labelPresetAppliedSuccessfully', { label }),
      )
    } catch (error: unknown) {
      toast.error(
        error instanceof Error
          ? error.message
          : t('toast.adminOrganizationFeatures.failedToApplyPreset'),
      )
      Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
    } finally {
      setApplyingPreset(false)
    }
  }

  const handleAgeGroupChange = (
    group: keyof AgeGroupLimits,
    field: keyof AgeGroupLimitConfig,
    value: number,
  ) => {
    const current = formData.age_group_limits ?? DEFAULT_AGE_GROUP_LIMITS
    setValue((prev) => ({
      ...prev,
      age_group_limits: {
        ...current,
        [group]: { ...current[group], [field]: value },
      },
    }))
  }

  const handleSave = async () => {
    await save(reason || undefined)
    setReason('')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw
          className="w-8 h-8 motion-safe:animate-spin text-lsc-orange dark:text-lsc-orange-light"
          aria-hidden="true"
        />
      </div>
    )
  }

  const toggles: Array<{ key: keyof FeaturesFormData; label: string; description: string }> = [
    { key: 'gamification_enabled', label: 'Gamification', description: t('admin.adminOrganizationFeatures.pointsBadgesAndAchievements') },
    { key: 'reading_programs_enabled', label: 'Reading Programs', description: 'Summer reading, challenges' },
    { key: 'board_features_enabled', label: 'Board Features', description: t('admin.adminOrganizationFeatures.boardMeetingsVotingDocuments') },
    { key: 'training_modules_enabled', label: 'Training Modules', description: 'Staff training content' },
    { key: 'community_features_enabled', label: 'Community Features', description: 'Forums, events, groups' },
    { key: 'email_notifications_enabled', label: 'Email Notifications', description: 'System-wide email notifications' },
    { key: 'ernie_sightings_enabled', label: 'Ernie Sightings', description: t('admin.adminOrganizationFeatures.funEasterEggFeature') },
    { key: 'cookie_of_week_enabled', label: t('admin.adminOrganizationFeatures.cookieOfTheWeek'), description: 'Weekly cookie spotlight' },
    { key: 'banned_books_tracking_enabled', label: 'Banned Books Tracking', description: t('admin.adminOrganizationFeatures.trackBookChallengesAndBans') },
    { key: 'patron_portal_enabled', label: 'Patron Portal', description: 'Public-facing patron interface' },
    { key: 'self_checkout_enabled', label: 'Self-Checkout', description: t('admin.adminOrganizationFeatures.allowPatronsToCheckOut') },
  ]

  const ageGroups = [
    { key: 'juvenile' as const, label: 'Juvenile', ages: '0\u201312' },
    { key: 'teen' as const, label: 'Teen', ages: '13\u201317' },
    { key: 'adult' as const, label: 'Adult', ages: '18\u201364' },
    { key: 'senior' as const, label: 'Senior', ages: '65+' },
  ]

  return (
    <StaffLayout title="Organization Features">
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-3 mb-2">
          <Settings className="w-8 h-8 text-lsc-orange dark:text-lsc-orange-light" aria-hidden="true" />
          <h1 className="text-3xl font-bold text-earth-900 dark:text-white">
            Organization Features
          </h1>
        </div>

        <InfoBanner tone="info">
          These settings affect all users library-wide. Individual user preferences may override
          some settings where applicable.
        </InfoBanner>

        <SettingsCard
          title="Feature Toggles"
          description={
            <div className="flex gap-2 mt-2">
              <button
                type="button"
                onClick={() => handleApplyPreset('barebones')}
                disabled={applyingPreset}
                className="px-3 py-1.5 text-sm bg-earth-200 dark:bg-earth-700 hover:bg-earth-300 dark:hover:bg-earth-600 text-earth-900 dark:text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {applyingPreset ? 'Applying…' : 'Barebones ILS'}
              </button>
              <button
                type="button"
                onClick={() => handleApplyPreset('small_library')}
                disabled={applyingPreset}
                className="px-3 py-1.5 text-sm bg-teal-600 hover:bg-teal-700 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {applyingPreset ? 'Applying…' : 'Small Library'}
              </button>
              <button
                type="button"
                onClick={() => handleApplyPreset('full')}
                disabled={applyingPreset}
                className="px-3 py-1.5 text-sm bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {applyingPreset ? 'Applying…' : 'All Features'}
              </button>
            </div>
          }
        >
          <div className="divide-y divide-earth-200 dark:divide-earth-700">
            {toggles.map(({ key, label, description }) => (
              <ToggleRow
                key={key as string}
                label={label}
                description={description}
                checked={formData[key] as boolean}
                onChange={(v) => setField(key, v as FeaturesFormData[typeof key])}
              />
            ))}
          </div>
        </SettingsCard>

        <SettingsCard title="Limits & Defaults">
          <SettingsGrid cols={3}>
            <NumberField
              label="Daily Goal"
              unit="minutes"
              min={0}
              max={480}
              value={formData.default_daily_goal_minutes}
              onChange={(v) => setField('default_daily_goal_minutes', v)}
            />
            <NumberField
              label="Max Holds per Patron"
              min={1}
              max={50}
              value={formData.max_holds_per_patron}
              onChange={(v) => setField('max_holds_per_patron', v)}
            />
            <NumberField
              label="Max Checkouts per Patron"
              min={1}
              max={20}
              value={formData.max_checkouts_per_patron}
              onChange={(v) => setField('max_checkouts_per_patron', v)}
            />
          </SettingsGrid>
        </SettingsCard>

        <div className="bg-white dark:bg-earth-800 rounded-lg shadow-sm p-6 space-y-4 border border-earth-200 dark:border-earth-700">
          <button
            type="button"
            onClick={() => setAgeGroupOpen(!ageGroupOpen)}
            aria-expanded={ageGroupOpen}
            className="w-full flex items-center justify-between"
          >
            <h2 className="text-xl font-semibold text-earth-900 dark:text-white">
              Age-Group Circulation Limits
            </h2>
            <ChevronDown
              className={`w-5 h-5 text-earth-600 transition-transform ${ageGroupOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
          <p className="text-sm text-earth-600 dark:text-earth-300">
            Override checkout and hold limits per age group. When set, these take priority over
            role-based limits for patrons with a date of birth on file.
          </p>
          {ageGroupOpen && (
            <div className="space-y-6 pt-2">
              {ageGroups.map(({ key, label, ages }) => {
                const limits = (formData.age_group_limits ?? DEFAULT_AGE_GROUP_LIMITS)[key]
                return (
                  <div
                    key={key}
                    className="border border-earth-200 dark:border-earth-700 rounded-lg p-4"
                  >
                    <h3 className="font-medium text-earth-900 dark:text-white mb-3">
                      {label}{' '}
                      <span className="text-sm font-normal text-earth-600">({ages})</span>
                    </h3>
                    <SettingsGrid cols={3}>
                      <NumberField
                        label="Max Checkouts"
                        min={1}
                        max={50}
                        value={limits.max_checkouts}
                        onChange={(v) => handleAgeGroupChange(key, 'max_checkouts', v || 1)}
                      />
                      <NumberField
                        label="Max Holds"
                        min={1}
                        max={50}
                        value={limits.max_holds}
                        onChange={(v) => handleAgeGroupChange(key, 'max_holds', v || 1)}
                      />
                      <NumberField
                        label="Loan Period"
                        unit="days"
                        min={1}
                        max={365}
                        value={limits.checkout_duration_days}
                        onChange={(v) => handleAgeGroupChange(key, 'checkout_duration_days', v || 1)}
                      />
                    </SettingsGrid>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <SettingsCard title="Reason for Changes (optional)">
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t('admin.adminOrganizationFeatures.describeWhyYouReMaking')}
            rows={3}
            className="w-full px-3 py-2 border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-white"
          />
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-lsc-orange hover:bg-lsc-orange/90 text-white rounded-lg transition-colors disabled:opacity-50 font-medium"
          >
            {saving ? (
              <RefreshCw className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <Save className="w-4 h-4" aria-hidden="true" />
            )}
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </SettingsCard>
      </div>
      <ConfirmDialog isOpen={confirmOpen} title="Apply preset?" message={confirmMessage} confirmText="Apply" confirmVariant="warning" onConfirm={() => { pendingAction?.(); setConfirmOpen(false); setPendingAction(null) }} onCancel={() => { setConfirmOpen(false); setPendingAction(null) }} />
    </StaffLayout>
  )
}
