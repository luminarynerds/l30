/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from 'react'
import { useTranslation } from '@/i18n'
import { listSignalCandidates } from '@/api/acquisitionRationale'
import type { SignalCandidate } from '@/types/acquisitionRationale'

export interface SignalLinkSelectorProps {
  catalogItemId: number
  allowedTable: string
  selectedTable: string | null
  selectedId: number | null
  onSelect: (table: string | null, id: number | null) => void
}

export function SignalLinkSelector({
  catalogItemId,
  allowedTable,
  selectedTable,
  selectedId,
  onSelect,
}: SignalLinkSelectorProps): React.ReactElement {
  const { t } = useTranslation()
  const [candidates, setCandidates] = useState<SignalCandidate[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    listSignalCandidates(catalogItemId)
      .then((c) => {
        if (cancelled) return
        setCandidates(c.filter((x) => x.table_name === allowedTable))
      })
      .catch(() => {
        /* swallow; render no-candidates state */
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [catalogItemId, allowedTable])

  return (
    <fieldset>
      <legend>{t('acquisitionRationale.signalCandidatesHeader')}</legend>
      {loading && <p>{t('acquisitionRationale.saving')}</p>}
      {!loading && candidates.length === 0 && (
        <p>{t('acquisitionRationale.noCandidates')}</p>
      )}
      {candidates.map((c) => (
        <label key={`${c.table_name}-${c.record_id}`}>
          <input
            type="radio"
            name="signal-ref"
            checked={selectedTable === c.table_name && selectedId === c.record_id}
            onChange={() => onSelect(c.table_name, c.record_id)}
          />
          {c.summary} ({c.matched_on})
        </label>
      ))}
      {selectedId !== null && (
        <button type="button" onClick={() => onSelect(null, null)}>
          {t('acquisitionRationale.clearSignal')}
        </button>
      )}
    </fieldset>
  )
}
