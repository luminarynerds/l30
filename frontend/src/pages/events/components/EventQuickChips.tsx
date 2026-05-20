/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from '@/i18n/I18nContext'
import type { EventFilters as Filters } from '@/api/api'

type WhenValue = 'today' | 'weekend' | 'next7'

interface EventQuickChipsProps {
  filters: Filters
  setFilters: (next: Filters | ((prev: Filters) => Filters)) => void
}

const VALID_WHEN: WhenValue[] = ['today', 'weekend', 'next7']
const AUDIENCE_CHIPS: { value: string; key: string; fallback: string }[] = [
  { value: 'kids', key: 'events.quickChips.kids', fallback: 'Kids' },
  { value: 'teens', key: 'events.quickChips.teens', fallback: 'Teens' },
  { value: 'adults', key: 'events.quickChips.adults', fallback: 'Adults' },
  { value: 'seniors', key: 'events.quickChips.seniors', fallback: 'Seniors' },
]

export default function EventQuickChips({ filters, setFilters }: EventQuickChipsProps): React.ReactElement {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const hydratedRef = useRef(false)

  const whenParam = searchParams.get('when')
  const currentWhen: WhenValue | null = useMemo(
    () => (whenParam && (VALID_WHEN as string[]).includes(whenParam) ? (whenParam as WhenValue) : null),
    [whenParam]
  )
  const audiencesFromUrl = useMemo(() => searchParams.getAll('audiences'), [searchParams])
  const dropInOnly = searchParams.get('drop_in') === '1'

  // One-time hydration: URL -> filters state on first mount.
  useEffect(() => {
    if (hydratedRef.current) return
    hydratedRef.current = true
    const next: Filters = { ...filters }
    let changed = false
    if (audiencesFromUrl.length > 0 && !filters.audiences?.length) {
      next.audiences = audiencesFromUrl
      changed = true
    }
    if (changed) setFilters(next)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const setWhen = useCallback(
    (value: WhenValue | null) => {
      const next = new URLSearchParams(searchParams)
      if (value === null) {
        next.delete('when')
      } else {
        next.set('when', value)
      }
      setSearchParams(next, { replace: true })
    },
    [searchParams, setSearchParams]
  )

  const toggleWhen = useCallback(
    (value: WhenValue) => {
      setWhen(currentWhen === value ? null : value)
    },
    [currentWhen, setWhen]
  )

  const toggleAudience = useCallback(
    (value: string) => {
      const current = filters.audiences ?? []
      const isOn = current.includes(value)
      // This PR is single-select per the brief; multi-select is a separate ask.
      const nextAudiences = isOn ? [] : [value]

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

  const toggleDropIn = useCallback(() => {
    const nextParams = new URLSearchParams(searchParams)
    if (dropInOnly) nextParams.delete('drop_in')
    else nextParams.set('drop_in', '1')
    setSearchParams(nextParams, { replace: true })
  }, [dropInOnly, searchParams, setSearchParams])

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
      <button
        type="button"
        aria-pressed={currentWhen === 'today'}
        onClick={() => toggleWhen('today')}
        className={`${chipBase} ${currentWhen === 'today' ? chipOn : chipOff}`}
      >
        {t('events.quickChips.today', 'Today')}
      </button>
      <button
        type="button"
        aria-pressed={currentWhen === 'weekend'}
        onClick={() => toggleWhen('weekend')}
        className={`${chipBase} ${currentWhen === 'weekend' ? chipOn : chipOff}`}
      >
        {t('events.quickChips.thisWeekend', 'This weekend')}
      </button>
      <button
        type="button"
        aria-pressed={currentWhen === 'next7'}
        onClick={() => toggleWhen('next7')}
        className={`${chipBase} ${currentWhen === 'next7' ? chipOn : chipOff}`}
      >
        {t('events.quickChips.next7', 'Next 7 days')}
      </button>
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
      <button
        type="button"
        aria-pressed={dropInOnly}
        onClick={toggleDropIn}
        className={`${chipBase} ${dropInOnly ? chipOn : chipOff}`}
      >
        {t('events.quickChips.dropInOnly', 'Drop-in only')}
      </button>
    </nav>
  )
}
