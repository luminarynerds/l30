/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import {
  getDashboardProfile,
  updateDashboardProfile,
  type DashboardProfile,
  type DashboardProfileUpdate,
} from '@/api/staff-api/dashboard-profile'

export function useDashboardProfile() {
  const { token, isAuthenticated, user } = useAuth()
  const userId = user?.id ?? null
  const enabled = isAuthenticated && Boolean(token)
  const [state, setState] = useState(() => ({
    scope: { enabled, userId },
    token,
    profile: null as DashboardProfile | null,
    isLoading: enabled,
    hasSaved: false,
  }))
  const saveSequence = useRef(0)
  const { scope, profile, isLoading } = state
  const accountChanged = scope.enabled !== enabled || scope.userId !== userId
  if (accountChanged || state.token !== token) {
    setState({
      // Token refresh restarts reads without discarding this user's pending saves.
      scope: accountChanged ? { enabled, userId } : scope,
      token,
      profile: accountChanged ? null : profile,
      isLoading: enabled,
      hasSaved: false,
    })
  }

  useEffect(() => {
    if (!scope.enabled || !token) return
    let cancelled = false
    const applyLoadedProfile = (loaded: DashboardProfile) => {
      if (cancelled) return
      // A completed save is newer than this token's initial lookup.
      setState((prev) => prev.scope === scope && prev.token === token && !prev.hasSaved
        ? { ...prev, profile: loaded, isLoading: false }
        : prev)
    }
    getDashboardProfile(token)
      .then(applyLoadedProfile)
      .catch(() => applyLoadedProfile({ dashboard_functions: null, dashboard_tone: 'standard' }))
    return () => { cancelled = true }
  }, [scope, token])

  const saveProfile = useCallback(async (data: DashboardProfileUpdate) => {
    if (!scope.enabled || !token) return
    const requestSequence = ++saveSequence.current
    const updated = await updateDashboardProfile(token, data)
    setState((prev) => prev.scope === scope && requestSequence === saveSequence.current
      ? { ...prev, profile: updated, isLoading: false, hasSaved: true }
      : prev)
    return updated
  }, [scope, token])

  const needsOnboarding = enabled && !isLoading && (!profile?.dashboard_functions || profile.dashboard_functions.length === 0)

  return { profile, isLoading, saveProfile, needsOnboarding }
}
