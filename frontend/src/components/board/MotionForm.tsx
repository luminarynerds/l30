/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React, { useState, useRef, useCallback, useEffect } from 'react'
import { X, Loader2 } from 'lucide-react'
import FocusTrap from 'focus-trap-react'
import type { BoardMotion } from './MotionsSection'
import { useTranslation} from '@/i18n'

export interface MotionFormData {
  motion_type: string
  motion_number: string
  title: string
  motion_text: string
  rationale: string
}

interface MotionFormProps {
  motion?: BoardMotion | null
  onSubmit: (data: MotionFormData) => Promise<void>
  onCancel: () => void
  loading?: boolean
}

export default function MotionForm({
  motion,
  onSubmit,
  onCancel,
  loading = false,
}: MotionFormProps): React.ReactElement {
  const { t } = useTranslation()
  const [formData, setFormData] = useState({
    motion_type: motion?.motion_type || 'main',
    motion_number: motion?.motion_number || '',
    title: motion?.title || '',
    motion_text: motion?.motion_text || '',
    rationale: '',
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)

  // Handle Escape key
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && !loading && !submitting) {
      onCancel()
    }
  }, [loading, submitting, onCancel])

  // Focus title input when modal opens
  useEffect(() => {
    titleInputRef.current?.focus()
  }, [])

  const validate = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.title.trim()) {
      newErrors.title = 'Motion title is required'
    }
    if (!formData.motion_text.trim()) {
      newErrors.motion_text = 'Motion text is required'
    }
    if (formData.motion_text.length < 10) {
      newErrors.motion_text = 'Motion text must be at least 10 characters'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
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
      await onSubmit(formData)
    } finally {
      setSubmitting(false)
    }
  }

  const isLoading = submitting || loading

  const dialogTitleId = 'motion-form-title'

  return (
    <FocusTrap
      focusTrapOptions={{
        initialFocus: () => titleInputRef.current,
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
          <div className="sticky top-0 bg-lsc-white dark:bg-earth-800 border-b border-earth-200 dark:border-earth-700 p-6 flex items-center justify-between">
            <h2
              id={dialogTitleId}
              className="text-2xl font-bold text-lsc-dark dark:text-lsc-cream"
            >
              {motion ? 'Edit Motion' : 'Submit Motion'}
            </h2>
            <button
              ref={closeButtonRef}
              onClick={onCancel}
              disabled={isLoading}
              className="p-2 hover:bg-lsc-cream dark:hover:bg-earth-700 rounded-lg transition-colors disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-lsc-rose"
              aria-label={t('aria.board.closeMotionForm')}
            >
              <X className="w-6 h-6 text-lsc-dark dark:text-lsc-cream" aria-hidden="true" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Title */}
            <div>
              <label htmlFor="motion-title" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Motion Title <span className="text-status-danger-600" aria-label={t('aria.addRoleModal.required')}>*</span>
              </label>
              <input
                ref={titleInputRef}
                type="text"
                id="motion-title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                disabled={isLoading}
                aria-required="true"
                aria-invalid={!!errors.title}
                aria-describedby={errors.title ? 'motion-title-error' : undefined}
                className={`w-full px-4 py-2 rounded-lg border ${
                  errors.title
                    ? 'border-status-danger-500 bg-status-danger-50 dark:bg-status-danger-900/20'
                    : 'border-earth-200 dark:border-earth-700'
                } bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50`}
                placeholder={t('components.board.motionForm.motionToApproveBudgetAmendment')}
              />
              {errors.title && (
                <p id="motion-title-error" role="alert" className="text-sm text-status-danger-600 dark:text-status-danger-400 mt-1">{errors.title}</p>
              )}
            </div>

            {/* Motion Type */}
            <div>
              <label htmlFor="motion-type" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Motion Type <span className="text-status-danger-600" aria-label={t('aria.addRoleModal.required')}>*</span>
              </label>
              <select
                id="motion-type"
                name="motion_type"
                value={formData.motion_type}
                onChange={handleChange}
                disabled={isLoading}
                className="w-full px-4 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50"
              >
                <option value="main">Main Motion</option>
                <option value="amendment">Amendment</option>
                <option value="subsidiary">Subsidiary Motion</option>
                <option value="privileged">Privileged Motion</option>
                <option value="incidental">Incidental Motion</option>
              </select>
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                Main motions introduce new business. Amendments modify pending motions.
              </p>
            </div>

            {/* Motion Number */}
            <div>
              <label htmlFor="motion-number" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Motion Number
              </label>
              <input
                type="text"
                id="motion-number"
                name="motion_number"
                value={formData.motion_number}
                onChange={handleChange}
                disabled={isLoading}
                className="w-full px-4 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50"
                placeholder="e.g. 2026-04-001"
              />
              <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                Optional. Will be auto-generated if left blank.
              </p>
            </div>

            {/* Motion Text */}
            <div>
              <label htmlFor="motion-text" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Motion Text <span className="text-status-danger-600" aria-label={t('aria.addRoleModal.required')}>*</span>
              </label>
              <textarea
                id="motion-text"
                name="motion_text"
                value={formData.motion_text}
                onChange={handleChange}
                disabled={isLoading}
                rows={5}
                aria-required="true"
                aria-invalid={!!errors.motion_text}
                aria-describedby={errors.motion_text ? 'motion-text-error' : 'motion-text-hint'}
                className={`w-full px-4 py-2 rounded-lg border ${
                  errors.motion_text
                    ? 'border-status-danger-500 bg-status-danger-50 dark:bg-status-danger-900/20'
                    : 'border-earth-200 dark:border-earth-700'
                } bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50`}
                placeholder={t('components.board.motionForm.iMoveThatTheBoard')}
              />
              <p id="motion-text-hint" className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
                The exact language of the motion as it will be recorded in the minutes.
              </p>
              {errors.motion_text && (
                <p id="motion-text-error" role="alert" className="text-sm text-status-danger-600 dark:text-status-danger-400 mt-1">{errors.motion_text}</p>
              )}
            </div>

            {/* Rationale */}
            <div>
              <label htmlFor="motion-rationale" className="block text-sm font-medium text-lsc-dark dark:text-lsc-cream mb-2">
                Rationale
              </label>
              <textarea
                id="motion-rationale"
                name="rationale"
                value={formData.rationale}
                onChange={handleChange}
                disabled={isLoading}
                rows={2}
                className="w-full px-4 py-2 rounded-lg border border-earth-200 dark:border-earth-700 bg-white dark:bg-earth-700 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose disabled:opacity-50"
                placeholder="Why is this motion being proposed?"
              />
            </div>

            {/* Info Box */}
            <div className="p-4 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-800/50 rounded-lg">
              <p className="text-sm text-earth-800 dark:text-lsc-rose-light">
                <strong>Note:</strong> After submission, your motion will need to be seconded by another board member before it can be discussed and voted upon.
              </p>
            </div>

            {/* Buttons */}
            <div className="flex gap-3 pt-4 border-t border-earth-200 dark:border-earth-700">
              <button
                type="button"
                onClick={onCancel}
                disabled={isLoading}
                className="flex-1 px-4 py-2 rounded-lg border border-earth-200 dark:border-earth-700 text-lsc-dark dark:text-lsc-cream hover:bg-lsc-cream dark:hover:bg-earth-700 transition-colors disabled:opacity-50 font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-lsc-rose hover:bg-lsc-rose/90 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                {isLoading && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                {motion ? 'Update Motion' : 'Submit Motion'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </FocusTrap>
  )
}
