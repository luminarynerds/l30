/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useOrganizationFeatures } from '../contexts/OrganizationFeaturesContext'
import { isStreamingEnabled } from '@/utils/streamingFeature'

interface RequireStreamingFeatureProps {
  children: ReactNode
  redirectTo?: string
}

export default function RequireStreamingFeature({
  children,
  redirectTo = '/404',
}: RequireStreamingFeatureProps) {
  const { features, loading } = useOrganizationFeatures()

  if (loading) {
    return <>{children}</>
  }

  if (!isStreamingEnabled(features)) {
    return <Navigate to={redirectTo} replace />
  }

  return <>{children}</>
}
