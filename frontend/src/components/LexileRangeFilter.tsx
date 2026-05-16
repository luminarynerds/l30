/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useTranslation } from '@/i18n/I18nContext'

interface Props {
  min: number | null
  max: number | null
  onChange: (next: { min: number | null; max: number | null }) => void
}

export function LexileRangeFilter({ min, max, onChange }: Props): JSX.Element {
  const { t } = useTranslation()
  const handle = (key: 'min' | 'max') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value === '' ? null : Math.max(-400, Math.min(2000, parseInt(e.target.value, 10)))
    onChange({ min: key === 'min' ? v : min, max: key === 'max' ? v : max })
  }
  return (
    <details className="group">
      <summary
        className="flex items-center justify-between cursor-pointer list-none font-serif text-[12px] font-bold uppercase tracking-[0.06em] pb-2 mb-[6px] border-b border-lsc-border dark:border-earth-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-lsc-rose rounded-sm text-lsc-dark/70 dark:text-lsc-cream/60"
      >
        <span>{t('lexile_filter_title')}</span>
      </summary>
      <div className="flex gap-2 mt-2">
        <label className="flex-1 text-sm text-lsc-dark dark:text-lsc-cream">
          <span>{t('lexile_filter_min')}</span>
          <input
            type="number"
            inputMode="numeric"
            min={-400}
            max={2000}
            step={50}
            value={min ?? ''}
            onChange={handle('min')}
            aria-label={t('lexile_filter_aria_min')}
            className="w-full mt-1 px-3 py-2 text-sm border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose/40"
          />
        </label>
        <label className="flex-1 text-sm text-lsc-dark dark:text-lsc-cream">
          <span>{t('lexile_filter_max')}</span>
          <input
            type="number"
            inputMode="numeric"
            min={-400}
            max={2000}
            step={50}
            value={max ?? ''}
            onChange={handle('max')}
            aria-label={t('lexile_filter_aria_max')}
            className="w-full mt-1 px-3 py-2 text-sm border border-lsc-border dark:border-earth-700 rounded-lg bg-lsc-white dark:bg-earth-800 text-lsc-dark dark:text-lsc-cream focus:outline-none focus:ring-2 focus:ring-lsc-rose/40"
          />
        </label>
        <button
          type="button"
          onClick={() => onChange({ min: null, max: null })}
          className="self-end text-sm text-lsc-rose underline pb-2"
        >
          {t('lexile_filter_clear')}
        </button>
      </div>
    </details>
  )
}
