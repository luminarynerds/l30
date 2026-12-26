/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback } from 'react'
import { formatNumber, getTranslation, useTranslation, type Language } from '@/i18n'

/**
 * The Spanish `whatGives` text in es.json is a draft that no person has reviewed.
 * Until someone does, Spanish readers see the English text and a short note.
 * Set this to true once it has been reviewed.
 */
const SPANISH_REVIEWED: boolean = false

export type WorksheetText = (key: string, params?: Record<string, unknown>) => string

/** An amount of hours to one decimal, with the count that picks "hour" or "hours". */
export function hoursParams(value: number, language: Language): { count: number; hours: string } {
  const count = Math.round(Math.abs(value) * 10) / 10
  return { count, hours: formatNumber(count, language) }
}

interface WorksheetTextState {
  text: WorksheetText
  contentLanguage: 'en' | 'es'
  isEnglishFallback: boolean
}

/** Text for the worksheet; keys are relative to `whatGives` in the translation files. */
export function useWorksheetText(): WorksheetTextState {
  const { language } = useTranslation()
  const contentLanguage = SPANISH_REVIEWED ? language : 'en'
  const text = useCallback<WorksheetText>(
    (key, params) => getTranslation(`whatGives.${key}`, contentLanguage, params),
    [contentLanguage],
  )
  return { text, contentLanguage, isEnglishFallback: contentLanguage !== language }
}
