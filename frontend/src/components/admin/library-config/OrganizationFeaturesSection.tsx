import * as Sentry from '@sentry/browser'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Settings, Save, RefreshCw, ChevronDown } from 'lucide-react'
import type { AgeGroupLimits, AgeGroupLimitConfig } from '@/api/organization-features-api'
import { applyFeaturePreset } from '@/api/organization-features-api'
import { useTranslation } from '@/i18n'
import ConfirmDialog from '@/components/ConfirmDialog'
import { SettingsCard, SettingsGrid, NumberField, ToggleRow, InfoBanner } from '@/components/admin'
import { useOrganizationFeaturesFields } from '@/hooks/useOrganizationFeaturesFields'
import { SectionShell } from '../ai-settings/SectionShell'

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

const TABS = [
  { id: 'toggles', label: 'Feature Toggles', icon: Settings },
  { id: 'limits', label: 'Limits & Defaults', icon: Settings },
] as const

interface OrganizationFeaturesSectionProps {
  onBack: () => void
}

export function OrganizationFeaturesSection({ onBack }: OrganizationFeaturesSectionProps) {
  const { t } = useTranslation()
  const { value: formData, setField, loading, saving, save, refresh } =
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
    const labels: Record<string, string> = { barebones: 'Barebones ILS', full: 'All Features', small_library: 'Small Library' }
    setConfirmMessage(`Apply the "${labels[preset]}" preset? This will change all feature toggles.`)
    setPendingAction(() => async () => {
      try {
        setApplyingPreset(true)
        await applyFeaturePreset(preset)
        await refresh()
        toast.success(`Applied "${labels[preset]}" preset`)
      } catch (error: unknown) {
        Sentry.captureException(error instanceof Error ? error : new Error(String(error)))
        toast.error('Failed to apply preset')
      } finally {
        setApplyingPreset(false)
      }
    })
    setConfirmOpen(true)
  }

  const handleConfirm = () => {
    setConfirmOpen(false)
    if (pendingAction) void pendingAction()
    setPendingAction(null)
  }

  const handleSave = async () => {
    await save(reason || undefined)
    setReason('')
  }

  const ageGroupLimits = formData.age_group_limits ?? DEFAULT_AGE_GROUP_LIMITS

  const updateAgeGroup = (group: keyof AgeGroupLimits, field: keyof AgeGroupLimitConfig, value: number) => {
    const updated = { ...ageGroupLimits, [group]: { ...ageGroupLimits[group], [field]: value } }
    setField('age_group_limits', updated)
  }

  if (loading) return null

  return (
    <SectionShell
      title="Organization Features"
      description="Turn library features on or off. Gamification, reading programs, board tools, training, community features, self-checkout."
      tabs={[...TABS]}
      defaultTab="toggles"
      backLabel="Back to Library Configuration"
      onBack={onBack}
    >
      {(activeTab) => (
        <div className="space-y-6">
          {activeTab === 'toggles' && (
            <>
              <InfoBanner tone="info">
                <p>Use presets to quickly configure all features, or toggle individual features below.</p>
              </InfoBanner>
              <div className="flex gap-2 mb-4">
                {(['barebones', 'small_library', 'full'] as const).map((preset) => (
                  <button key={preset} onClick={() => handleApplyPreset(preset)} disabled={applyingPreset}
                    className="px-3 py-1.5 text-sm border border-lsc-border dark:border-earth-700 rounded-lg hover:bg-lsc-cream/50 dark:hover:bg-earth-700 disabled:opacity-50 text-lsc-dark dark:text-lsc-cream">
                    {preset === 'barebones' ? 'Barebones' : preset === 'small_library' ? 'Small Library' : 'All Features'}
                  </button>
                ))}
              </div>
              <SettingsCard title="Feature Toggles">
                <div className="space-y-3">
                  <ToggleRow label="Gamification" description="Badges, points, and achievements" checked={formData.gamification_enabled} onChange={(v) => setField('gamification_enabled', v)} />
                  <ToggleRow label="Reading Programs" description="Summer reading, reading challenges" checked={formData.reading_programs_enabled} onChange={(v) => setField('reading_programs_enabled', v)} />
                  <ToggleRow label="Board Features" description="Board meeting tools, motions, voting" checked={formData.board_features_enabled} onChange={(v) => setField('board_features_enabled', v)} />
                  <ToggleRow label="Training Modules" description="Staff training and certification tracking" checked={formData.training_modules_enabled} onChange={(v) => setField('training_modules_enabled', v)} />
                  <ToggleRow label="Community Features" description="Community resources and events" checked={formData.community_features_enabled} onChange={(v) => setField('community_features_enabled', v)} />
                  <ToggleRow label="Email Notifications" description="Automated email notices to patrons" checked={formData.email_notifications_enabled} onChange={(v) => setField('email_notifications_enabled', v)} />
                  <ToggleRow label="Ernie Sightings" description="Mascot sighting feature" checked={formData.ernie_sightings_enabled} onChange={(v) => setField('ernie_sightings_enabled', v)} />
                  <ToggleRow label="Cookie of the Week" description="Weekly featured cookie feature" checked={formData.cookie_of_week_enabled} onChange={(v) => setField('cookie_of_week_enabled', v)} />
                  <ToggleRow label="Banned Books Tracking" description="Track book challenges and bans" checked={formData.banned_books_tracking_enabled} onChange={(v) => setField('banned_books_tracking_enabled', v)} />
                  <ToggleRow label="Patron Portal" description="Self-service patron account portal" checked={formData.patron_portal_enabled} onChange={(v) => setField('patron_portal_enabled', v)} />
                  <ToggleRow label="Self-Checkout" description="Patron self-checkout kiosk support" checked={formData.self_checkout_enabled} onChange={(v) => setField('self_checkout_enabled', v)} />
                </div>
              </SettingsCard>
            </>
          )}

          {activeTab === 'limits' && (
            <>
              <SettingsCard title="Limits & Defaults">
                <SettingsGrid cols={3}>
                  <NumberField label="Daily Reading Goal (minutes)" value={formData.default_daily_goal_minutes} onChange={(v) => setField('default_daily_goal_minutes', v)} min={5} max={120} />
                  <NumberField label="Max Holds Per Patron" value={formData.max_holds_per_patron} onChange={(v) => setField('max_holds_per_patron', v)} min={1} max={50} />
                  <NumberField label="Max Checkouts Per Patron" value={formData.max_checkouts_per_patron} onChange={(v) => setField('max_checkouts_per_patron', v)} min={1} max={200} />
                </SettingsGrid>
              </SettingsCard>

              <div className="bg-lsc-white dark:bg-earth-800 border border-lsc-border dark:border-earth-700 rounded-lg">
                <button type="button" onClick={() => setAgeGroupOpen(!ageGroupOpen)}
                  className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-lsc-cream/30 dark:hover:bg-earth-700/50 transition-colors rounded-lg">
                  <span className="font-semibold text-lsc-dark dark:text-lsc-cream">Age-Group Circulation Limits</span>
                  <ChevronDown className={`w-5 h-5 text-lsc-dark/70 dark:text-lsc-cream/70 transition-transform ${ageGroupOpen ? 'rotate-180' : ''}`} />
                </button>
                {ageGroupOpen && (
                  <div className="px-6 pb-6 space-y-4">
                    {(Object.keys(ageGroupLimits) as Array<keyof AgeGroupLimits>).map((group) => (
                      <div key={group} className="border border-lsc-border dark:border-earth-700 rounded-lg p-4">
                        <h4 className="font-medium text-lsc-dark dark:text-lsc-cream capitalize mb-3">{group}</h4>
                        <SettingsGrid cols={3}>
                          <NumberField label="Max Checkouts" value={ageGroupLimits[group].max_checkouts} onChange={(v) => updateAgeGroup(group, 'max_checkouts', v)} min={1} max={100} />
                          <NumberField label="Max Holds" value={ageGroupLimits[group].max_holds} onChange={(v) => updateAgeGroup(group, 'max_holds', v)} min={1} max={50} />
                          <NumberField label="Checkout Duration (days)" value={ageGroupLimits[group].checkout_duration_days} onChange={(v) => updateAgeGroup(group, 'checkout_duration_days', v)} min={1} max={90} />
                        </SettingsGrid>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          <SettingsCard title="Reason for Changes (optional)">
            <textarea value={reason} onChange={(e) => setReason(e.target.value)}
              placeholder="Describe why you're making these changes..."
              rows={3}
              className="w-full px-3 py-2 border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-700 text-earth-900 dark:text-lsc-cream text-sm" />
          </SettingsCard>

          <div className="flex gap-3">
            <button onClick={handleSave} disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 font-semibold">
              <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Features'}
            </button>
            <button onClick={() => void refresh()} disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream border border-lsc-border dark:border-earth-700 rounded-lg hover:bg-lsc-cream/50 dark:hover:bg-earth-700 disabled:opacity-50 font-semibold">
              <RefreshCw className="h-4 w-4" /> Discard
            </button>
          </div>

          <ConfirmDialog
            isOpen={confirmOpen}
            onCancel={() => setConfirmOpen(false)}
            onConfirm={handleConfirm}
            title="Apply Preset"
            message={confirmMessage}
          />
        </div>
      )}
    </SectionShell>
  )
}
