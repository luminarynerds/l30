/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { Link } from 'react-router-dom'
import { useBranding } from '@/contexts/BrandingContext'
import { useTranslation } from '../../i18n/I18nContext'
import { useOrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'

export function FooterDemoNotice() {
  const branding = useBranding()
  const { t } = useTranslation()
  const { isFeatureEnabled } = useOrganizationFeatures()

  if (!branding.is_demo) return null

  const showPatronLink = isFeatureEnabled('collection_management_enabled')

  return (
    <div className="border-t border-[#2A2A28] pt-4 pb-4">
      <p className="text-xs text-[#908F89]">
        {t('footer.demoNotice')}{' '}
        {showPatronLink && (
          <Link to="/catalog" className="text-[#A8A8A2] hover:text-white transition-colors underline">
            {t('footer.exploreAsPatron')}
          </Link>
        )}
        {showPatronLink && ' · '}
        <Link to="/demo/dashboard" className="text-[#A8A8A2] hover:text-white transition-colors underline">
          {t('footer.imADirector')}
        </Link>
      </p>
    </div>
  )
}
