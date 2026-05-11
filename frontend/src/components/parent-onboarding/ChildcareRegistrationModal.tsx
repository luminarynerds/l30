/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState } from 'react'
import * as Sentry from '@sentry/browser'
import toast from 'react-hot-toast'
import { Modal } from '@/components/ui/Modal'
import { t } from '@/i18n'

interface RegistrationFormData {
  childName: string
  childAge: number | null
  specialNeeds: string
  emergencyContactName: string
  emergencyContactPhone: string
}

interface ChildcareRegistrationModalProps {
  sessionId: number
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: RegistrationFormData) => void
}

const INPUT_CLASSES =
  'w-full rounded-lg border border-lsc-border dark:border-earth-600 bg-lsc-white dark:bg-earth-700 px-3 py-2 text-sm text-lsc-dark dark:text-lsc-cream focus:ring-2 focus:ring-lsc-rose focus:border-transparent'

export default function ChildcareRegistrationModal({
  sessionId: _sessionId,
  isOpen,
  onClose,
  onSubmit,
}: ChildcareRegistrationModalProps) {
  const [form, setForm] = useState<RegistrationFormData>({
    childName: '',
    childAge: null,
    specialNeeds: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const update = (field: keyof RegistrationFormData, value: string | number | null) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const isValid =
    form.childName.trim().length > 0 &&
    form.childAge != null &&
    form.emergencyContactName.trim().length > 0 &&
    form.emergencyContactPhone.trim().length > 0

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isValid) return

    setSubmitting(true)
    try {
      onSubmit(form)
      toast.success(t('toast.parent-onboarding.registrationSubmitted'))
      setForm({
        childName: '',
        childAge: null,
        specialNeeds: '',
        emergencyContactName: '',
        emergencyContactPhone: '',
      })
      onClose()
    } catch (err) {
      Sentry.captureException(err)
      toast.error(t('toast.parent-onboarding.failedToRegister'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Register for Childcare" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
            Child Name <span className="text-status-danger-500">*</span>
          </label>
          <input
            type="text"
            value={form.childName}
            onChange={e => update('childName', e.target.value)}
            className={INPUT_CLASSES}
            placeholder={t('placeholder.parent-onboarding.enterChildsName')}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
            Age (months) <span className="text-status-danger-500">*</span>
          </label>
          <input
            type="number"
            min={0}
            max={60}
            value={form.childAge ?? ''}
            onChange={e => update('childAge', e.target.value ? Number(e.target.value) : null)}
            className={INPUT_CLASSES}
            placeholder={t('placeholder.parent-onboarding.eg18')}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
            Special Needs / Allergies
          </label>
          <textarea
            value={form.specialNeeds}
            onChange={e => update('specialNeeds', e.target.value)}
            rows={2}
            className={INPUT_CLASSES}
            placeholder={t('placeholder.parent-onboarding.noteAnySpecialNeeds')}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
            Emergency Contact Name <span className="text-status-danger-500">*</span>
          </label>
          <input
            type="text"
            value={form.emergencyContactName}
            onChange={e => update('emergencyContactName', e.target.value)}
            className={INPUT_CLASSES}
            placeholder={t('placeholder.parent-onboarding.emergencyContactFullName')}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 mb-1">
            Emergency Contact Phone <span className="text-status-danger-500">*</span>
          </label>
          <input
            type="tel"
            value={form.emergencyContactPhone}
            onChange={e => update('emergencyContactPhone', e.target.value)}
            className={INPUT_CLASSES}
            placeholder={t('placeholder.guestPassForm.5551234567')}
            required
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-earth-600 dark:text-earth-400 hover:text-earth-800 dark:hover:text-earth-200 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!isValid || submitting}
            className="px-5 py-2 rounded-lg text-sm font-medium bg-lsc-rose text-white hover:bg-lsc-rose/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? 'Registering...' : 'Register'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
