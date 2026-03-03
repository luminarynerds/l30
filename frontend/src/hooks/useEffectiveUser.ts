import { useAuth } from '../contexts/AuthContext'
import type { User } from '../api/api'

/**
 * Returns the "effective" user — the proxy child if in proxy mode,
 * otherwise the authenticated parent/self.
 *
 * Use this in components that display or act on behalf of the
 * "currently viewed" user (e.g., dashboard, holds, checkouts).
 */
export function useEffectiveUser(): User | null {
  const { user, proxyUser } = useAuth()
  return proxyUser ?? user
}
