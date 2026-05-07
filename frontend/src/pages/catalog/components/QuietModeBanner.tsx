/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { VolumeX, X } from 'lucide-react'
import { useTranslation } from '@/i18n/I18nContext'

interface QuietModeBannerProps {
  onEnable: () => void
  onDismiss: () => void
}

export default function QuietModeBanner({ onEnable, onDismiss }: QuietModeBannerProps) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-3 px-4 py-3 mb-4 rounded-xl bg-lsc-cream dark:bg-earth-800 border border-lsc-border dark:border-earth-700" role="status">
      <VolumeX className="w-5 h-5 text-earth-600 dark:text-earth-400 flex-shrink-0" aria-hidden="true" />
      <p className="text-sm text-lsc-dark dark:text-lsc-cream flex-1">
        Feeling overwhelmed? Try <strong className="font-semibold">Quiet Mode</strong> for a calmer experience.
      </p>
      <button
        onClick={onEnable}
        className="px-3 py-1.5 text-sm font-semibold bg-lsc-dark dark:bg-lsc-cream text-white dark:text-lsc-dark rounded-lg hover:bg-lsc-dark/80 dark:hover:bg-lsc-cream/80 flex-shrink-0"
      >
        {t('catalog.banner.enable')}
      </button>
      <button
        onClick={onDismiss}
        className="p-1.5 text-lsc-dark/70 dark:text-lsc-cream/50 hover:text-lsc-dark dark:hover:text-lsc-cream flex-shrink-0"
        aria-label={t('catalog.banner.dismiss')}
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  )
}
