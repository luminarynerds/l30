import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, XCircle } from 'lucide-react';

interface UndoNotificationProps {
  id: string;
  actionType: string;
  actionDescription: string;
  timeWindowMinutes: number;
  onUndo: () => void;
  onDismiss: () => void;
  isLoading?: boolean;
  success?: boolean;
  error?: string;
}

/**
 * Notification component for undo actions
 *
 * Shows:
 * - Action description
 * - Time remaining to undo
 * - Undo button (auto-hides when time expires)
 * - Status feedback
 */
export function UndoNotification({
  id: _id,
  actionType,
  actionDescription,
  timeWindowMinutes,
  onUndo,
  onDismiss,
  isLoading = false,
  success = false,
  error = null,
}: UndoNotificationProps) {
  const [timeRemaining, setTimeRemaining] = useState(timeWindowMinutes);
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          setIsExpired(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Auto-dismiss after 3 seconds on success
  useEffect(() => {
    if (success) {
      const timer = setTimeout(onDismiss, 3000);
      return () => clearTimeout(timer);
    }
  }, [success, onDismiss]);

  if (success) {
    return (
      <div className="fixed bottom-4 right-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 shadow-lg flex items-center gap-3" role="status">
        <CheckCircle aria-hidden="true" className="text-green-600" size={20} />
        <div>
          <p className="text-sm font-medium text-green-900 dark:text-green-200">{actionDescription}</p>
          <p className="text-xs text-green-700 dark:text-green-300">Successfully undone</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed bottom-4 right-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 shadow-lg flex items-center gap-3" role="alert">
        <XCircle aria-hidden="true" className="text-red-600" size={20} />
        <div className="flex-1">
          <p className="text-sm font-medium text-red-900 dark:text-red-200">{actionDescription}</p>
          <p className="text-xs text-red-700 dark:text-red-300">{error}</p>
        </div>
        <button
          onClick={onDismiss}
          className="text-red-600 hover:text-red-900 dark:text-red-200 ml-2"
          aria-label="Dismiss notification"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 bg-earth-50 dark:bg-earth-800/20 border border-earth-200 dark:border-earth-700 rounded-lg p-4 shadow-lg max-w-sm" role="alert">
      <div className="flex items-start gap-3">
        <AlertCircle aria-hidden="true" className="text-brand-accent dark:text-brand-accent-light flex-shrink-0 mt-0.5" size={20} />

        <div className="flex-1">
          <p className="text-sm font-medium text-earth-900 dark:text-brand-accent-light/80">{actionDescription}</p>
          <p className="text-xs text-brand-accent dark:text-brand-accent-light mt-1">
            Undo window expires in{' '}
            <span className="font-semibold">
              {timeRemaining} {timeRemaining === 1 ? 'second' : 'seconds'}
            </span>
          </p>

          {isExpired && (
            <p className="text-xs text-brand-accent dark:text-brand-accent-light font-semibold mt-2">
              ⏰ Undo window has expired
            </p>
          )}

          <div className="mt-3 w-full bg-earth-200 rounded-full h-1.5">
            <div
              className="bg-brand-accent h-1.5 rounded-full transition-all duration-1000"
              style={{
                width: `${(timeRemaining / timeWindowMinutes) * 100}%`,
              }}
            />
          </div>
        </div>

        <div className="flex gap-2 flex-shrink-0 ml-2">
          {!isExpired && (
            <button
              onClick={onUndo}
              disabled={isLoading || isExpired}
              className={`px-3 py-1 text-sm font-medium rounded ${
                isLoading || isExpired
                  ? 'bg-earth-100 dark:bg-earth-800/30 text-earth-400 cursor-not-allowed'
                  : 'bg-brand-accent text-white hover:bg-brand-accent/90'
              }`}
            >
              {isLoading ? 'Undoing...' : 'Undo'}
            </button>
          )}

          <button
            onClick={onDismiss}
            className="text-brand-accent dark:text-brand-accent-light hover:text-brand-accent dark:text-brand-accent-light/80"
            aria-label="Dismiss notification"
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>
      </div>
    </div>
  );
}
