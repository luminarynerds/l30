/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import * as Sentry from '@sentry/browser'
import toast from 'react-hot-toast'
import { CalendarPlus } from 'lucide-react'
import type { HomeVisitPurpose } from '@/api/domains/services/parent-onboarding-api'
import { t } from '@/i18n'

interface HomeVisitFormData {
  scheduledDate: string
  scheduledTime: string
  purpose: HomeVisitPurpose
  address: string
  notes: string
}

interface HomeVisitSchedulerProps {
  patronId: number
  onSchedule: (data: HomeVisitFormData) => void
}

const PURPOSE_OPTIONS: { value: HomeVisitPurpose; label: string }[] = [
  { value: 'intake', label: 'Intake' },
  { value: 'resource_delivery', label: 'Resource Delivery' },
  { value: 'check_in', label: 'Check-in' },
  { value: 'service_enrollment', label: 'Service Enrollment' },
  { value: 'follow_up', label: 'Follow-up' },
]

const INPUT_CLASSES =
  'w-full rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent'

export default function HomeVisitScheduler({ patronId: _patronId, onSchedule }: HomeVisitSchedulerProps) {
  const [form, setForm] = useState<HomeVisitFormData>({
    scheduledDate: '',
    scheduledTime: '',
    purpose: 'check_in',
    address: '',
    notes: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const update = (field: keyof HomeVisitFormData, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const isValid = form.scheduledDate.length > 0 && form.scheduledTime.length > 0

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isValid) return

    setSubmitting(true)
    try {
      onSchedule(form)
      toast.success(t('toast.parent-onboarding.homeVisitScheduled'))
      setForm({
        scheduledDate: '',
        scheduledTime: '',
        purpose: 'check_in',
        address: '',
        notes: '',
      })
    } catch (err) {
      Sentry.captureException(err)
      toast.error(t('toast.parent-onboarding.failedToScheduleHomeVisit'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bg-lsc-white dark:bg-earth-800 rounded-xl border border-lsc-border dark:border-earth-700 shadow-sm p-5">
      <h3 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream mb-4 flex items-center gap-2">
        <CalendarPlus className="w-5 h-5 text-lsc-rose" aria-hidden="true" />
        Schedule Home Visit
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
              Date <span className="text-status-danger-500">*</span>
            </label>
            <input
              type="date"
              value={form.scheduledDate}
              onChange={e => update('scheduledDate', e.target.value)}
              className={INPUT_CLASSES}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
              Time <span className="text-status-danger-500">*</span>
            </label>
            <input
              type="time"
              value={form.scheduledTime}
              onChange={e => update('scheduledTime', e.target.value)}
              className={INPUT_CLASSES}
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
            Purpose
          </label>
          <select
            value={form.purpose}
            onChange={e => update('purpose', e.target.value)}
            className={INPUT_CLASSES}
          >
            {PURPOSE_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
            Address
          </label>
          <input
            type="text"
            value={form.address}
            onChange={e => update('address', e.target.value)}
            className={INPUT_CLASSES}
            placeholder={t('placeholder.parent-onboarding.homeAddressForThe')}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
            Notes
          </label>
          <textarea
            value={form.notes}
            onChange={e => update('notes', e.target.value)}
            rows={3}
            className={INPUT_CLASSES}
            placeholder={t('placeholder.parent-onboarding.additionalNotesOrInstructions')}
          />
        </div>

        <button
          type="submit"
          disabled={!isValid || submitting}
          className="w-full py-2 rounded-lg text-sm font-medium bg-lsc-rose text-white hover:bg-lsc-rose/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {submitting ? 'Scheduling...' : 'Schedule Visit'}
        </button>
      </form>
    </div>
  )
}
