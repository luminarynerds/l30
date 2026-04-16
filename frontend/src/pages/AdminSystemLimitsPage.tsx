import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Settings,
  Save,
  RefreshCw,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Users,
  BookOpen,
  Clock,
  Shield,
  Loader2,
  Info,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { AdminShell } from '../components/shells/AdminShell'
import { InfoBanner } from '@/components/admin'
import { useAuth } from '../contexts/AuthContext'
import { useTranslation } from '@/i18n'
import { useOrganizationFeaturesFields } from '@/hooks/useOrganizationFeaturesFields'

interface SystemLimitsConfig extends Record<string, unknown> {
  coppa_age_threshold: number
  age_transition_threshold: number
  quiz_passing_threshold: number
  card_expiration_grace_period_days: number
  inactive_account_threshold_days: number
  claims_returned_review_period_days: number
}

interface LimitConfig {
  key: keyof SystemLimitsConfig
  label: string
  minValue: number
  maxValue: number
  unit: string
  impact: string
  examples: string[]
  readOnly?: boolean
}

const DEFAULT_LIMITS: SystemLimitsConfig = {
  coppa_age_threshold: 13,
  age_transition_threshold: 18,
  quiz_passing_threshold: 70,
  card_expiration_grace_period_days: 30,
  inactive_account_threshold_days: 365,
  claims_returned_review_period_days: 14,
}

export default function AdminSystemLimitsPage() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()

  const limitConfigs: LimitConfig[] = useMemo(
    () => [
      {
        key: 'coppa_age_threshold',
        label: 'COPPA Age Threshold',
        minValue: 13,
        maxValue: 18,
        unit: 'years',
        readOnly: true,
        impact:
          'Determines the age at which users require parental consent. This is set by U.S. federal law (COPPA) and should not be changed.',
        examples: [
          'Users under this age require parental consent forms',
          'Account creation flow changes based on this threshold',
          'Data collection policies differ for users below this age',
        ],
      },
      {
        key: 'age_transition_threshold',
        label: 'Age Transition Threshold',
        minValue: 13,
        maxValue: 25,
        unit: 'years',
        impact:
          'Age at which juvenile accounts transition to adult accounts. Triggers material availability changes and policy updates.',
        examples: [
          'Juvenile patron automatically transitions to adult account',
          'Access to mature materials becomes available',
          'Circulation limits may increase to adult limits',
        ],
      },
      {
        key: 'quiz_passing_threshold',
        label: 'Quiz Passing Threshold',
        minValue: 50,
        maxValue: 100,
        unit: '%',
        impact:
          'Minimum percentage score required to pass learning quizzes and complete courses. Affects badge and achievement unlocking.',
        examples: [
          'User must score >= 70% to receive completion certificate',
          'Affects patron achievement tracking',
          'Low scores trigger optional retakes for learning paths',
        ],
      },
      {
        key: 'card_expiration_grace_period_days',
        label: t('admin.adminSystemLimits.cardExpirationGracePeriod'),
        minValue: 0,
        maxValue: 180,
        unit: 'days',
        impact:
          'Number of days after card expiration during which patrons can still use their library card.',
        examples: [
          'Card expires but patron has 30 days to renew and continue using services',
          'No fines or holds placed during grace period',
          'Services disabled if card expires AND grace period elapses',
        ],
      },
      {
        key: 'inactive_account_threshold_days',
        label: 'Inactive Account Threshold',
        minValue: 90,
        maxValue: 1825,
        unit: 'days',
        impact:
          'Time of inactivity (no logins, checkouts, or account updates) before account is marked for cleanup. Affects data retention policies.',
        examples: [
          'Accounts with no activity in 365 days flagged in admin reports',
          'Patron receives warning email before account is archived',
          'Historical circulation data retained per compliance policies',
        ],
      },
      {
        key: 'claims_returned_review_period_days',
        label: t('admin.adminSystemLimits.claimsReturnedReviewPeriod'),
        minValue: 3,
        maxValue: 90,
        unit: 'days',
        impact:
          'Time window for staff to review and investigate patron claims of item returns before marking item as lost.',
        examples: [
          'Patron claims they returned an item - staff has 14 days to verify',
          'Automated system checks for returned items within this period',
          'Items marked lost only after review period ends with no return confirmation',
        ],
      },
    ],
    [t],
  )

  const byKey = useMemo(() => {
    const map = {} as Record<keyof SystemLimitsConfig, LimitConfig>
    for (const c of limitConfigs) map[c.key] = c
    return map
  }, [limitConfigs])

  const { value: limits, setField, loading, saving, save, refresh } =
    useOrganizationFeaturesFields<SystemLimitsConfig>(DEFAULT_LIMITS, {
      successMessage: t('admin.adminSystemLimits.systemLimitsUpdatedSuccessfully'),
      errorMessage: t('toast.adminSystemLimits.failedToUpdateSystemLimits'),
    })

  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    age_compliance: true,
    circulation: false,
    inactive: false,
    content: false,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!user || !['admin', 'super_admin'].includes(user.role)) {
      navigate('/')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  const validate = (key: keyof SystemLimitsConfig, value: number): string => {
    const config = byKey[key]
    if (!config) return ''
    if (isNaN(value)) return 'Please enter a valid number'
    if (value < config.minValue) return `Minimum value is ${config.minValue}`
    if (value > config.maxValue) return `Maximum value is ${config.maxValue}`
    if (key === 'coppa_age_threshold' && value !== 13) {
      return 'COPPA age threshold is regulated by U.S. federal law and cannot be changed'
    }
    return ''
  }

  const handleChange = (key: keyof SystemLimitsConfig, value: number) => {
    setField(key, value as SystemLimitsConfig[typeof key])
    const error = validate(key, value)
    setErrors((prev) => {
      if (error) return { ...prev, [key]: error }
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const handleSave = async () => {
    const newErrors: Record<string, string> = {}
    ;(Object.keys(limits) as Array<keyof SystemLimitsConfig>).forEach((key) => {
      const error = validate(key, limits[key] as number)
      if (error) newErrors[key] = error
    })
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      toast(t('admin.adminSystemLimits.pleaseFixValidationErrorsBefore'))
      return
    }
    await save()
  }

  const toggleSection = (key: string) =>
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }))

  if (loading) {
    return (
      <AdminShell title="System Limits">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 max-w-6xl">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 motion-safe:animate-spin text-lsc-dark/70 dark:text-lsc-cream/70" />
          </div>
        </div>
      </AdminShell>
    )
  }

  const renderLimit = (config: LimitConfig) => {
    const value = limits[config.key] as number
    const error = errors[config.key]
    return (
      <div
        key={config.key}
        className="mb-6 pb-6 border-b border-lsc-border dark:border-earth-700 last:border-b-0 last:mb-0 last:pb-0"
      >
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
              {config.label}
              {config.readOnly && (
                <span className="ml-2 text-xs font-normal text-red-600 dark:text-red-400">
                  (Read-only — Regulated by Law)
                </span>
              )}
            </label>
            <input
              type="number"
              value={value}
              onChange={(e) => handleChange(config.key, parseFloat(e.target.value))}
              disabled={saving || config.readOnly}
              min={config.minValue}
              max={config.maxValue}
              className={`w-full px-4 py-2 border rounded-lg mb-2 font-semibold text-lg transition-colors ${
                error
                  ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                  : 'border-lsc-border dark:border-earth-700'
              } disabled:opacity-50 disabled:cursor-not-allowed text-lsc-dark dark:text-lsc-cream bg-lsc-white dark:bg-lsc-brown`}
            />
            {error && (
              <div className="flex items-start gap-2 text-red-600 dark:text-red-400 text-sm mb-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
            <div className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-1">
              <p>
                <strong>Current:</strong> {value} {config.unit}
              </p>
              <p>
                <strong>Range:</strong> {config.minValue} - {config.maxValue} {config.unit}
              </p>
            </div>
          </div>
          <div>
            <div className="bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-4 h-full">
              <div className="flex items-start gap-2 mb-3">
                <Info className="w-5 h-5 text-lsc-orange dark:text-lsc-orange-light flex-shrink-0 mt-0.5" aria-hidden="true" />
                <div className="flex-1">
                  <p className="font-semibold text-earth-900 dark:text-lsc-orange-light/80 text-sm mb-2">
                    Impact
                  </p>
                  <p className="text-earth-800 dark:text-lsc-orange-light text-sm mb-3">
                    {config.impact}
                  </p>
                </div>
              </div>
              <div className="bg-white dark:bg-earth-800 rounded p-3">
                <p className="font-semibold text-lsc-dark dark:text-lsc-cream text-xs mb-2">
                  Examples of Affected Users/Behavior:
                </p>
                <ul className="text-xs text-lsc-dark/80 dark:text-lsc-cream/80 space-y-1">
                  {config.examples.map((example, idx) => (
                    <li key={idx} className="flex gap-2">
                      <span className="text-lsc-orange dark:text-lsc-orange-light flex-shrink-0">•</span>
                      <span>{example}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const sections: Array<{
    key: string
    icon: React.ElementType
    title: string
    description: string
    limits: ReadonlyArray<keyof SystemLimitsConfig>
  }> = [
    {
      key: 'age_compliance',
      icon: Shield,
      title: 'Age & Compliance',
      description: 'COPPA and age transition thresholds',
      limits: ['coppa_age_threshold', 'age_transition_threshold'],
    },
    {
      key: 'circulation',
      icon: BookOpen,
      title: 'Circulation Limits',
      description: 'Quiz passing and card expiration policies',
      limits: ['quiz_passing_threshold', 'card_expiration_grace_period_days'],
    },
    {
      key: 'inactive',
      icon: Users,
      title: 'Inactive Accounts',
      description: 'Account cleanup and data retention thresholds',
      limits: ['inactive_account_threshold_days'],
    },
    {
      key: 'content',
      icon: Clock,
      title: 'Content Limits',
      description: 'Review periods and content management',
      limits: ['claims_returned_review_period_days'],
    },
  ]

  return (
    <AdminShell title="System Limits">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 max-w-6xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-lsc-dark dark:text-lsc-cream flex items-center gap-3 mb-2">
            <Settings className="h-8 w-8" aria-hidden="true" />
            System Limits Configuration
          </h1>
          <p className="text-lsc-dark/70 dark:text-lsc-cream/80">
            Library-wide threshold configurations for age compliance, circulation policies, and
            content management
          </p>
        </div>

        <div className="mb-8">
          <InfoBanner tone="warning">
            <p className="font-semibold mb-1">Compliance Notice</p>
            <p>
              Changes to system limits have library-wide implications for legal compliance, patron
              services, and material availability. COPPA age thresholds are regulated by U.S.
              federal law and cannot be modified. Carefully review the impact section before
              changing any thresholds. Consider notifying stakeholders of significant changes.
            </p>
          </InfoBanner>
        </div>

        <div className="space-y-4 mb-8">
          {sections.map((section) => {
            const Icon = section.icon
            const isExpanded = expanded[section.key]
            return (
              <div key={section.key}>
                <button
                  type="button"
                  onClick={() => toggleSection(section.key)}
                  aria-expanded={isExpanded}
                  className="w-full px-6 py-4 flex items-center justify-between text-left bg-lsc-white dark:bg-earth-800 rounded-lg border border-lsc-border dark:border-earth-700 hover:bg-lsc-cream/30 dark:hover:bg-earth-700/50 transition-colors"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <Icon className="h-5 w-5 text-lsc-dark dark:text-lsc-cream flex-shrink-0" aria-hidden="true" />
                    <div className="text-left">
                      <p className="font-semibold text-lsc-dark dark:text-lsc-cream">
                        {section.title}
                      </p>
                      <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
                        {section.description}
                      </p>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70 flex-shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-lsc-dark/70 dark:text-lsc-cream/70 flex-shrink-0" aria-hidden="true" />
                  )}
                </button>
                {isExpanded && (
                  <div className="bg-lsc-white dark:bg-earth-800 border border-t-0 border-lsc-border dark:border-earth-700 rounded-b-lg p-6">
                    {section.limits.map((k) => {
                      const cfg = byKey[k]
                      return cfg ? renderLimit(cfg) : null
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="flex gap-3 sticky bottom-0 bg-lsc-cream dark:bg-earth-900 p-4 rounded-lg border border-lsc-border dark:border-earth-700">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || Object.keys(errors).length > 0}
            className="flex items-center gap-2 px-4 py-2 bg-lsc-orange text-white rounded-lg hover:bg-lsc-orange/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-semibold"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />
                Saving…
              </>
            ) : (
              <>
                <Save className="h-4 w-4" aria-hidden="true" />
                Save Changes
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-lsc-white dark:bg-lsc-brown text-lsc-dark dark:text-lsc-cream border border-lsc-border dark:border-earth-700 rounded-lg hover:bg-lsc-cream/50 dark:hover:bg-earth-700 disabled:opacity-50 transition-colors font-semibold"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Discard Changes
          </button>
          {Object.keys(errors).length > 0 && (
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400 ml-auto">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <span className="text-sm font-semibold">
                {Object.keys(errors).length} validation error(s)
              </span>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  )
}
