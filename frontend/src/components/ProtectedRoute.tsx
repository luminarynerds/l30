/**
 * Protected route component for role-based access control.
 *
 * Prevents unauthorized users from accessing routes based on their role.
 * Integrates with the navigation system for access checking.
 */

import { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useRouteProtection } from '../hooks/useNavigation'

interface ProtectedRouteProps {
  children: ReactNode
  requiredPath?: string  // Route path to check against navigation
  fallback?: ReactNode   // Component to show while loading
}

export function ProtectedRoute({
  children,
  requiredPath,
  fallback = <div>Loading...</div>,
}: ProtectedRouteProps) {
  const { isAuthenticated } = useAuth()
  const { canAccess, loading } = useRouteProtection()

  // Not authenticated - redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/" replace />
  }

  // Still loading navigation data
  if (loading) {
    return <>{fallback}</>
  }

  // Check access if path provided
  if (requiredPath && !canAccess(requiredPath)) {
    return <Navigate to="/access-denied" replace />
  }

  // Access granted
  return <>{children}</>
}

/**
 * Component to show when user doesn't have access to a page.
 */
export function AccessDenied() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-brand-cream dark:bg-brand-dark">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-brand-dark dark:text-white mb-4">
          Staff-Only Area
        </h1>
        <p className="text-lg text-brand-dark/70 dark:text-brand-cream/70 mb-8">
          This page is available to authorized staff. If you need access, please contact your administrator.
        </p>
        <a
          href="/"
          className="inline-block px-6 py-3 bg-brand-accent hover:bg-brand-accent/90 text-white rounded-xl font-medium transition-colors"
        >
          Go to Home
        </a>
      </div>
    </div>
  )
}
