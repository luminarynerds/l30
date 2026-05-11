/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { ModalBackdrop } from '@/components/ui/ModalBackdrop'

interface UndoConfirmationDialogProps {
  isOpen: boolean;
  actionType: string;
  actionDescription: string;
  isDestructive: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
  timeRemaining?: number;
  totalTimeWindow?: number;
}

/**
 * Confirmation dialog for undo operations
 *
 * Shows:
 * - Warning for destructive actions
 * - Action description
 * - Time remaining
 * - Confirm/Cancel buttons
 */
export function UndoConfirmationDialog({
  isOpen,
  actionType,
  actionDescription,
  isDestructive,
  onConfirm,
  onCancel,
  isLoading = false,
  timeRemaining = 0,
  totalTimeWindow = 5,
}: UndoConfirmationDialogProps) {
  if (!isOpen) return null;

  const isExpired = timeRemaining <= 0;
  const percentRemaining = (timeRemaining / totalTimeWindow) * 100;

  return (
    <ModalBackdrop onClose={onCancel} title="Confirm Action">
      <div className="bg-lsc-white dark:bg-earth-800 rounded-lg shadow-lg max-w-md w-full mx-4">
        {/* Header */}
        <div className="px-6 py-4 border-b border-lsc-border dark:border-earth-700">
          <div className="flex items-center gap-3">
            {isDestructive ? (
              <AlertTriangle className="text-status-warning-600" size={24} />
            ) : (
              <CheckCircle className="text-lsc-rose dark:text-lsc-rose-light" size={24} />
            )}
            <h2 className="font-serif text-lg font-semibold text-lsc-dark dark:text-lsc-cream">
              {isDestructive ? 'Confirm Action' : 'Undo Action?'}
            </h2>
          </div>
        </div>

        {/* Content */}
        <div className="px-6 py-4 space-y-4">
          {/* Action Description */}
          <div>
            <p className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
              <span className="font-medium">Action:</span> {actionDescription}
            </p>
            <p className="text-xs text-lsc-dark/70 dark:text-lsc-cream/70 mt-1">
              Type: <span className="font-mono">{actionType}</span>
            </p>
          </div>

          {/* Destructive Warning */}
          {isDestructive && (
            <div className="bg-status-warning-50 dark:bg-status-warning-900/20 border border-status-warning-200 dark:border-status-warning-800 rounded p-3">
              <p className="text-sm text-status-warning-900 dark:text-status-warning-200">
                <span className="font-semibold">⚠️ Warning:</span> This action
                reverses a destructive operation. It may affect patron accounts,
                financial records, or other critical data. Please review
                carefully.
              </p>
            </div>
          )}

          {/* Time Remaining */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70">
                <Clock size={16} className="inline mr-1" />
                Time remaining
              </p>
              <span className="text-sm font-mono text-lsc-dark/70 dark:text-lsc-cream/70">
                {Math.ceil(timeRemaining)} {timeRemaining === 1 ? 'second' : 'seconds'}
              </span>
            </div>
            <div className="w-full bg-earth-200 dark:bg-earth-600 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-1000 ${
                  isExpired ? 'bg-status-danger-600' : 'bg-lsc-rose'
                }`}
                style={{ width: `${percentRemaining}%` }}
              />
            </div>
            {isExpired && (
              <p className="text-xs text-status-danger-600 font-semibold mt-2">
                ⏰ Undo window has expired
              </p>
            )}
          </div>

          {/* Note about learning from mistakes */}
          <div className="bg-earth-50 dark:bg-earth-800/20 border border-lsc-border dark:border-earth-700 rounded p-3">
            <p className="text-xs text-earth-900 dark:text-lsc-rose-light/80">
              <span className="font-semibold">💡 Learning from mistakes:</span> The
              system helps you recover from accidental actions safely. This undo
              operation will be recorded in the audit trail for reference, not blame.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="px-6 py-4 border-t border-lsc-border dark:border-earth-700 flex gap-3 justify-end">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-lsc-dark/70 dark:text-lsc-cream/70 bg-earth-100 dark:bg-earth-700 hover:bg-earth-200 dark:hover:bg-earth-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>

          <button
            onClick={onConfirm}
            disabled={isLoading || isExpired}
            className={`px-4 py-2 text-sm font-medium rounded-lg text-white ${
              isDestructive
                ? 'bg-status-warning-600 hover:bg-status-warning-700 disabled:bg-status-warning-400'
                : 'bg-lsc-rose hover:bg-lsc-rose/90 disabled:bg-earth-400'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isLoading ? (
              <>
                <span className="inline-block motion-safe:animate-spin mr-2">⚙️</span>
                Processing...
              </>
            ) : isExpired ? (
              'Time Expired'
            ) : (
              isDestructive ? 'Confirm Undo' : 'Undo'
            )}
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}
