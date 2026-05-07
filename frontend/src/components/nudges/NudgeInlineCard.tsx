/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect } from 'react'
import { X, ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useNudges } from '@/contexts/NudgeContext'
import type { ActiveNudge } from '@/contexts/NudgeContext'

interface Props {
  nudge: ActiveNudge
}

export function NudgeInlineCard({ nudge }: Props) {
  const { dismissNudge, actOnNudge, markShown } = useNudges()
  const navigate = useNavigate()

  useEffect(() => { markShown(nudge.id) }, [nudge.id, markShown])

  return (
    <div className="bg-sage-50 dark:bg-sage-900/20 border border-sage-200 dark:border-sage-800 rounded-xl p-4 my-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-lsc-dark/80 dark:text-lsc-cream/90">{nudge.content.body}</p>
        <button
          onClick={() => dismissNudge(nudge.id)}
          className="flex-shrink-0 p-1 text-earth-400 hover:text-earth-600"
          aria-label="Dismiss tip"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {nudge.content.cta_label && (
        <button
          onClick={() => {
            actOnNudge(nudge.id)
            if (nudge.content.cta_route) navigate(nudge.content.cta_route)
          }}
          className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-lsc-orange hover:text-lsc-orange/80"
        >
          {nudge.content.cta_label}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  )
}
