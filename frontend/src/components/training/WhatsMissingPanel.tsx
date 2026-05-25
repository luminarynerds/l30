/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * "What's missing" side panel (Wave 3). Sticky right-rail region surfacing
 * course + lesson completeness issues; per-item Skip-for-now persists in
 * localStorage keyed by courseId; scoped aria-live announces count delta only;
 * amber tone, no celebration animation at count=0.
 */
import { useEffect, useMemo, useState } from 'react'
import {
  collectAllIssues,
  type AuthoringCourse,
  type AuthoringModule,
} from '@/lib/authoring-checks'

interface Props {
  courseId: number | string
  course: AuthoringCourse
  modules: AuthoringModule[]
}

type DismissedMap = Record<string, true>

function storageKey(courseId: Props['courseId']) {
  return `lsc_authoring_dismissed_${courseId}`
}

function loadDismissed(courseId: Props['courseId']): DismissedMap {
  try {
    const raw = localStorage.getItem(storageKey(courseId))
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveDismissed(courseId: Props['courseId'], map: DismissedMap) {
  try {
    localStorage.setItem(storageKey(courseId), JSON.stringify(map))
  } catch {
    /* localStorage full / unavailable - skip persistence */
  }
}

export default function WhatsMissingPanel({ courseId, course, modules }: Props) {
  const [dismissed, setDismissed] = useState<DismissedMap>(() => loadDismissed(courseId))
  const [showHidden, setShowHidden] = useState(false)
  const [announce, setAnnounce] = useState('')
  const [prevCount, setPrevCount] = useState(0)

  const allIssues = useMemo(() => collectAllIssues(course, modules), [course, modules])

  const visibleIssues = useMemo(
    () => allIssues.filter(i => !dismissed[i.code]),
    [allIssues, dismissed],
  )
  const hiddenCount = allIssues.length - visibleIssues.length
  const count = visibleIssues.length

  // Announce count delta only (not full list) for screen readers.
  useEffect(() => {
    if (count !== prevCount) {
      if (count === 0) setAnnounce('Ready to publish.')
      else if (count > prevCount) setAnnounce(`${count - prevCount} new item${count - prevCount === 1 ? '' : 's'} to finish.`)
      else setAnnounce(`${count} item${count === 1 ? '' : 's'} to finish.`)
      setPrevCount(count)
    }
  }, [count, prevCount])

  const handleSkip = (code: string) => {
    const next = { ...dismissed, [code]: true as const }
    setDismissed(next)
    saveDismissed(courseId, next)
  }

  return (
    <aside
      id="whats-missing-panel"
      className="sticky top-4 w-full max-w-xs rounded border border-status-warning-300 bg-status-warning-50 dark:bg-status-warning-900/20 p-3"
    >
      <section role="region" aria-labelledby="whats-missing-heading">
        <h3
          id="whats-missing-heading"
          className="text-sm font-semibold text-status-warning-800 dark:text-status-warning-200"
        >
          {count === 0 ? 'Ready to publish' : `${count} thing${count === 1 ? '' : 's'} to finish`}
        </h3>

        <div aria-live="polite" aria-atomic="false" className="sr-only">{announce}</div>

        {count > 0 && (
          <ul className="mt-2 space-y-2">
            {visibleIssues.map((issue) => (
              <li key={issue.code} className="text-sm flex items-start gap-2">
                <span className="flex-1 text-status-warning-900 dark:text-status-warning-100">
                  {issue.message}
                </span>
                <button
                  type="button"
                  onClick={() => handleSkip(issue.code)}
                  className="text-xs underline text-status-warning-700 dark:text-status-warning-300 focus:outline-none focus:ring-2 focus:ring-lsc-rose rounded"
                >
                  Skip for now
                </button>
              </li>
            ))}
          </ul>
        )}

        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setShowHidden(s => !s)}
            className="mt-3 text-xs text-status-warning-700 dark:text-status-warning-300 underline focus:outline-none focus:ring-2 focus:ring-lsc-rose rounded"
          >
            {showHidden ? `${hiddenCount} hidden — hide` : `${hiddenCount} hidden — show`}
          </button>
        )}

        {showHidden && hiddenCount > 0 && (
          <ul className="mt-2 space-y-1">
            {allIssues.filter(i => dismissed[i.code]).map((issue) => (
              <li key={issue.code} className="text-xs text-status-warning-700 dark:text-status-warning-300">
                {issue.message}
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  )
}
