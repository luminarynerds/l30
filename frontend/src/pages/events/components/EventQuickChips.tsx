/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from '@/i18n/I18nContext'
import type { EventFilters as Filters } from '@/api/api'

interface EventQuickChipsProps {
  filters: Filters
  setFilters: (next: Filters | ((prev: Filters) => Filters)) => void
}

const AUDIENCE_CHIPS: { value: string; key: string; fallback: string }[] = [
  { value: 'kids', key: 'events.quickChips.kids', fallback: 'Kids' },
  { value: 'teens', key: 'events.quickChips.teens', fallback: 'Teens' },
  { value: 'adults', key: 'events.quickChips.adults', fallback: 'Adults' },
  { value: 'seniors', key: 'events.quickChips.seniors', fallback: 'Seniors' },
]

export default function EventQuickChips({ filters, setFilters }: EventQuickChipsProps): React.ReactElement {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()

  // URL -> filters hydration for `audiences` (and category/tag/search/past)
  // lives in `useEventsFilterUrlSync` in EventsPageContent; we own only the
  // write-side here so chip toggles keep the URL in sync.
  const toggleAudience = useCallback(
    (value: string) => {
      const current = filters.audiences ?? []
      const isOn = current.includes(value)
      // Multi-select, matching the EventFilters audience panel (OR semantics).
      // Both controls write `filters.audiences`; keeping them both multi-select
      // stops one from silently clobbering the other's selection.
      const nextAudiences = isOn
        ? current.filter((a) => a !== value)
        : [...current, value]

      // Sync URL.
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('audiences')
      for (const a of nextAudiences) nextParams.append('audiences', a)
      setSearchParams(nextParams, { replace: true })

      // Sync filter state (drives the events query).
      setFilters((prev: Filters) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { audiences: _drop, ...rest } = prev
        return nextAudiences.length > 0 ? { ...rest, audiences: nextAudiences } : rest
      })
    },
    [filters.audiences, searchParams, setSearchParams, setFilters]
  )

  const chipBase =
    'inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-full text-xs font-semibold border-2 transition-colors focus:outline-none focus:ring-2 focus:ring-lsc-rose focus:ring-offset-2 focus:ring-offset-lsc-cream dark:focus:ring-offset-earth-900 touch-manipulation snap-start whitespace-nowrap'
  const chipOff =
    'bg-lsc-cream dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream border-lsc-border dark:border-earth-700 hover:bg-lsc-border/40 dark:hover:bg-earth-700'
  const chipOn =
    'bg-lsc-rose text-white border-lsc-rose-dark hover:bg-lsc-rose-dark'

  return (
    <nav
      aria-label={t('events.quickChips.label', 'Event quick filters')}
      className="flex md:flex-wrap gap-2 overflow-x-auto snap-x pb-1"
    >
      {AUDIENCE_CHIPS.map((chip) => {
        const on = (filters.audiences ?? []).includes(chip.value)
        return (
          <button
            key={chip.value}
            type="button"
            aria-pressed={on}
            onClick={() => toggleAudience(chip.value)}
            className={`${chipBase} ${on ? chipOn : chipOff}`}
          >
            {t(chip.key, chip.fallback)}
          </button>
        )
      })}
    </nav>
  )
}
