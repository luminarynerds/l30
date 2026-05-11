/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState, useRef, useCallback, useEffect } from 'react'
import { X, Loader2 } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import type { Committee } from './CommitteesSection'
import { useTranslation} from '@/i18n'

export interface CommitteeFormData {
  name: string
  description: string
  committee_type: string
  status: string
  purpose: string
  meeting_schedule: string
  max_members: number | null
  min_members: number | null
  established_date: string | undefined
  is_public: boolean
  parent_committee_id: number | null
}

interface CommitteeFormProps {
  committee?: Committee | null
  committees: Committee[]
  onSubmit: (data: CommitteeFormData) => Promise<void>
  onCancel: () => void
  loading?: boolean
}

export default function CommitteeForm({
  committee,
  committees,
  onSubmit,
  onCancel,
  loading = false,
}: CommitteeFormProps): React.ReactElement {
  const { t } = useTranslation()
  const [formData, setFormData] = useState({
    name: committee?.name || '',
    description: committee?.description || '',
    committee_type: committee?.committee_type || 'standing',
    status: committee?.status || 'active',
    purpose: committee?.purpose || '',
    meeting_schedule: committee?.meeting_schedule || '',
    max_members: committee?.max_members || '',
    min_members: committee?.min_members || '',
    established_date: committee?.established_date
      ? new Date(committee.established_date).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
    is_public: committee?.is_public ?? true,
    parent_committee_id: committee?.parent_committee_id || '',
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)

  // Handle Escape key
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && !loading && !submitting) {
      onCancel()
    }
  }, [loading, submitting, onCancel])

  // Focus name input when modal opens
  useEffect(() => {
    nameInputRef.current?.focus()
  }, [])

  const validate = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = 'Committee name is required'
    }
    if (!formData.committee_type) {
      newErrors.committee_type = 'Committee type is required'
    }
    if (formData.min_members && formData.max_members) {
      const min = parseInt(String(formData.min_members), 10)
      const max = parseInt(String(formData.max_members), 10)
      if (min > max) {
        newErrors.min_members = 'Minimum cannot exceed maximum'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target
    const newValue = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    setFormData((prev) => ({ ...prev, [name]: newValue }))
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev }
        delete newErrors[name]
        return newErrors
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validate()) return

    try {
      setSubmitting(true)
      const submitData = {
        ...formData,
        max_members: formData.max_members ? parseInt(String(formData.max_members), 10) : null,
        min_members: formData.min_members ? parseInt(String(formData.min_members), 10) : null,
        parent_committee_id: formData.parent_committee_id ? parseInt(String(formData.parent_committee_id), 10) : null,
      }
      await onSubmit(submitData)
    } finally {
      setSubmitting(false)
    }
  }

  const isLoading = submitting || loading

  const dialogTitleId = 'committee-form-title'

  // Filter out current committee from parent options
  const parentOptions = committees.filter(
    (c) => c.id !== committee?.id && c.status === 'active' && c.committee_type !== 'subcommittee'
  )

  return (
    <FocusTrap
      focusTrapOptions={{
        initialFocus: () => nameInputRef.current,
        allowOutsideClick: true,
        escapeDeactivates: false,
        fallbackFocus: () => closeButtonRef.current || document.body,
        returnFocusOnDeactivate: true,
      }}
    >
      <div
        className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
        role="presentation"
        onKeyDown={handleKeyDown}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={dialogTitleId}
          className="bg-lsc-white dark:bg-earth-800 rounded-xl shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="sticky top-0 bg-lsc-white dark:bg-earth-800 border-b border-lsc-border dark:border-earth-700 p-6 flex items-center justify-between">
            <h2
              id={dialogTitleId}
              className="font-serif text-2xl font-bold text-lsc-dark dark:text-lsc-cream"
            >
              {committee ? 'Edit Committee' : 'Create Committee'}
            </h2>
            <button
              ref={closeButtonRef}
              onClick={onCancel}
              disabled={isLoading}
              className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-lsc-rose"
              aria-label={t('aria.board.closeCommitteeForm')}
            >
              <X className="w-6 h-6 text-lsc-dark dark:text-lsc-cream" aria-hidden="true" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Name */}
            <div>
              <label htmlFor="committee-name" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Committee Name <span className="text-status-danger-600" aria-label={t('aria.addRoleModal.required')}>*</span>
              </label>
              <input
                ref={nameInputRef}
                type="text"
                id="committee-name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                disabled={isLoading}
                aria-required="true"
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'committee-name-error' : undefined}
                className={`w-full px-4 py-2 rounded-lg border ${
                  errors.name
                    ? 'border-status-danger-500 bg-status-danger-50 dark:bg-status-danger-900/20'
                    : 'border-lsc-border dark:border-earth-700'
                } bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50`}
                placeholder={t('placeholder.board.financeCommittee')}
              />
              {errors.name && (
                <p id="committee-name-error" role="alert" className="text-sm text-status-danger-600 dark:text-status-danger-400 mt-1">{errors.name}</p>
              )}
            </div>

            {/* Type and Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="committee-type" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Committee Type <span className="text-status-danger-600" aria-label={t('aria.addRoleModal.required')}>*</span>
                </label>
                <select
                  id="committee-type"
                  name="committee_type"
                  value={formData.committee_type}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50"
                >
                  <option value="standing">Standing Committee</option>
                  <option value="ad_hoc">Ad Hoc Committee</option>
                  <option value="advisory">Advisory Committee</option>
                  <option value="subcommittee">Subcommittee</option>
                </select>
              </div>

              {committee && (
                <div>
                  <label htmlFor="committee-status" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                    Status
                  </label>
                  <select
                    id="committee-status"
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    disabled={isLoading}
                    className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              )}
            </div>

            {/* Description */}
            <div>
              <label htmlFor="committee-description" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Description
              </label>
              <textarea
                id="committee-description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                disabled={isLoading}
                rows={2}
                className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50"
                placeholder={t('components.board.committeeForm.briefDescriptionOfTheCommittee')}
              />
            </div>

            {/* Purpose */}
            <div>
              <label htmlFor="committee-purpose" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Purpose / Charter
              </label>
              <textarea
                id="committee-purpose"
                name="purpose"
                value={formData.purpose}
                onChange={handleChange}
                disabled={isLoading}
                rows={3}
                className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50"
                placeholder={t('components.board.committeeForm.theCommitteeSPurposeAnd')}
              />
            </div>

            {/* Meeting Schedule */}
            <div>
              <label htmlFor="committee-schedule" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Meeting Schedule
              </label>
              <input
                type="text"
                id="committee-schedule"
                name="meeting_schedule"
                value={formData.meeting_schedule}
                onChange={handleChange}
                disabled={isLoading}
                className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50"
                placeholder={t('components.board.committeeForm.monthlyFirstTuesdayAtPm')}
              />
            </div>

            {/* Member Limits */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="committee-min-members" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Min Members
                </label>
                <input
                  type="number"
                  id="committee-min-members"
                  name="min_members"
                  value={formData.min_members}
                  onChange={handleChange}
                  disabled={isLoading}
                  min="1"
                  className={`w-full px-4 py-2 rounded-lg border ${
                    errors.min_members
                      ? 'border-status-danger-500 bg-status-danger-50 dark:bg-status-danger-900/20'
                      : 'border-lsc-border dark:border-earth-700'
                  } bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50`}
                  placeholder={t('placeholder.volunteerManagement.3')}
                />
                {errors.min_members && (
                  <p className="text-sm text-status-danger-600 dark:text-status-danger-400 mt-1">{errors.min_members}</p>
                )}
              </div>

              <div>
                <label htmlFor="committee-max-members" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Max Members
                </label>
                <input
                  type="number"
                  id="committee-max-members"
                  name="max_members"
                  value={formData.max_members}
                  onChange={handleChange}
                  disabled={isLoading}
                  min="1"
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50"
                  placeholder={t('placeholder.board.7')}
                />
              </div>

              <div>
                <label htmlFor="committee-established" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Established Date
                </label>
                <input
                  type="date"
                  id="committee-established"
                  name="established_date"
                  value={formData.established_date}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50"
                />
              </div>
            </div>

            {/* Parent Committee (for subcommittees) */}
            {formData.committee_type === 'subcommittee' && parentOptions.length > 0 && (
              <div>
                <label htmlFor="committee-parent" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                  Parent Committee
                </label>
                <select
                  id="committee-parent"
                  name="parent_committee_id"
                  value={formData.parent_committee_id}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="w-full px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 bg-lsc-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50"
                >
                  <option value="">Select parent committee...</option>
                  {parentOptions.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Public Visibility */}
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="committee-public"
                name="is_public"
                checked={formData.is_public}
                onChange={handleChange}
                disabled={isLoading}
                className="w-5 h-5 rounded border-lsc-border dark:border-earth-700 text-lsc-rose focus:ring-lsc-rose"
              />
              <label htmlFor="committee-public" className="text-sm font-medium text-lsc-dark dark:text-lsc-cream">
                Publicly visible (show on public board page)
              </label>
            </div>

            {/* Buttons */}
            <div className="flex gap-3 pt-4 border-t border-lsc-border dark:border-earth-700">
              <button
                type="button"
                onClick={onCancel}
                disabled={isLoading}
                className="flex-1 px-4 py-2 rounded-lg border border-lsc-border dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors disabled:opacity-50 font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                {isLoading && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                {committee ? 'Update Committee' : 'Create Committee'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </FocusTrap>
  )
}
