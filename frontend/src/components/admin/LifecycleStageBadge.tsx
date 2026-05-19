/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import * as Sentry from '@/lib/sentry-lazy'
import { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { Circle, CheckCircle2, Clock, AlertTriangle, Archive } from 'lucide-react'
import {
  transitionCourseStage,
  CourseStageTransitionError,
  type CourseLifecycleStage,
  type CourseListItemAdmin,
} from '@/api/domains/learning/courses-api'

// Client-side mirror of backend ALLOWED_TRANSITIONS
// (services/course_lifecycle_service.py). Kept in sync by hand — the
// backend stays authoritative (it 400s with allowed_targets if this
// drifts), so a stale row here degrades to a rejected toast, never a
// silent wrong write.
const ALLOWED_TRANSITIONS: Record<CourseLifecycleStage, CourseLifecycleStage[]> = {
  draft: ['in_review', 'archived'],
  in_review: ['published', 'draft', 'archived'],
  published: ['needs_revision', 'archived'],
  needs_revision: ['in_review', 'draft', 'archived'],
  archived: ['draft'],
}

const STAGE_ORDER: CourseLifecycleStage[] = [
  'draft',
  'in_review',
  'published',
  'needs_revision',
  'archived',
]

type TFn = (key: string, paramsOrFallback?: Record<string, unknown> | string) => string

function stageLabel(stage: CourseLifecycleStage, t: TFn): string {
  return t(`admin.adminCourses.stage_${stage}`)
}

// Pill visuals. published is the ONLY solid variant — the actionable
// signal stays anchored. Everything else is an outline pill so the eye
// lands on "published" first.
const PILL_CLASSES: Record<CourseLifecycleStage, string> = {
  draft:
    'border border-earth-300 text-earth-700 dark:border-earth-600 dark:text-earth-200',
  in_review:
    'border border-status-warning-400 text-status-warning-800 dark:border-status-warning-500 dark:text-status-warning-300',
  published:
    'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-300',
  needs_revision:
    'border border-status-warning-400 text-status-warning-800 dark:border-status-warning-500 dark:text-status-warning-300',
  archived:
    'border border-earth-300 text-earth-500/80 dark:border-earth-700 dark:text-earth-400/80',
}

function StageGlyph({ stage }: { stage: CourseLifecycleStage }) {
  const cls = 'w-3 h-3'
  switch (stage) {
    case 'draft':
      return <Circle className={cls} aria-hidden="true" />
    case 'in_review':
      return <Clock className={cls} aria-hidden="true" />
    case 'published':
      return <CheckCircle2 className={cls} aria-hidden="true" />
    case 'needs_revision':
      return <AlertTriangle className={cls} aria-hidden="true" />
    case 'archived':
      return <Archive className={cls} aria-hidden="true" />
  }
}

export interface LifecycleStageBadgeProps {
  course: CourseListItemAdmin
  t: TFn
  // Called with the refreshed admin row on a successful transition so the
  // parent can splice it into its grid in place.
  onTransitioned: (updated: CourseListItemAdmin) => void
}

export function LifecycleStageBadge({
  course,
  t,
  onTransitioned,
}: LifecycleStageBadgeProps) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  // When the user picks "archived" on a course with enrollments, we hold
  // the pending target and render an inline two-step confirm instead of
  // an undo (the consequence is bigger — patrons lose access).
  const [confirmArchive, setConfirmArchive] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const stage = course.lifecycle_stage
  const targets = ALLOWED_TRANSITIONS[stage] ?? []

  const close = useCallback(() => {
    setOpen(false)
    setConfirmArchive(false)
  }, [])

  useEffect(() => {
    if (!open) return
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) close()
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open, close])

  const doTransition = useCallback(
    async (to: CourseLifecycleStage, confirm?: boolean) => {
      setBusy(true)
      try {
        const updated = await transitionCourseStage(course.id, {
          to_stage: to,
          ...(confirm ? { confirm: true } : {}),
        })
        onTransitioned(updated)
        toast.success(
          t('toast.adminCourses.stageChanged', {
            stage: stageLabel(to, t),
          }),
        )
        close()
      } catch (err: unknown) {
        if (err instanceof CourseStageTransitionError) {
          // Archive-with-enrollments: surface the inline confirm rather
          // than a toast, keep the menu open so the action stays in
          // context (no flashing, predictable — ND design value).
          if (
            to === 'archived' &&
            err.requiresConfirm &&
            !confirm
          ) {
            setConfirmArchive(true)
            setBusy(false)
            return
          }
          // Empty-course publish gate.
          if (to === 'published' && /no lessons|empty course/i.test(err.message)) {
            toast.error(t('toast.adminCourses.stageCannotPublishEmpty'))
            close()
            return
          }
          // Generic rejected transition — name the legal targets.
          if (err.allowedTargets && err.allowedTargets.length > 0) {
            const names = err.allowedTargets
              .map((s) => stageLabel(s, t))
              .join(', ')
            toast.error(
              t('toast.adminCourses.stageRejectedAllowed', { stages: names }),
            )
            close()
            return
          }
          toast.error(err.message || t('toast.adminCourses.stageChangeFailed'))
          close()
          return
        }
        Sentry.captureException(
          err instanceof Error ? err : new Error(String(err)),
        )
        toast.error(t('toast.adminCourses.stageChangeFailed'))
        close()
      } finally {
        setBusy(false)
      }
    },
    [course.id, onTransitioned, t, close],
  )

  const handleMenuKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return
    const items = menuRef.current?.querySelectorAll(
      '[role="menuitem"]:not([disabled])',
    ) as NodeListOf<HTMLElement> | undefined
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
      buttonRef.current?.focus()
      return
    }
    if (!items?.length) return
    const idx = Array.from(items).indexOf(document.activeElement as HTMLElement)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[(idx + 1) % items.length]!.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[(idx - 1 + items.length) % items.length]!.focus()
    } else if (e.key === 'Home') {
      e.preventDefault()
      items[0]!.focus()
    } else if (e.key === 'End') {
      e.preventDefault()
      items[items.length - 1]!.focus()
    }
  }

  const pill = (
    <span
      className={`
        inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium
        ${PILL_CLASSES[stage]}
      `}
    >
      <StageGlyph stage={stage} />
      {stageLabel(stage, t)}
    </span>
  )

  return (
    <div className="relative inline-block" ref={wrapRef} onKeyDown={handleMenuKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        disabled={busy || targets.length === 0}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('aria.adminCourses.changeStage', {
          title: course.title,
          stage: stageLabel(stage, t),
        })}
        className="
          inline-flex items-center justify-center min-h-[44px] rounded-lg
          focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2
          dark:focus:ring-offset-earth-800
          disabled:opacity-50 disabled:cursor-not-allowed
          motion-safe:transition-opacity
        "
      >
        {pill}
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={t('aria.adminCourses.stageMenu', {
            title: course.title,
          })}
          className="
            absolute left-0 top-full mt-1 w-60 z-50
            bg-lsc-white dark:bg-earth-800
            rounded-xl shadow-lg border border-lsc-border dark:border-earth-700
            py-1
            motion-safe:transition-opacity
          "
        >
          {confirmArchive ? (
            <div className="px-4 py-3 space-y-3">
              <p className="text-sm text-lsc-dark dark:text-lsc-cream">
                {t('admin.adminCourses.archiveConfirmBody', {
                  count: course.enrollment_count,
                })}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => doTransition('archived', true)}
                  disabled={busy}
                  className="
                    flex-1 px-3 py-2 rounded-lg text-sm font-medium
                    bg-status-danger-600 text-white hover:bg-status-danger-700
                    motion-safe:transition-colors
                    disabled:opacity-50 disabled:cursor-not-allowed
                    focus:outline-none focus:ring-2 focus:ring-status-danger-500
                  "
                >
                  {t('admin.adminCourses.archiveConfirmButton')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmArchive(false)}
                  disabled={busy}
                  className="
                    flex-1 px-3 py-2 rounded-lg text-sm font-medium
                    border border-lsc-border dark:border-earth-700
                    text-lsc-dark dark:text-lsc-cream
                    hover:bg-lsc-cream/50 dark:hover:bg-earth-700
                    motion-safe:transition-colors
                    disabled:opacity-50 disabled:cursor-not-allowed
                    focus:outline-none focus:ring-2 focus:ring-lsc-rose
                  "
                >
                  {t('admin.adminCourses.archiveConfirmCancel')}
                </button>
              </div>
            </div>
          ) : (
            <>
              <p
                className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-lsc-dark/60 dark:text-lsc-cream/60"
                aria-hidden="true"
              >
                {t('admin.adminCourses.stageMenuHeading')}
              </p>
              {STAGE_ORDER.filter((s) => targets.includes(s)).map((target) => (
                <button
                  key={target}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  disabled={busy}
                  onClick={() => doTransition(target)}
                  className="
                    w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm
                    text-lsc-dark dark:text-lsc-cream
                    hover:bg-lsc-cream dark:hover:bg-earth-700
                    motion-safe:transition-colors
                    disabled:opacity-50 disabled:cursor-not-allowed
                    focus-visible:outline-none focus-visible:bg-lsc-rose/10
                  "
                >
                  <StageGlyph stage={target} />
                  <span>{stageLabel(target, t)}</span>
                  {target === 'archived' && course.enrollment_count > 0 && (
                    <span className="ml-auto text-xs text-status-warning-600 dark:text-status-warning-400">
                      {t('admin.adminCourses.stageMenuEnrolledHint', {
                        count: course.enrollment_count,
                      })}
                    </span>
                  )}
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  )
}
