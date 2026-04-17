import { useMemo } from 'react'
import { useOrganizationFeatures, type OrganizationFeatures } from '@/contexts/OrganizationFeaturesContext'
import { faqCategories } from '@/data/faq'
import type { FAQCategory } from '@/data/faq'

/**
 * Returns FAQ categories filtered by organization feature flags.
 * Categories without a featureFlag are always included.
 */
export function useFilteredFAQCategories(): FAQCategory[] {
  const { isFeatureEnabled } = useOrganizationFeatures()

  return useMemo(
    () => faqCategories.filter(cat =>
      !cat.featureFlag || isFeatureEnabled(cat.featureFlag as keyof OrganizationFeatures)
    ),
    [isFeatureEnabled]
  )
}
