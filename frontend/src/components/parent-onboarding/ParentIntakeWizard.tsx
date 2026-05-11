/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState } from 'react'
import * as Sentry from '@sentry/browser'
import toast from 'react-hot-toast'
import {
  ChevronLeft,
  ChevronRight,
  Check,
  User,
  ClipboardList,
  BookOpen,
  CalendarClock,
  FileText,
} from 'lucide-react'
import type {
  CheckInFrequency,
  RiskLevel,
} from '@/api/domains/services/parent-onboarding-api'
import { t } from '@/i18n'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface FamilyInfo {
  patronId: number | null
  patronName: string
  babyAgeMonths: number | null
  languages: string[]
}

interface NeedsAssessment {
  needs: string[]
}

interface ResourceRecommendation {
  services: string[]
}

interface FollowUpSchedule {
  coordinatorId: number | null
  coordinatorName: string
  frequency: CheckInFrequency
  riskLevel: RiskLevel
}

export interface IntakeWizardData {
  family: FamilyInfo
  needs: NeedsAssessment
  resources: ResourceRecommendation
  followUp: FollowUpSchedule
}

interface ParentIntakeWizardProps {
  onComplete: (data: IntakeWizardData) => void
  onCancel: () => void
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const COMMON_NEEDS = [
  'Diapers & formula',
  'Housing assistance',
  'Food security',
  'Mental health support',
  'Childcare',
  'Transportation',
  'Healthcare / insurance',
  'Legal aid',
  'ESL / language support',
  'Parenting classes',
  'Employment assistance',
  'Domestic violence resources',
]

const AVAILABLE_SERVICES = [
  'WIC',
  'SNAP benefits',
  'Medicaid enrollment',
  'Early Head Start',
  'Home visiting program',
  'Parent connection group',
  'Library childcare sessions',
  'Diaper bank',
  'Food pantry referral',
  'Mental health counseling',
  'Job training program',
  'GED / adult education',
]

const COMMON_LANGUAGES = [
  'English',
  'Spanish',
  'French',
  'Arabic',
  'Mandarin',
  'Vietnamese',
  'Somali',
  'Haitian Creole',
]

const STEPS = [
  { label: 'Family Info', icon: User },
  { label: 'Needs', icon: ClipboardList },
  { label: 'Resources', icon: BookOpen },
  { label: 'Follow-up', icon: CalendarClock },
  { label: 'Summary', icon: FileText },
] as const

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function ParentIntakeWizard({ onComplete, onCancel }: ParentIntakeWizardProps) {
  const [step, setStep] = useState(0)

  const [family, setFamily] = useState<FamilyInfo>({
    patronId: null,
    patronName: '',
    babyAgeMonths: null,
    languages: ['English'],
  })

  const [needs, setNeeds] = useState<NeedsAssessment>({ needs: [] })
  const [resources, setResources] = useState<ResourceRecommendation>({ services: [] })
  const [followUp, setFollowUp] = useState<FollowUpSchedule>({
    coordinatorId: null,
    coordinatorName: '',
    frequency: 'biweekly',
    riskLevel: 'low',
  })

  // ---- helpers ----

  const toggleItem = (list: string[], item: string): string[] =>
    list.includes(item) ? list.filter((i) => i !== item) : [...list, item]

  const canAdvance = (): boolean => {
    if (step === 0) return family.patronName.trim().length > 0
    return true
  }

  const handleSubmit = () => {
    try {
      onComplete({ family, needs, resources, followUp })
      toast.success(t('toast.parent-onboarding.intakeSessionSavedSuccessfully'))
    } catch (err) {
      Sentry.captureException(err)
      toast.error(t('toast.parent-onboarding.failedToSaveIntakeSession'))
    }
  }

  // ---- step indicator ----

  const renderStepIndicator = () => (
    <nav aria-label={t('aria.onboarding.wizardSteps')} className="flex items-center justify-between mb-8">
      {STEPS.map((s, i) => {
        const Icon = s.icon
        const isComplete = i < step
        const isCurrent = i === step
        return (
          <React.Fragment key={s.label}>
            {i > 0 && (
              <div
                className={`flex-1 h-0.5 mx-2 ${
                  isComplete ? 'bg-lsc-rose' : 'bg-earth-200 dark:bg-earth-600'
                }`}
              />
            )}
            <div className="flex flex-col items-center gap-1">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-medium ${
                  isCurrent
                    ? 'bg-lsc-rose text-white'
                    : isComplete
                      ? 'bg-status-success-500 text-white'
                      : 'bg-earth-200 dark:bg-earth-600 text-earth-600 dark:text-earth-400'
                }`}
              >
                {isComplete ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
              </div>
              <span
                className={`text-xs hidden sm:block ${
                  isCurrent
                    ? 'text-lsc-rose font-semibold'
                    : 'text-earth-600 dark:text-earth-400'
                }`}
              >
                {s.label}
              </span>
            </div>
          </React.Fragment>
        )
      })}
    </nav>
  )

  // ---- step content ----

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <div className="space-y-4">
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Family Information
            </h3>

            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Patron Name <span className="text-status-danger-500">*</span>
              </label>
              <input
                type="text"
                value={family.patronName}
                onChange={(e) => setFamily({ ...family, patronName: e.target.value })}
                className="w-full rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
                placeholder={t('placeholder.parent-onboarding.enterPatronName')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Baby Age (months)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={family.babyAgeMonths ?? ''}
                onChange={(e) =>
                  setFamily({
                    ...family,
                    babyAgeMonths: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className="w-full rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
                placeholder={t('placeholder.parent-onboarding.eg3')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Languages spoken
              </label>
              <div className="flex flex-wrap gap-2">
                {COMMON_LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() =>
                      setFamily({ ...family, languages: toggleItem(family.languages, lang) })
                    }
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                      family.languages.includes(lang)
                        ? 'bg-lsc-rose text-white border-lsc-rose'
                        : 'bg-lsc-white dark:bg-earth-700 text-lsc-dark/70 dark:text-lsc-cream/70 border-lsc-border dark:border-earth-600 hover:border-lsc-rose'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )

      case 1:
        return (
          <div className="space-y-4">
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Needs Assessment
            </h3>
            <p className="text-sm text-earth-600 dark:text-earth-400">
              Select all needs identified during the intake conversation.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {COMMON_NEEDS.map((need) => (
                <label
                  key={need}
                  className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors ${
                    needs.needs.includes(need)
                      ? 'bg-lsc-rose/10 border-lsc-rose'
                      : 'bg-lsc-white dark:bg-earth-700 border-lsc-border dark:border-earth-600 hover:border-lsc-rose/50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={needs.needs.includes(need)}
                    onChange={() => setNeeds({ needs: toggleItem(needs.needs, need) })}
                    className="rounded text-lsc-rose focus:ring-lsc-rose"
                  />
                  <span className="text-sm text-earth-800 dark:text-earth-200">{need}</span>
                </label>
              ))}
            </div>
          </div>
        )

      case 2:
        return (
          <div className="space-y-4">
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Resource Recommendations
            </h3>
            <p className="text-sm text-earth-600 dark:text-earth-400">
              Select services to refer this family to.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {AVAILABLE_SERVICES.map((svc) => (
                <label
                  key={svc}
                  className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors ${
                    resources.services.includes(svc)
                      ? 'bg-lsc-rose/10 border-lsc-rose'
                      : 'bg-lsc-white dark:bg-earth-700 border-lsc-border dark:border-earth-600 hover:border-lsc-rose/50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={resources.services.includes(svc)}
                    onChange={() =>
                      setResources({ services: toggleItem(resources.services, svc) })
                    }
                    className="rounded text-lsc-rose focus:ring-lsc-rose"
                  />
                  <span className="text-sm text-earth-800 dark:text-earth-200">{svc}</span>
                </label>
              ))}
            </div>
          </div>
        )

      case 3:
        return (
          <div className="space-y-4">
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Schedule Follow-up
            </h3>

            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Care Coordinator Name
              </label>
              <input
                type="text"
                value={followUp.coordinatorName}
                onChange={(e) => setFollowUp({ ...followUp, coordinatorName: e.target.value })}
                className="w-full rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
                placeholder={t('placeholder.parent-onboarding.assignACoordinator')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Check-in Frequency
              </label>
              <select
                value={followUp.frequency}
                onChange={(e) =>
                  setFollowUp({ ...followUp, frequency: e.target.value as CheckInFrequency })
                }
                className="w-full rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent"
              >
                <option value="weekly">Weekly</option>
                <option value="biweekly">Biweekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
                Risk Level
              </label>
              <div className="flex gap-3">
                {(['low', 'medium', 'high'] as RiskLevel[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setFollowUp({ ...followUp, riskLevel: level })}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-colors capitalize ${
                      followUp.riskLevel === level
                        ? level === 'high'
                          ? 'bg-status-danger-100 border-status-danger-400 text-status-danger-700'
                          : level === 'medium'
                            ? 'bg-status-warning-100 border-status-warning-400 text-status-warning-700'
                            : 'bg-status-success-100 border-status-success-400 text-status-success-700'
                        : 'bg-lsc-white dark:bg-earth-700 border-lsc-border dark:border-earth-600 text-earth-600 dark:text-earth-400 hover:border-earth-400'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )

      case 4:
        return (
          <div className="space-y-4">
            <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              Summary
            </h3>

            <div className="space-y-3">
              <SummarySection title="Family">
                <SummaryItem label="Patron" value={family.patronName} />
                <SummaryItem
                  label="Baby age"
                  value={
                    family.babyAgeMonths != null ? `${family.babyAgeMonths} months` : 'Not specified'
                  }
                />
                <SummaryItem label="Languages" value={family.languages.join(', ')} />
              </SummarySection>

              <SummarySection title="Needs Identified">
                {needs.needs.length > 0 ? (
                  <ul className="list-disc list-inside text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-0.5">
                    {needs.needs.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-earth-600 italic">None selected</p>
                )}
              </SummarySection>

              <SummarySection title="Referrals">
                {resources.services.length > 0 ? (
                  <ul className="list-disc list-inside text-sm text-lsc-dark/70 dark:text-lsc-cream/70 space-y-0.5">
                    {resources.services.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-earth-600 italic">None selected</p>
                )}
              </SummarySection>

              <SummarySection title="Follow-up">
                <SummaryItem
                  label="Coordinator"
                  value={followUp.coordinatorName || 'Not assigned'}
                />
                <SummaryItem label="Frequency" value={followUp.frequency} />
                <SummaryItem label="Risk level" value={followUp.riskLevel} />
              </SummarySection>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 p-6 max-w-3xl mx-auto">
      <h2 className="text-xl font-serif font-semibold text-lsc-dark dark:text-lsc-cream mb-2">
        Parent Intake Session
      </h2>
      <p className="text-sm text-earth-600 dark:text-earth-400 mb-6">
        30-minute guided intake for new parent onboarding
      </p>

      {renderStepIndicator()}

      <div className="min-h-[320px]">{renderStep()}</div>

      {/* Navigation */}
      <div className="flex items-center justify-between mt-8 pt-4 border-t border-lsc-border dark:border-earth-700">
        <button
          type="button"
          onClick={step === 0 ? onCancel : () => setStep(step - 1)}
          className="flex items-center gap-1 px-4 py-2 text-sm font-medium text-earth-600 dark:text-earth-400 hover:text-earth-800 dark:hover:text-earth-200 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          {step === 0 ? 'Cancel' : 'Previous'}
        </button>

        {step < STEPS.length - 1 ? (
          <button
            type="button"
            disabled={!canAdvance()}
            onClick={() => setStep(step + 1)}
            className="flex items-center gap-1 px-5 py-2 rounded-lg text-sm font-medium bg-lsc-rose text-white hover:bg-lsc-rose/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            className="flex items-center gap-1 px-5 py-2 rounded-lg text-sm font-medium bg-status-success-600 text-white hover:bg-status-success-700 transition-colors"
          >
            <Check className="w-4 h-4" />
            Complete Intake
          </button>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function SummarySection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-earth-50 dark:bg-earth-700/50 rounded-lg p-3">
      <h4 className="text-sm font-semibold text-earth-800 dark:text-earth-200 mb-1">{title}</h4>
      {children}
    </div>
  )
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm py-0.5">
      <span className="text-earth-600 dark:text-earth-400">{label}</span>
      <span className="text-earth-800 dark:text-earth-200 font-medium capitalize">{value}</span>
    </div>
  )
}
