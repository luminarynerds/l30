/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from 'react'
import {
  getSurvey,
  submitSurveyResponse,
  type Survey,
} from '@/api/domains/engagement'
import { SurveyRenderer } from '@/components/engagement/SurveyRenderer'

interface Props {
  content: { survey_id?: number } | null
  onComplete: () => void
}

/**
 * Lesson-embedded survey. The lesson's content JSON carries a `survey_id`
 * pointing to a published Survey row; we load it and render the standard
 * SurveyRenderer. After submission, the lesson is marked complete.
 */
export function LessonSurvey({ content, onComplete }: Props) {
  const surveyId = content?.survey_id
  const [survey, setSurvey] = useState<Survey | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (typeof surveyId !== 'number') {
      setError('This lesson is not configured (missing survey_id).')
      return
    }
    getSurvey(surveyId)
      .then(setSurvey)
      .catch((e: Error) => setError(e.message || 'Failed to load survey'))
  }, [surveyId])

  if (error) {
    return (
      <div className="p-6 md:p-8">
        <p className="text-lsc-dark/70 dark:text-lsc-cream/70">{error}</p>
      </div>
    )
  }
  if (!survey || typeof surveyId !== 'number') {
    return (
      <div className="p-12 flex items-center justify-center">
        <span className="motion-safe:animate-spin h-6 w-6 border-2 border-lsc-orange/40 border-t-lsc-orange rounded-full" />
      </div>
    )
  }
  return (
    <div className="p-6 md:p-8">
      <SurveyRenderer
        survey={survey}
        onSubmit={(answers) => submitSurveyResponse(surveyId, answers)}
        onComplete={(result) => {
          if (!result.blocked) onComplete()
        }}
      />
    </div>
  )
}
