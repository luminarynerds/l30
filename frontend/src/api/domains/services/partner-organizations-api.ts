/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { fetchApi, isApiError } from '@/lib/api-client'

export interface PartnerOrganization {
  id: number
  name: string
  slug: string
  website: string | null
  contact_email: string | null
  contact_phone: string | null
  notes: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface PartnerOrganizationCreate {
  name: string
  website?: string | null
  contact_email?: string | null
  contact_phone?: string | null
  notes?: string | null
  is_active?: boolean
}

export interface PartnerOrganizationUpdate {
  name?: string
  website?: string | null
  contact_email?: string | null
  contact_phone?: string | null
  notes?: string | null
  is_active?: boolean
}

export interface PartnerOrganizationListResult {
  data: PartnerOrganization[]
  pagination: {
    page: number
    per_page: number
    total: number
    total_pages: number
    has_next: boolean
    has_previous: boolean
  }
}

export interface ListPartnerOrganizationsFilters {
  search?: string | undefined
  include_inactive?: boolean | undefined
  page?: number | undefined
  per_page?: number | undefined
}

export async function listPartnerOrganizations(
  filters: ListPartnerOrganizationsFilters = {},
  token?: string,
): Promise<PartnerOrganizationListResult> {
  const params = new URLSearchParams()
  if (filters.search) params.set('search', filters.search)
  if (filters.include_inactive) params.set('include_inactive', 'true')
  if (filters.page) params.set('page', String(filters.page))
  // Backend PaginationParams expects `page_size`, not `per_page`.
  if (filters.per_page) params.set('page_size', String(filters.per_page))

  const qs = params.toString()
  try {
    return await fetchApi<PartnerOrganizationListResult>(
      `/partner-organizations${qs ? `?${qs}` : ''}`,
      token ? { token } : undefined,
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to list partner organizations')
    }
    throw error
  }
}

export async function getPartnerOrganization(
  id: number,
  token?: string,
): Promise<PartnerOrganization> {
  try {
    return await fetchApi<PartnerOrganization>(
      `/partner-organizations/${id}`,
      token ? { token } : undefined,
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to load partner organization')
    }
    throw error
  }
}

export async function createPartnerOrganization(
  token: string,
  payload: PartnerOrganizationCreate,
): Promise<PartnerOrganization> {
  try {
    return await fetchApi<PartnerOrganization>('/partner-organizations', {
      method: 'POST',
      token,
      body: payload,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create partner organization')
    }
    throw error
  }
}

export async function updatePartnerOrganization(
  token: string,
  id: number,
  payload: PartnerOrganizationUpdate,
): Promise<PartnerOrganization> {
  try {
    return await fetchApi<PartnerOrganization>(`/partner-organizations/${id}`, {
      method: 'PATCH',
      token,
      body: payload,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update partner organization')
    }
    throw error
  }
}

export async function deletePartnerOrganization(
  token: string,
  id: number,
  force = false,
): Promise<void> {
  try {
    await fetchApi<void>(
      `/partner-organizations/${id}${force ? '?force=true' : ''}`,
      {
        method: 'DELETE',
        token,
        skipJsonParse: true,
      },
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete partner organization')
    }
    throw error
  }
}
