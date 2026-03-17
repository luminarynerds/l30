/**
 * RegretRecoveryConfirmDialog
 *
 * A confirmation dialog for destructive actions that shows users exactly
 * what their recovery options are at each time horizon.
 *
 * For every destructive action, this dialog answers:
 * - What if they immediately regret it?
 * - Can they undo within 5 minutes?
 * - Can they undo within 1 hour?
 * - Can they undo with help within 1 day?
 * - Can they undo with IT help within 1 week?
 * - Is it truly gone forever after that?
 *
 * Regret is human. Recovery should be possible.
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import FocusTrap from 'focus-trap-react'
import { AlertTriangle, Clock, Shield, ShieldCheck, ShieldX, HelpCircle, User, UserCog, Server, X } from 'lucide-react'
import type { RegretRecoveryTimeline, RecoveryWindow } from '@/hooks/useRegretRecovery'
import { DIFFICULTY_LABELS, SEVERITY_COLORS } from '@/hooks/useRegretRecovery'
import { useTranslation } from '@/i18n'

export interface RegretRecoveryConfirmDialogProps {
  isOpen: boolean
  timeline: RegretRecoveryTimeline
  /** Override the action label displayed in the dialog */
  title?: string
  /** Additional context message */
  message?: string
  /** Text for the confirm button */
  confirmText?: string
  /** Text for the cancel button */
  cancelText?: string
  onConfirm: () => void | Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

function DifficultyIcon({ difficulty }: { difficulty: RecoveryWindow['difficulty'] }) {
  const { t } = useTranslation()
  switch (difficulty) {
    case 'self_service':
      return <User className="w-4 h-4 text-green-600 dark:text-green-400" />
    case 'staff_help':
      return <UserCog className="w-4 h-4 text-brand-accent dark:text-brand-accent-light" />
    case 'admin_help':
      return <Shield className="w-4 h-4 text-amber-600 dark:text-amber-400" />
    case 'it_help':
      return <Server className="w-4 h-4 text-orange-600 dark:text-orange-400" />
    case 'impossible':
      return <ShieldX className="w-4 h-4 text-red-600 dark:text-red-400" />
  }
}

function RecoveryWindowRow({ window }: { window: RecoveryWindow }) {
  return (
    <div
      className={`flex items-start gap-3 py-2 px-3 rounded-lg ${
        window.available
          ? 'bg-white dark:bg-earth-700/50'
          : 'bg-red-50/50 dark:bg-red-900/10 opacity-75'
      }`}
    >
      <div className="flex-shrink-0 mt-0.5">
        <DifficultyIcon difficulty={window.difficulty} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <Clock className="w-3 h-3 text-earth-500 dark:text-earth-300 flex-shrink-0" />
          <span className="text-xs font-semibold text-earth-700 dark:text-earth-200">
            {window.timeframe}
          </span>
          {!window.available && (
            <span className="text-[10px] font-medium text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30 px-1.5 py-0.5 rounded">
              Not available
            </span>
          )}
        </div>
        <p className="text-xs text-earth-600 dark:text-earth-300 mt-0.5">
          {window.method}
        </p>
        <p className="text-[10px] text-earth-500 dark:text-earth-300 mt-0.5 italic">
          {DIFFICULTY_LABELS[window.difficulty]}
        </p>
      </div>
    </div>
  )
}

function SeverityBadge({ severity }: { severity: RegretRecoveryTimeline['severity'] }) {
  const colors = SEVERITY_COLORS[severity]
  const labels = {
    low: 'Low impact',
    medium: 'Medium impact',
    high: 'High impact',
    critical: 'Critical',
  }

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${colors.bg} ${colors.text} ${colors.border} border`}>
      {severity === 'critical' ? (
        <AlertTriangle className="w-3 h-3" />
      ) : severity === 'high' ? (
        <ShieldX className="w-3 h-3" />
      ) : severity === 'medium' ? (
        <Shield className="w-3 h-3" />
      ) : (
        <ShieldCheck className="w-3 h-3" />
      )}
      {labels[severity]}
    </span>
  )
}

export function RegretRecoveryConfirmDialog({
  isOpen,
  timeline,
  title,
  message,
  confirmText,
  cancelText = 'Go back',
  onConfirm,
  onCancel,
  isLoading = false,
}: RegretRecoveryConfirmDialogProps) {
  const [loading, setLoading] = useState(false)
  const [typedConfirmation, setTypedConfirmation] = useState('')
  const cancelButtonRef = useRef<HTMLButtonElement>(null)

  const isProcessing = loading || isLoading

  // Focus the cancel button (safest default for destructive actions)
  useEffect(() => {
    if (isOpen) {
      setTypedConfirmation('')
      const timer = setTimeout(() => cancelButtonRef.current?.focus(), 0)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  // Lock body scroll
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape' && !isProcessing) {
      onCancel()
    }
  }, [isProcessing, onCancel])

  const handleConfirm = async () => {
    setLoading(true)
    try {
      await onConfirm()
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  const displayTitle = title || timeline.action_label
  const needsTypedConfirm = timeline.requires_typed_confirmation
  const typedConfirmValid = !needsTypedConfirm || typedConfirmation === 'DELETE'
  const colors = SEVERITY_COLORS[timeline.severity]

  const availableWindows = timeline.windows.filter(w => w.available)
  const unavailableWindows = timeline.windows.filter(w => !w.available)
  const hasRecoveryOptions = availableWindows.length > 0

  // Determine confirm button text based on severity
  const defaultConfirmText = timeline.severity === 'critical'
    ? 'I understand, proceed'
    : timeline.severity === 'high'
      ? 'Yes, proceed'
      : 'Confirm'

  return (
    <FocusTrap
      active={isOpen}
      focusTrapOptions={{
        initialFocus: () => cancelButtonRef.current,
        allowOutsideClick: false,
        escapeDeactivates: false,
        fallbackFocus: () => cancelButtonRef.current || document.body,
        returnFocusOnDeactivate: true,
      }}
    >
      <div
        className="fixed inset-0 z-50"
        role="presentation"
        onKeyDown={handleKeyDown}
      >
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black/50"
          aria-hidden="true"
          onClick={() => !isProcessing && onCancel()}
        />

        {/* Dialog */}
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="regret-recovery-title"
            aria-describedby="regret-recovery-desc"
            className="bg-white dark:bg-earth-800 rounded-xl max-w-lg w-full shadow-xl max-h-[90vh] flex flex-col"
          >
            {/* Header */}
            <div className={`p-4 sm:p-5 border-b border-earth-200 dark:border-earth-700 flex items-start justify-between gap-3 ${colors.bg} rounded-t-xl`}>
              <div className="flex items-start gap-3">
                <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                  timeline.severity === 'critical' || timeline.severity === 'high'
                    ? 'bg-red-100 dark:bg-red-900/40'
                    : 'bg-amber-100 dark:bg-amber-900/40'
                }`}>
                  <AlertTriangle className={`w-5 h-5 ${colors.icon}`} />
                </div>
                <div>
                  <h2 id="regret-recovery-title" className="text-base font-bold text-earth-900 dark:text-earth-50">
                    {displayTitle}
                  </h2>
                  <div className="mt-1">
                    <SeverityBadge severity={timeline.severity} />
                  </div>
                </div>
              </div>
              <button
                onClick={() => !isProcessing && onCancel()}
                className="text-earth-500 hover:text-earth-700 dark:text-earth-300 dark:hover:text-earth-200 p-1"
                aria-label="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content - scrollable */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4" id="regret-recovery-desc">
              {/* Custom message */}
              {message && (
                <p className="text-sm text-earth-700 dark:text-earth-200">
                  {message}
                </p>
              )}

              {/* What will be affected */}
              <div className="space-y-2">
                {timeline.what_is_lost && (
                  <div className="flex items-start gap-2">
                    <ShieldX className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-red-700 dark:text-red-300">What changes</p>
                      <p className="text-xs text-earth-600 dark:text-earth-300">{timeline.what_is_lost}</p>
                    </div>
                  </div>
                )}
                {timeline.what_is_kept && (
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-green-700 dark:text-green-300">What is preserved</p>
                      <p className="text-xs text-earth-600 dark:text-earth-300">{timeline.what_is_kept}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Recovery Timeline */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-4 h-4 text-earth-500 dark:text-earth-300" />
                  <h3 className="text-xs font-bold text-earth-700 dark:text-earth-200 uppercase tracking-wide">
                    Recovery Timeline
                  </h3>
                </div>

                <div className="space-y-1.5">
                  {availableWindows.map((w, i) => (
                    <RecoveryWindowRow key={i} window={w} />
                  ))}
                  {unavailableWindows.map((w, i) => (
                    <RecoveryWindowRow key={`unavail-${i}`} window={w} />
                  ))}
                </div>
              </div>

              {/* Reassurance */}
              {timeline.reassurance && (
                <div className="flex items-start gap-2 p-3 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg">
                  <HelpCircle className="w-4 h-4 text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-earth-800 dark:text-brand-accent-light/80">
                    {timeline.reassurance}
                  </p>
                </div>
              )}

              {/* Soft delete indicator */}
              {timeline.soft_delete && (
                <div className="flex items-start gap-2 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                  <ShieldCheck className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-green-800 dark:text-green-200">
                    This action uses soft delete. The data is preserved and can be restored.
                  </p>
                </div>
              )}

              {!hasRecoveryOptions && !timeline.soft_delete && (
                <div className="flex items-start gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-xs font-semibold text-red-800 dark:text-red-200">
                    This action is permanent and cannot be undone.
                  </p>
                </div>
              )}

              {/* Typed confirmation */}
              {needsTypedConfirm && (
                <div className="space-y-2 pt-2 border-t border-earth-200 dark:border-earth-700">
                  <label className="block text-xs font-semibold text-earth-700 dark:text-earth-200">
                    Type <span className="font-mono text-red-600 dark:text-red-400">DELETE</span> to confirm
                  </label>
                  <input
                    type="text"
                    value={typedConfirmation}
                    onChange={(e) => setTypedConfirmation(e.target.value)}
                    placeholder={t('components.dialogs.regretRecoveryConfirmDialog.typeDeleteToConfirm')}
                    className="w-full px-3 py-2 text-sm border border-earth-300 dark:border-earth-500 rounded-lg bg-white dark:bg-earth-700 text-earth-900 dark:text-earth-50 placeholder:text-earth-400 dark:placeholder:text-earth-500 focus:ring-2 focus:ring-red-500 focus:border-red-500"
                    aria-label={t('components.dialogs.regretRecoveryConfirmDialog.typeDeleteToConfirmThis')}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
              )}
            </div>

            {/* Footer buttons */}
            <div className="flex flex-col-reverse sm:flex-row gap-3 p-4 sm:p-5 border-t border-earth-200 dark:border-earth-700">
              <button
                ref={cancelButtonRef}
                onClick={() => !isProcessing && onCancel()}
                disabled={isProcessing}
                className="flex-1 px-4 py-2.5 sm:py-2 rounded-lg border border-earth-200 dark:border-earth-700 text-earth-700 dark:text-earth-200 hover:bg-earth-100 dark:hover:bg-earth-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm"
              >
                {cancelText}
              </button>
              <button
                onClick={handleConfirm}
                disabled={isProcessing || !typedConfirmValid}
                className={`flex-1 px-4 py-2.5 sm:py-2 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm transition-colors ${
                  timeline.severity === 'critical' || timeline.severity === 'high'
                    ? 'bg-red-600 hover:bg-red-700'
                    : timeline.severity === 'medium'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-brand-accent hover:bg-brand-accent/90'
                }`}
              >
                {isProcessing ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="w-4 h-4 motion-safe:animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Processing...
                  </span>
                ) : (
                  confirmText || defaultConfirmText
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </FocusTrap>
  )
}
