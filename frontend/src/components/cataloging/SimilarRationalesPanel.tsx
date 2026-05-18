/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useEffect, useState } from 'react'
import { useTranslation } from '@/i18n'
import { useDebounce } from '@/hooks/useDebounce'
import {
  findSimilarRationales,
  type SimilarRationaleHit,
} from '@/api/acquisitionRationale'

const MIN_QUERY_CHARS = 8

export interface SimilarRationalesPanelProps {
  query: string
}

/**
 * Extract the primary use case slug from a tag list. Tags follow the shape
 * `[ 'rationale', '<use-case-slug>' ]` as emitted by LibrarianAgentClient.
 */
function pickPrimaryUseCase(tags: string[] | undefined): string | null {
  if (!tags) return null
  for (const tag of tags) {
    if (tag !== 'rationale' && tag.trim() !== '') return tag
  }
  return null
}

export function SimilarRationalesPanel({
  query,
}: SimilarRationalesPanelProps): React.ReactElement | null {
  const { t } = useTranslation()
  const debouncedQuery = useDebounce(query, 300)
  const [hits, setHits] = useState<SimilarRationaleHit[]>([])
  const [loading, setLoading] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)

  useEffect(() => {
    const trimmed = (debouncedQuery ?? '').trim()
    if (trimmed.length < MIN_QUERY_CHARS) {
      setHits([])
      setHasSearched(false)
      return
    }

    let cancelled = false
    setLoading(true)
    findSimilarRationales(trimmed, 5)
      .then((resp) => {
        if (cancelled) return
        setHits(Array.isArray(resp?.hits) ? resp.hits : [])
        setHasSearched(true)
      })
      .catch((err: unknown) => {
        // Backend is best-effort; a real 500 here is rare. Log + render empty.
        if (cancelled) return
        // eslint-disable-next-line no-console
        console.warn('findSimilarRationales failed:', err)
        setHits([])
        setHasSearched(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [debouncedQuery])

  // Hide the panel entirely until staff has typed enough to query.
  const trimmedDebounced = (debouncedQuery ?? '').trim()
  if (trimmedDebounced.length < MIN_QUERY_CHARS) return null

  return (
    <section aria-label={t('acquisitionRationale.similar.title')}>
      <h3>{t('acquisitionRationale.similar.title')}</h3>

      {loading && <p>{t('acquisitionRationale.similar.searching')}</p>}

      {!loading && hasSearched && hits.length === 0 && (
        <p>{t('acquisitionRationale.similar.empty')}</p>
      )}

      {!loading && hits.length > 0 && (
        <ul>
          {hits.map((hit, idx) => {
            const useCase = pickPrimaryUseCase(hit.tags)
            const key = hit.aku_id ?? `hit-${idx}`
            return (
              <li key={key}>
                {hit.title && <strong>{hit.title}</strong>}
                {hit.body && <p>{hit.body}</p>}
                {useCase && (
                  <small>
                    {t('acquisitionRationale.similar.primaryUseCase', {
                      slug: useCase,
                    })}
                  </small>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
