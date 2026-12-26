/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback, useRef, useState } from 'react'
import type { Worksheet } from '@/lib/whatGives/types'
import { parseSavedWorksheet, serializeWorksheet } from '@/lib/whatGives/worksheet'

export const WHAT_GIVES_STORAGE_KEY = 'l30-what-gives-worksheet'

type Update = (change: (current: Worksheet) => Worksheet) => void

interface SavedWorksheet {
  worksheet: Worksheet
  update: Update
  startOver: () => void
  /** False when this browser refused to save, so the page can say so. */
  isSaving: boolean
}

function readSaved(): Worksheet | null {
  try {
    return parseSavedWorksheet(localStorage.getItem(WHAT_GIVES_STORAGE_KEY))
  } catch {
    // Storage is blocked. The first edit reports it through isSaving.
    return null
  }
}

/** Keeps the worksheet in this browser only. Nothing is sent to a server. */
export function useWhatGivesWorksheet(makeBlank: () => Worksheet): SavedWorksheet {
  const [worksheet, setWorksheet] = useState<Worksheet>(() => readSaved() ?? makeBlank())
  const [isSaving, setIsSaving] = useState(true)
  const latest = useRef(worksheet)

  const update = useCallback<Update>((change) => {
    latest.current = change(latest.current)
    setWorksheet(latest.current)
    try {
      localStorage.setItem(WHAT_GIVES_STORAGE_KEY, serializeWorksheet(latest.current))
      setIsSaving(true)
    } catch {
      setIsSaving(false)
    }
  }, [])

  const startOver = useCallback(() => {
    latest.current = makeBlank()
    setWorksheet(latest.current)
    try {
      localStorage.removeItem(WHAT_GIVES_STORAGE_KEY)
    } catch {
      setIsSaving(false)
    }
  }, [makeBlank])

  return { worksheet, update, startOver, isSaving }
}
