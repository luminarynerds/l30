/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
interface SaveBarProps {
  isDirty: boolean;
  isSaving?: boolean;
  onSave: () => void | Promise<void>;
  onDiscard?: () => void;
}

export function SaveBar({ isDirty, isSaving = false, onSave, onDiscard }: SaveBarProps) {
  if (!isDirty) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-lsc-white dark:bg-earth-800 border-t border-lsc-border dark:border-earth-700 shadow-lg z-50">
      <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-status-warning-500 rounded-full motion-safe:animate-pulse" />
          <span className="text-sm text-lsc-dark/70 dark:text-lsc-cream/70">
            You have unsaved changes
          </span>
        </div>
        <div className="flex gap-3">
          {onDiscard && (
            <button
              onClick={onDiscard}
              disabled={isSaving}
              className="px-4 py-2 text-lsc-dark/70 dark:text-lsc-cream/70 hover:bg-earth-100 dark:bg-earth-700 dark:hover:bg-earth-700 rounded-lg transition-colors disabled:opacity-50"
            >
              Discard
            </button>
          )}
          <button
            onClick={onSave}
            disabled={isSaving}
            className="px-6 py-2 bg-lsc-rose text-white rounded-lg hover:bg-lsc-rose/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSaving ? (
              <>
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full motion-safe:animate-spin" />
                Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
