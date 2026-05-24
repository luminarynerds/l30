/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from 'react'
import { Save, Pause, Play, Loader2, AlertCircle, Check } from 'lucide-react'

export type CourseSaveStatus =
  | 'idle'
  | 'writing'
  | 'saving'
  | 'saved'
  | 'failed-retry'
  | 'validation-error'

interface Props {
  status: CourseSaveStatus
  lastSavedAt: Date | null
  errorMessage?: string | undefined
  onManualSave: () => void
  paused: boolean
  onTogglePause: () => void
}

function formatRelative(date: Date, now: Date): string {
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (seconds < 10) return 'just now'
  if (seconds < 60) return `${seconds} seconds ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`
  const hours = Math.floor(minutes / 60)
  return `${hours} hour${hours === 1 ? '' : 's'} ago`
}

function formatAbsolute(date: Date): string {
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

/**
 * Save-status bar for course-form autosave.
 *
 * Surfaces five states to a single role=status region:
 *   - "Writing..."                     (2s debounce in flight)
 *   - "Saving..."                      (PUT in flight)
 *   - "Saved <abs> - <rel> ago"        (success; relative ticker rerenders every 30s)
 *   - "Last save failed - retrying"    (5xx; transient, not a toast)
 *   - "<detail> - fix to continue"     (4xx; autosave pauses until field changes)
 *
 * Explicit Save button and Pause/Resume autosave toggle live alongside the
 * status to preserve user agency (ND/a11y; autosave-only feels acted-upon).
 *
 * Absolute clock time stays visible even after the relative ticks — clock-
 * blindness mitigation. The 30s ticker is intentionally coarse to avoid
 * announcing to screen readers on every keystroke.
 */
export default function CourseSaveStatusBar({
  status,
  lastSavedAt,
  errorMessage,
  onManualSave,
  paused,
  onTogglePause,
}: Props) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])

  let message: string
  let tone: 'neutral' | 'progress' | 'success' | 'warn' | 'error'

  if (status === 'writing') {
    message = 'Writing...'
    tone = 'progress'
  } else if (status === 'saving') {
    message = 'Saving...'
    tone = 'progress'
  } else if (status === 'failed-retry') {
    message = 'Last save failed - retrying'
    tone = 'warn'
  } else if (status === 'validation-error') {
    message = `${errorMessage ?? 'Validation error'} - fix to continue`
    tone = 'error'
  } else if (lastSavedAt) {
    message = `Saved ${formatAbsolute(lastSavedAt)} - ${formatRelative(lastSavedAt, now)}`
    tone = 'success'
  } else {
    message = 'Not saved yet'
    tone = 'neutral'
  }

  const toneClass =
    tone === 'success'
      ? 'text-status-success-700 dark:text-status-success-300'
      : tone === 'warn'
        ? 'text-status-warn-700 dark:text-status-warn-300'
        : tone === 'error'
          ? 'text-status-danger-700 dark:text-status-danger-300'
          : tone === 'progress'
            ? 'text-lsc-rose dark:text-lsc-rose-light'
            : 'text-lsc-dark/70 dark:text-lsc-cream/70'

  return (
    <div
      className="
        flex flex-wrap items-center gap-3 px-3 py-2 mb-4
        bg-lsc-white dark:bg-earth-800
        border border-lsc-border dark:border-earth-700
        rounded-lg text-sm
      "
    >
      <span
        data-testid="course-save-status"
        role="status"
        aria-live="polite"
        className={`inline-flex items-center gap-2 ${toneClass}`}
      >
        {status === 'saving' || status === 'writing' ? (
          <Loader2 className="w-4 h-4 motion-safe:animate-spin" aria-hidden="true" />
        ) : status === 'failed-retry' ? (
          <AlertCircle className="w-4 h-4" aria-hidden="true" />
        ) : status === 'validation-error' ? (
          <AlertCircle className="w-4 h-4" aria-hidden="true" />
        ) : status === 'saved' || lastSavedAt ? (
          <Check className="w-4 h-4" aria-hidden="true" />
        ) : null}
        <span>{message}</span>
      </span>

      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          onClick={onManualSave}
          aria-label="Save now (Cmd+S)"
          className="
            inline-flex items-center gap-1.5
            px-3 py-1.5 rounded-md
            bg-lsc-rose text-white text-sm font-medium
            hover:bg-lsc-rose/90 motion-safe:transition-colors
            focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2
            dark:focus:ring-offset-earth-800
          "
        >
          <Save className="w-3.5 h-3.5" aria-hidden="true" />
          Save
        </button>
        <button
          type="button"
          onClick={onTogglePause}
          aria-pressed={paused}
          className="
            inline-flex items-center gap-1.5
            px-3 py-1.5 rounded-md
            border border-lsc-border dark:border-earth-600
            text-lsc-dark dark:text-lsc-cream text-sm
            hover:bg-lsc-cream dark:hover:bg-earth-700
            motion-safe:transition-colors
            focus:outline-none focus:ring-2 focus:ring-lsc-rose
          "
        >
          {paused ? (
            <>
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              Resume autosave
            </>
          ) : (
            <>
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              Pause autosave
            </>
          )}
        </button>
      </div>
    </div>
  )
}
