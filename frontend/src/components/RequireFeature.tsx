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

  // Show loading state while features are being fetched
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-lsc-cream dark:bg-earth-950">
        <div className="text-center">
          <div className="motion-safe:animate-spin rounded-full h-12 w-12 border-b-2 border-lsc-orange mx-auto mb-4" />
          <p className="text-lsc-dark dark:text-lsc-cream">Loading...</p>
        </div>
      </div>
    )
  }

  // Check if the feature is enabled
  const featureValue = features?.[feature as keyof typeof features]
  const isEnabled = typeof featureValue === 'boolean' ? featureValue : false

  if (!isEnabled) {
    return <Navigate to={redirectTo} replace />
  }

  return <>{children}</>
}
