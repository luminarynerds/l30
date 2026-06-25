/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'
import { isStreamingEnabled } from '@/utils/streamingFeature'
import FeatureDisabledNotice from './FeatureDisabledNotice'

interface RequireStreamingFeatureProps {
  children: ReactNode
  // When streaming is off we render an in-place "turned off" notice instead of
  // a bare 404. Pass an explicit `redirectTo` to keep the old redirect.
  redirectTo?: string
}

export default function RequireStreamingFeature({
  children,
  redirectTo,
}: RequireStreamingFeatureProps) {
  const { features, loading } = useOrganizationFeatures()

  if (loading) {
    return <>{children}</>
  }

  if (!isStreamingEnabled(features)) {
    return redirectTo ? (
      <Navigate to={redirectTo} replace />
    ) : (
      <FeatureDisabledNotice feature="streaming_enabled" />
    )
  }

  return <>{children}</>
}
