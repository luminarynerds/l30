/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Organization Features API Service
 * Handles API calls for organization-wide feature management
 */
import { fetchApi, isApiError } from '@/lib/api-client'
import { getAccessToken } from '@/utils/tokenStore'
import type { components } from '@/api/generated/schema'

// ==================== Types ====================
// Backend-sourced types are generated from OpenAPI. Do not edit by hand.
// To refresh after a backend schema change: `npm run codegen` in frontend/.

export interface AgeGroupLimitConfig {
  max_checkouts: number
  max_holds: number
  checkout_duration_days: number
}

export interface AgeGroupLimits {
  juvenile: AgeGroupLimitConfig
  teen: AgeGroupLimitConfig
  adult: AgeGroupLimitConfig
  senior: AgeGroupLimitConfig
}

export interface OrganizationFeatures {
  id: number
  // Boolean toggles
  gamification_enabled: boolean
  reading_programs_enabled: boolean
  board_features_enabled: boolean
  training_modules_enabled: boolean
  community_features_enabled: boolean
  email_notifications_enabled: boolean
  banned_books_tracking_enabled: boolean
  patron_portal_enabled: boolean
  self_checkout_enabled: boolean
  reading_shelf_enabled: boolean
  reading_goals_enabled: boolean
  shelf_data_export_enabled: boolean
  saved_searches_enabled: boolean
  circulation_print_slip_enabled: boolean
  cohort_enabled: boolean
  aggregate_trending_enabled: boolean
  // Array configurations
  enabled_focus_modes: string[]
  enabled_themes: string[]
  enabled_fonts: string[]
  // Numeric configurations
  default_daily_goal_minutes: number
  max_holds_per_patron: number
  max_checkouts_per_patron: number
  // Extensible configuration
  configuration: Record<string, unknown> | null
  // Per-age-group circulation limits
  age_group_limits: AgeGroupLimits | null
  // Metadata
  created_at: string
  updated_at: string | null
  updated_by_id: number | null
}

export interface OrganizationFeaturesUpdate {
  // Boolean toggles
  gamification_enabled?: boolean
  reading_programs_enabled?: boolean
  board_features_enabled?: boolean
  training_modules_enabled?: boolean
  community_features_enabled?: boolean
  email_notifications_enabled?: boolean
  banned_books_tracking_enabled?: boolean
  patron_portal_enabled?: boolean
  self_checkout_enabled?: boolean
  reading_shelf_enabled?: boolean
  reading_goals_enabled?: boolean
  shelf_data_export_enabled?: boolean
  saved_searches_enabled?: boolean
  circulation_print_slip_enabled?: boolean
  cohort_enabled?: boolean
  aggregate_trending_enabled?: boolean
  // Array configurations
  enabled_focus_modes?: string[]
  enabled_themes?: string[]
  enabled_fonts?: string[]
  // Numeric configurations
  default_daily_goal_minutes?: number
  max_holds_per_patron?: number
  max_checkouts_per_patron?: number
  // Extensible configuration
  configuration?: Record<string, unknown> | null
  // Per-age-group circulation limits
  age_group_limits?: AgeGroupLimits | null
  // Audit reason
  reason?: string
}

export interface FeatureCheckResponse {
  feature_name: string
  enabled: boolean
}

export interface FeatureRegistryEntry {
  key: string
  label: string
}

// ==================== Public Endpoints ====================

/**
 * Get organization-wide feature settings.
 * Public endpoint - no authentication required.
 */
export async function getOrganizationFeatures(): Promise<OrganizationFeatures> {
  try {
    return await fetchApi<OrganizationFeatures>('/organization-features')
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to load organization features')
    }
    throw error
  }
}

/**
 * Get the catalog of toggleable features (key + human label).
 * Public endpoint - drives dynamic admin toggle rendering.
 */
export async function getFeatureRegistry(): Promise<FeatureRegistryEntry[]> {
  try {
    return await fetchApi<FeatureRegistryEntry[]>('/organization-features/registry')
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to load feature registry')
    }
    throw error
  }
}

/**
 * Check if a specific feature is enabled.
 * Public endpoint - no authentication required.
 */
export async function checkFeatureEnabled(featureName: string): Promise<FeatureCheckResponse> {
  try {
    return await fetchApi<FeatureCheckResponse>(`/organization-features/check/${encodeURIComponent(featureName)}`)
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to check feature status')
    }
    throw error
  }
}

// ==================== Admin Endpoints ====================

/**
 * Update organization-wide feature settings.
 * Admin-only endpoint - requires authentication.
 */
/**
 * Apply a feature preset (bulk toggle).
 * Admin-only endpoint - requires authentication.
 */
export async function applyFeaturePreset(
  preset: 'barebones' | 'full' | 'small_library'
): Promise<OrganizationFeatures> {
  const token = getAccessToken()
  try {
    return await fetchApi<OrganizationFeatures>(
      `/organization-features/presets/${preset}`,
      {
        method: 'POST',
        ...(token ? { token } : {}),
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to apply feature preset')
    }
    throw error
  }
}

/**
 * Update organization-wide feature settings.
 * Admin-only endpoint - requires authentication.
 */
export async function updateOrganizationFeatures(
  data: OrganizationFeaturesUpdate
): Promise<OrganizationFeatures> {
  const token = getAccessToken()
  try {
    return await fetchApi<OrganizationFeatures>('/organization-features', {
      method: 'PUT',
      ...(token ? { token } : {}),
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update organization features')
    }
    throw error
  }
}
