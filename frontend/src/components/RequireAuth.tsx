import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

interface RequireAuthProps {
  children: React.ReactNode
  /** Optional array of required roles. If not provided, only authentication is required. */
  requiredRoles?: string[]
}

/**
 * RequireAuth component wraps protected routes to ensure user authentication.
 *
 * Features:
 * - Redirects unauthenticated users to login page
 * - Preserves the original intended destination in location.state.from
 * - Supports role-based access control via requiredRoles prop
 * - Shows loading state while authentication status is being determined
 *
 * Usage:
 * ```tsx
 * <Route path="/account" element={
 *   <RequireAuth>
 *     <AccountPage />
 *   </RequireAuth>
 * } />
 *
 * // With role requirements
 * <Route path="/staff" element={
 *   <RequireAuth requiredRoles={['STAFF', 'ADMIN']}>
 *     <StaffDashboard />
 *   </RequireAuth>
 * } />
 * ```
 */
export default function RequireAuth({ children, requiredRoles }: RequireAuthProps): React.ReactElement | null {
  const { user, isLoading, isAuthenticated } = useAuth()
  const location = useLocation()

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-cream dark:bg-brand-dark">
        <div className="text-center">
          <div className="motion-safe:animate-spin rounded-full h-12 w-12 border-b-2 border-brand-accent mx-auto mb-4" />
          <p className="text-brand-dark/70 dark:text-brand-cream/70">Loading...</p>
        </div>
      </div>
    )
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    // Save the current location so we can redirect back after login
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  // Check role requirements if specified
  if (requiredRoles && requiredRoles.length > 0 && user) {
    const userRole = (user.role || 'PATRON').toUpperCase()

    // SUPER_ADMIN has access to everything
    if (userRole === 'SUPER_ADMIN') {
      return <>{children}</>
    }

    const hasRequiredRole = requiredRoles.some(role =>
      userRole === role.toUpperCase()
    )

    if (!hasRequiredRole) {
      // User doesn't have required role - redirect to account page with error
      return <Navigate to="/account" state={{ accessDenied: true }} replace />
    }
  }

  // User is authenticated (and has required role if specified)
  return <>{children}</>
}
