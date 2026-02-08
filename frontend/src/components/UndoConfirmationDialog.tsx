import React from 'react';
import { Clock } from 'lucide-react';
import { Modal } from './ui/Modal';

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
  const isExpired = timeRemaining <= 0;
  const percentRemaining = (timeRemaining / totalTimeWindow) * 100;

  const footerContent = (
    <div className="flex gap-3 justify-end w-full">
      <button
        onClick={onCancel}
        disabled={isLoading}
        className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Cancel
      </button>

      <button
        onClick={onConfirm}
        disabled={isLoading || isExpired}
        className={`px-4 py-2 text-sm font-medium rounded-lg text-white ${
          isDestructive
            ? 'bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400'
            : 'bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400'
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
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={isDestructive ? 'Confirm Action' : 'Undo Action?'}
      dismissible={false}
      footer={footerContent}
    >
      <div className="space-y-4">
        {/* Action Description */}
        <div>
          <p className="text-sm text-gray-700">
            <span className="font-medium">Action:</span> {actionDescription}
          </p>
          <p className="text-xs text-gray-600 mt-1">
            Type: <span className="font-mono">{actionType}</span>
          </p>
        </div>

        {/* Destructive Warning */}
        {isDestructive && (
          <div className="bg-orange-50 border border-orange-200 rounded p-3">
            <p className="text-sm text-orange-900">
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
            <p className="text-sm font-medium text-gray-700">
              <Clock size={16} className="inline mr-1" />
              Time remaining
            </p>
            <span className="text-sm font-mono text-gray-600">
              {Math.ceil(timeRemaining)} {timeRemaining === 1 ? 'second' : 'seconds'}
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all duration-1000 ${
                isExpired ? 'bg-red-600' : 'bg-blue-600'
              }`}
              style={{ width: `${percentRemaining}%` }}
            />
          </div>
          {isExpired && (
            <p className="text-xs text-red-600 font-semibold mt-2">
              ⏰ Undo window has expired
            </p>
          )}
        </div>

        {/* Note about learning from mistakes */}
        <div className="bg-blue-50 border border-blue-200 rounded p-3">
          <p className="text-xs text-blue-900">
            <span className="font-semibold">💡 Learning from mistakes:</span> The
            system helps you recover from accidental actions safely. This undo
            operation will be recorded in the audit trail for reference, not blame.
          </p>
        </div>
      </div>
    </Modal>
  );
}
