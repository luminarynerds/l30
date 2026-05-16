/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useMemo } from 'react'
import { useDebounce } from '@/hooks/useDebounce'
import { FILTER_DEBOUNCE_DELAY } from '@/pages/catalog/utils/catalogPageConstants'

interface CatalogFilters {
  item_type: string
  status: string
  year_min: string
  year_max: string
  location: string
  character: string
  publisher: string
  reading_time: string
  access: string
  topic: string
  language: string
  min_lexile: number | null
  max_lexile: number | null
  subject_facets: string[]
  author_facets: string[]
  series_facets: string[]
}

export function useCatalogDebouncedFilters(searchQuery: string, submittedQuery: string, filters: CatalogFilters) {
  const debouncedSearchQuery = useDebounce(searchQuery, FILTER_DEBOUNCE_DELAY)
  const activeQuery = submittedQuery !== debouncedSearchQuery ? debouncedSearchQuery : submittedQuery

  const debouncedYearMin = useDebounce(filters.year_min, FILTER_DEBOUNCE_DELAY)
  const debouncedYearMax = useDebounce(filters.year_max, FILTER_DEBOUNCE_DELAY)
  const debouncedLocation = useDebounce(filters.location, FILTER_DEBOUNCE_DELAY)
  const debouncedCharacter = useDebounce(filters.character, FILTER_DEBOUNCE_DELAY)
  const debouncedPublisher = useDebounce(filters.publisher, FILTER_DEBOUNCE_DELAY)

  const debouncedFilters = useMemo(() => ({
    item_type: filters.item_type,
    status: filters.status,
    year_min: debouncedYearMin,
    year_max: debouncedYearMax,
    location: debouncedLocation,
    character: debouncedCharacter,
    publisher: debouncedPublisher,
    reading_time: filters.reading_time,
    access: filters.access,
    topic: filters.topic,
    language: filters.language,
    min_lexile: filters.min_lexile,
    max_lexile: filters.max_lexile,
    subject_facets: filters.subject_facets ?? [],
    author_facets: filters.author_facets ?? [],
    series_facets: filters.series_facets ?? [],
  }), [filters.item_type, filters.status, debouncedYearMin, debouncedYearMax, debouncedLocation, debouncedCharacter, debouncedPublisher, filters.reading_time, filters.access, filters.topic, filters.language, filters.min_lexile, filters.max_lexile, filters.subject_facets, filters.author_facets, filters.series_facets])

  return { activeQuery, debouncedFilters, debouncedSearchQuery }
}
