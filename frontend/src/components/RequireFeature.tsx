/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'
import FeatureDisabledNotice from './FeatureDisabledNotice'

interface RequireFeatureProps {
  children: ReactNode
  feature: string
  // When the feature is off we render an in-place "turned off" notice instead
  // of a bare 404. Pass an explicit `redirectTo` to keep the old redirect.
  redirectTo?: string
}

export default function RequireFeature({
  children,
  feature,
  redirectTo,
}: RequireFeatureProps) {
  const { features, loading } = useOrganizationFeatures()

  // Render children optimistically while features are loading.
  // This avoids a blocking spinner that creates a visible loading waterfall
  // (Suspense skeleton → spinner → page skeletons). Children handle their own
  // loading states, and if the feature turns out disabled we redirect then.
  if (loading) {
    return <>{children}</>
  }

  // Check if the feature is enabled
  const featureValue = features?.[feature as keyof typeof features]
  const isEnabled = typeof featureValue === 'boolean' ? featureValue : false

  if (!isEnabled) {
    return redirectTo ? (
      <Navigate to={redirectTo} replace />
    ) : (
      <FeatureDisabledNotice feature={feature} />
    )
  }

  return <>{children}</>
}
