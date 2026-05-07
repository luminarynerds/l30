/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * API client for archival collection-level cataloging
 * (DACS-aligned finding aids with EAD3 export/import).
 */
import { fetchApi, isApiError } from '@/lib/api-client'
import { getAccessToken } from '../../../utils/tokenStore'

export type FindingAidStatus = 'draft' | 'in_progress' | 'published' | 'revised'

export type ArchivalLevel =
  | 'collection'
  | 'fonds'
  | 'recordgrp'
  | 'subgrp'
  | 'series'
  | 'subseries'
  | 'file'
  | 'item'
  | 'otherlevel'

export interface ArchivalCollection {
  id: number
  identifier: string
  title: string
  creator: string | null
  repository: string | null
  date_inclusive_start: string | null
  date_inclusive_end: string | null
  date_inclusive_text: string | null
  date_bulk_start: string | null
  date_bulk_end: string | null
  extent: string | null
  languages: string | null
  scope_and_content: string | null
  biographical_historical: string | null
  arrangement: string | null
  processing_info: string | null
  acquisition_info: string | null
  custodial_history: string | null
  access_restrictions: string | null
  use_restrictions: string | null
  preferred_citation: string | null
  related_materials: string | null
  finding_aid_url: string | null
  finding_aid_status: FindingAidStatus
  published_at: string | null
  created_by_id: number | null
  created_at: string | null
  updated_at: string | null
  component_count: number | null
}

export interface ArchivalCollectionCreate {
  identifier: string
  title: string
  creator?: string | null
  repository?: string | null
  date_inclusive_start?: string | null
  date_inclusive_end?: string | null
  date_inclusive_text?: string | null
  date_bulk_start?: string | null
  date_bulk_end?: string | null
  extent?: string | null
  languages?: string | null
  scope_and_content?: string | null
  biographical_historical?: string | null
  arrangement?: string | null
  processing_info?: string | null
  acquisition_info?: string | null
  custodial_history?: string | null
  access_restrictions?: string | null
  use_restrictions?: string | null
  preferred_citation?: string | null
  related_materials?: string | null
  finding_aid_url?: string | null
  finding_aid_status?: FindingAidStatus
}

export type ArchivalCollectionUpdate = Partial<ArchivalCollectionCreate>

export interface ArchivalComponent {
  id: number
  collection_id: number
  parent_id: number | null
  level: ArchivalLevel
  identifier: string | null
  title: string
  date_inclusive_start: string | null
  date_inclusive_end: string | null
  date_inclusive_text: string | null
  extent: string | null
  scope_and_content: string | null
  arrangement: string | null
  access_restrictions: string | null
  container_summary: string | null
  sort_order: number
  catalog_item_id: number | null
  created_at: string | null
  updated_at: string | null
}

export interface ArchivalComponentNode extends ArchivalComponent {
  children: ArchivalComponentNode[]
}

export interface ArchivalCollectionDetail extends ArchivalCollection {
  components: ArchivalComponentNode[]
}

export interface ArchivalComponentCreate {
  level?: ArchivalLevel
  identifier?: string | null
  title: string
  parent_id?: number | null
  date_inclusive_start?: string | null
  date_inclusive_end?: string | null
  date_inclusive_text?: string | null
  extent?: string | null
  scope_and_content?: string | null
  arrangement?: string | null
  access_restrictions?: string | null
  container_summary?: string | null
  sort_order?: number
  catalog_item_id?: number | null
}

export type ArchivalComponentUpdate = Partial<ArchivalComponentCreate>

interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  per_page: number
}

function buildQuery(params: Record<string, unknown>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === null || value === undefined || value === '') continue
    search.set(key, String(value))
  }
  const qs = search.toString()
  return qs ? `?${qs}` : ''
}

async function call<T>(path: string, init?: Parameters<typeof fetchApi>[1]): Promise<T> {
  const token = getAccessToken()
  try {
    return await fetchApi<T>(path, { ...(token ? { token } : {}), ...(init ?? {}) })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Archival request failed')
    }
    throw error
  }
}

async function callText(path: string): Promise<string> {
  const token = getAccessToken()
  const base = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api/v1'
  const res = await fetch(`${base}${path}`, {
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) {
    throw new Error(`Archival export failed: ${res.status} ${res.statusText}`)
  }
  return res.text()
}

export async function listArchivalCollections(params?: {
  page?: number
  per_page?: number
  search?: string
  finding_aid_status?: FindingAidStatus
}): Promise<PaginatedResponse<ArchivalCollection>> {
  return call<PaginatedResponse<ArchivalCollection>>(
    `/archival-collections${buildQuery({ ...params })}`,
  )
}

export async function getArchivalCollection(id: number): Promise<ArchivalCollectionDetail> {
  return call<ArchivalCollectionDetail>(`/archival-collections/${id}`)
}

export async function createArchivalCollection(
  data: ArchivalCollectionCreate,
): Promise<ArchivalCollection> {
  return call<ArchivalCollection>('/archival-collections', {
    method: 'POST',
    body: data,
  })
}

export async function updateArchivalCollection(
  id: number,
  data: ArchivalCollectionUpdate,
): Promise<ArchivalCollection> {
  return call<ArchivalCollection>(`/archival-collections/${id}`, {
    method: 'PATCH',
    body: data,
  })
}

export async function deleteArchivalCollection(id: number): Promise<void> {
  return call<void>(`/archival-collections/${id}`, { method: 'DELETE' })
}

export async function listArchivalComponents(collectionId: number): Promise<ArchivalComponentNode[]> {
  return call<ArchivalComponentNode[]>(`/archival-collections/${collectionId}/components`)
}

export async function createArchivalComponent(
  collectionId: number,
  data: ArchivalComponentCreate,
): Promise<ArchivalComponent> {
  return call<ArchivalComponent>(`/archival-collections/${collectionId}/components`, {
    method: 'POST',
    body: data,
  })
}

export async function updateArchivalComponent(
  componentId: number,
  data: ArchivalComponentUpdate,
): Promise<ArchivalComponent> {
  return call<ArchivalComponent>(`/archival-collections/components/${componentId}`, {
    method: 'PATCH',
    body: data,
  })
}

export async function deleteArchivalComponent(componentId: number): Promise<void> {
  return call<void>(`/archival-collections/components/${componentId}`, { method: 'DELETE' })
}

export async function exportArchivalCollectionEAD3(id: number): Promise<string> {
  return callText(`/archival-collections/${id}/ead3`)
}

export async function exportArchivalCollectionMarcXml(id: number): Promise<string> {
  return callText(`/archival-collections/${id}/marcxml`)
}

export async function importArchivalCollectionEAD3(
  ead_xml: string,
  overwrite_identifier?: string,
): Promise<ArchivalCollection> {
  return call<ArchivalCollection>('/archival-collections/import-ead3', {
    method: 'POST',
    body: { ead_xml, ...(overwrite_identifier ? { overwrite_identifier } : {}) },
  })
}
