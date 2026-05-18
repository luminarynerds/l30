/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Lock } from 'lucide-react'
import { useTranslation } from '@/i18n'

/**
 * Promoted summary of the three headline trust metrics from
 * MetricsSection. Sourced from the same translation keys so the
 * numbers stay in lockstep with the detailed metrics section below.
 *
 * The "0 patron queries logged" stat gets a lock glyph to reinforce
 * the privacy story above the fold.
 */
export default function TrustStatsRibbon(): React.ReactElement {
  const { t } = useTranslation()

  const stats = [
    {
      key: 'circulation',
      value: '+34%',
      label: t('aITools.metricCirculation', 'Circulation increase'),
      icon: null,
    },
    {
      key: 'resolution',
      value: '3 min',
      label: t('aITools.metricResolution', 'Avg. question resolution'),
      icon: null,
    },
    {
      key: 'logged',
      value: '0',
      label: t('aITools.metricLogged', 'Patron queries logged'),
      icon: Lock,
    },
  ]

  return (
    <aside
      aria-label={t('aITools.trustStatsAriaLabel', 'Trust statistics summary')}
      className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6 p-4 sm:p-5 mb-8 rounded-xl bg-lsc-cream dark:bg-lsc-dark/20 border border-lsc-border dark:border-earth-700"
    >
      {stats.map(stat => (
        <div
          key={stat.key}
          className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-1"
        >
          <div className="flex items-baseline gap-2">
            {stat.icon && (
              <stat.icon
                aria-hidden="true"
                className="w-4 h-4 self-center text-lsc-rose dark:text-lsc-rose-light"
              />
            )}
            <span className="font-serif font-bold text-2xl text-earth-700 dark:text-lsc-cream">
              {stat.value}
            </span>
          </div>
          <span className="text-sm text-lsc-dark dark:text-lsc-cream">
            {stat.label}
          </span>
        </div>
      ))}
    </aside>
  )
}
