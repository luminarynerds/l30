/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import type { ReactElement, ReactNode } from 'react'
import RequireAuth from '../components/RequireAuth'
import RequireFeature from '../components/RequireFeature'
import RequireStreamingFeature from '../components/RequireStreamingFeature'

export function withAuth(element: ReactElement, requiredRoles?: string[]): ReactElement {
  return <RequireAuth {...(requiredRoles !== undefined ? { requiredRoles } : {})}>{element}</RequireAuth>
}

export function withFeature(feature: string, element: ReactNode): ReactElement {
  return <RequireFeature feature={feature}>{element}</RequireFeature>
}

/**
 * Compose RequireAuth (outer) + RequireFeature (inner) so the auth check fires
 * before the feature check. Use this instead of `withFeature(.., withAuth(..))`
 * for any feature-gated *and* auth-gated page.
 *
 * Why auth outer: RequireFeature renders children optimistically while feature
 * flags are loading (perf optimization to avoid a loading waterfall). If
 * RequireFeature is outer and the page is also wrapped in RequireAuth,
 * anonymous users see the inner RequireAuth spinner ("Loading...") for the
 * duration of the features fetch before being redirected. Worse, an
 * authenticated-but-stale user can have the page mount briefly during the
 * loading window and fire 401-bound data fetches.
 *
 * With auth outer, anonymous users get an immediate <Navigate to="/login">
 * regardless of feature-flag load state, and the feature check only runs
 * once the user is authenticated.
 */
export function withAuthFeature(
  feature: string,
  element: ReactElement,
  requiredRoles?: string[],
): ReactElement {
  return (
    <RequireAuth {...(requiredRoles !== undefined ? { requiredRoles } : {})}>
      <RequireFeature feature={feature}>{element}</RequireFeature>
    </RequireAuth>
  )
}


export function withStreamingFeature(element: ReactNode): ReactElement {
  return <RequireStreamingFeature>{element}</RequireStreamingFeature>
}
