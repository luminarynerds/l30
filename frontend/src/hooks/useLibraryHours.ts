/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useQuery } from '@tanstack/react-query'
import { getIsOpen, type DayHours, type IsOpenResponse } from '@/api/domains/content/homepage-content-api'

export function useMainLibraryStatus(enabled = true) {
  return useQuery({
    queryKey: ['library-is-open'],
    queryFn: getIsOpen,
    enabled,
    staleTime: 60_000,
    refetchInterval: 60_000,
  })
}

/** The server resolves exceptions on the library's clock, including near midnight. */
export function todaysLibraryHours(weekly: DayHours[] | undefined, status: IsOpenResponse | undefined) {
  if (status?.today_override) return status.today_override
  const day = status?.day_of_week ?? new Date().getDay()
  return weekly?.find(row => row.day_of_week === day)
}
