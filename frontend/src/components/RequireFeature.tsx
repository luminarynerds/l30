/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'

interface RequireFeatureProps {
  children: ReactNode
  feature: string
  redirectTo?: string
}

/**
 * Component that conditionally renders children based on organization feature flags.
 * Redirects to 404 if the feature is disabled.
 */
export default function RequireFeature({
  children,
  feature,
  redirectTo = '/404',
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
    return <Navigate to={redirectTo} replace />
  }

  return <>{children}</>
}
