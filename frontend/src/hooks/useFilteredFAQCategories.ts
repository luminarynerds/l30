/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useMemo } from 'react'
import { useOrganizationFeatures, type OrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import { getFAQCategories } from '@/data/faq'
import type { FAQCategory } from '@/data/faq'
import { useBranding } from '@/contexts/BrandingContext'

/**
 * Returns FAQ categories filtered by organization feature flags.
 * Categories without a featureFlag are always included.
 */
export function useFilteredFAQCategories(): FAQCategory[] {
  const branding = useBranding()
  const { isFeatureEnabled } = useOrganizationFeatures()

  return useMemo(
    () => getFAQCategories(branding).filter(cat =>
      !cat.featureFlag || isFeatureEnabled(cat.featureFlag as keyof OrganizationFeatures)
    ),
    [branding, isFeatureEnabled]
  )
}
