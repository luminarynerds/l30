/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import React from 'react'
import { Clock, MapPin } from 'lucide-react'
import { useUnifiedAccessibility } from '../features/accessibility/hooks/useUnifiedAccessibility'
import { useTranslation } from '@/i18n/I18nContext'
import { useBranding } from '@/contexts/BrandingContext'

interface InfoCardProps {
  type: 'hours' | 'location'
  isOpen?: boolean
  opensAt?: string | null | undefined
  closesAt?: string | null | undefined
}

const InfoCard: React.FC<InfoCardProps> = ({ type, isOpen = true, opensAt, closesAt }) => {
  const branding = useBranding()
  const { t } = useTranslation()

  // Access accessibility settings for reduce motion
  const { settings } = useUnifiedAccessibility()
  const reduceMotion = settings.sensory?.reduceMotion || false

  if (type === 'hours') {
    return (
      <div className="bg-lsc-white dark:bg-earth-800 p-8 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-4 text-lsc-dark/70 dark:text-lsc-cream/70">
            <Clock aria-hidden="true" className="w-5 h-5" />
            <h2 className="text-sm font-bold uppercase tracking-wider font-serif text-lsc-dark dark:text-lsc-cream">
              {t('home.hours.title')}
            </h2>
          </div>
          <div className="space-y-2 text-sm text-lsc-dark dark:text-lsc-cream">
            <div className="flex justify-between border-b border-lsc-border dark:border-earth-700 pb-2">
              <span>{t('home.hours.monThur')}</span>
              <span className="font-bold">{t('home.hours.timeMonThur')}</span>
            </div>
            <div className="flex justify-between border-b border-lsc-border dark:border-earth-700 pb-2">
              <span>{t('home.hours.friSat')}</span>
              <span className="font-bold">{t('home.hours.timeFriSat')}</span>
            </div>
            <div className="flex justify-between">
              <span>{t('home.hours.sunday')}</span>
              <span className="font-bold">{t('home.hours.timeSunday')}</span>
            </div>
          </div>
        </div>
        <div className="mt-6 pt-4 border-t border-lsc-border dark:border-earth-700">
          {isOpen ? (
            <span className="inline-flex items-center gap-2 text-xs font-bold text-status-success-700 dark:text-status-success-400 bg-status-success-50 dark:bg-status-success-900/30 px-3 py-1 rounded-full">
              <span className={`w-2 h-2 rounded-full bg-status-success-600 dark:bg-status-success-400 ${reduceMotion ? '' : 'motion-safe:animate-pulse'}`} aria-hidden="true" />
              {closesAt ? t('home.hours.openUntil', { time: closesAt }) : t('home.hours.openNow')}
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 text-xs font-bold text-status-warning-700 dark:text-status-warning-400 bg-status-warning-50 dark:bg-status-warning-900/30 px-3 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-status-warning-600 dark:bg-status-warning-400" aria-hidden="true" />
              {opensAt ? t('home.hours.opensAt', { time: opensAt }) : t('home.hours.closed')}
            </span>
          )}
        </div>
      </div>
    )
  }

  if (type === 'location') {
    return (
      <div className="bg-lsc-white dark:bg-earth-800 p-8 rounded-xl shadow-sm border border-lsc-border dark:border-earth-700">
        <div className="flex items-center gap-2 mb-4 text-lsc-dark/70 dark:text-lsc-cream/70">
          <MapPin aria-hidden="true" className="w-5 h-5" />
          <h2 className="text-sm font-bold uppercase tracking-wider font-serif text-lsc-dark dark:text-lsc-cream">
            {t('home.location.title')}
          </h2>
        </div>
        <address className="not-italic text-sm space-y-3">
          <p className="font-medium text-lsc-dark dark:text-lsc-cream">
            {t('home.location.address')}
            <br />
            {t('home.location.cityState')}
          </p>
          <p>
            {branding.phone && <a
              href={`tel:${branding.phone.replace(/\D/g, '')}`}
              className="text-lsc-rose dark:text-lsc-rose-light font-bold hover:underline decoration-2"
            >
              {t('home.location.phone')}
            </a>}
          </p>
          <p>
            <a
              href={`mailto:${branding.contact_email}`}
              className="text-lsc-rose dark:text-lsc-rose-light font-bold hover:underline decoration-2"
            >
              {t('home.location.email')}
            </a>
          </p>
        </address>
        <p className="mt-4 text-xs text-lsc-dark/70 dark:text-lsc-cream/70">
          {t('home.location.parkingNote')}
        </p>
      </div>
    )
  }

  return null
}

export default InfoCard
