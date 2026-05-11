/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { fetchApi } from '@/lib/api-client'
import { getAccessToken } from '@/utils/tokenStore'
import { API_BASE } from '@/api/types';
import type {
  CostFactor,
  MaterialFormatCosts,
  CostComparisonCategory,
  MaterialCostComparisonResponse,
  CostComparisonSummary
} from './material-cost-api'

// Re-export types from public API
export type {
  CostFactor,
  MaterialFormatCosts,
  CostComparisonCategory,
  MaterialCostComparisonResponse,
  CostComparisonSummary
}

// Admin-specific types

export interface MaterialCostEntry {
  id: number
  format_type: string
  format_name: string
  category_id: number
  category_name: string
  acquisition_cost_low: string
  acquisition_cost_high: string
  processing_cost_low: string
  processing_cost_high: string
  storage_cost_low: string
  storage_cost_high: string
  maintenance_cost_low: string
  maintenance_cost_high: string
  typical_lifespan_years: number | null
  simultaneous_users: string
  licensing_model: string | null
  environmental_notes: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  created_by: number
  updated_by: number | null
}

export interface MaterialCostEntryCreate {
  format_type: string
  format_name: string
  category_id: number
  acquisition_cost_low: string
  acquisition_cost_high: string
  acquisition_cost_unit: string
  acquisition_cost_description: string
  acquisition_cost_notes?: string
  processing_cost_low: string
  processing_cost_high: string
  processing_cost_unit: string
  processing_cost_description: string
  processing_cost_notes?: string
  storage_cost_low: string
  storage_cost_high: string
  storage_cost_unit: string
  storage_cost_description: string
  storage_cost_notes?: string
  maintenance_cost_low: string
  maintenance_cost_high: string
  maintenance_cost_unit: string
  maintenance_cost_description: string
  maintenance_cost_notes?: string
  typical_lifespan_years?: number | null
  simultaneous_users: string
  licensing_model?: string | null
  environmental_notes?: string | null
  advantages: string[]
  limitations: string[]
}

export interface MaterialCostEntryUpdate extends Partial<MaterialCostEntryCreate> {
  is_active?: boolean
}

export interface MaterialCostCategory {
  id: number
  name: string
  description: string
  display_order: number
  is_active: boolean
  format_count: number
  created_at: string
}

export interface MaterialCostCategoryCreate {
  name: string
  description: string
  display_order?: number
}

export interface CostReportSummary {
  total_categories: number
  total_formats: number
  active_formats: number
  avg_acquisition_cost: string
  avg_processing_cost: string
  avg_total_initial_cost: string
  last_updated: string
  formats_by_category: Array<{
    category_name: string
    format_count: number
    avg_cost: string
  }>
}

export interface CostTrendData {
  period: string
  category: string
  avg_acquisition_cost: string
  avg_processing_cost: string
  format_count: number
}

export interface CostComparisonReport {
  generated_at: string
  report_type: string
  data: Array<{
    format_type: string
    format_name: string
    category: string
    total_cost_low: string
    total_cost_high: string
    cost_per_use_estimate: string
    lifespan_years: number | null
    value_rating: 'excellent' | 'good' | 'fair' | 'poor'
  }>
}

export interface DataSourceConfig {
  id: number
  name: string
  url: string | null
  description: string
  is_active: boolean
  last_sync: string | null
}

export interface MethodologyConfig {
  id: number
  key: string
  value: string
  description: string
  updated_at: string
}

export interface BulkImportResult {
  success: boolean
  imported_count: number
  skipped_count: number
  errors: Array<{
    row: number
    field: string
    message: string
  }>
}

// Admin Dashboard
export async function getMaterialCostDashboard(): Promise<CostReportSummary> {
  return fetchApi<CostReportSummary>('/admin/material-costs/dashboard')
}

// Cost Entries CRUD
export async function getAdminMaterialCosts(params?: {
  category_id?: number
  is_active?: boolean
  search?: string
  page?: number
  page_size?: number
}): Promise<{ items: MaterialCostEntry[]; total: number; page: number; page_size: number }> {
  const searchParams = new URLSearchParams()
  if (params?.category_id) searchParams.set('category_id', params.category_id.toString())
  if (params?.is_active !== undefined) searchParams.set('is_active', params.is_active.toString())
  if (params?.search) searchParams.set('search', params.search)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.page_size) searchParams.set('page_size', params.page_size.toString())

  const query = searchParams.toString()
  return fetchApi<{ items: MaterialCostEntry[]; total: number; page: number; page_size: number }>(
    `/admin/material-costs${query ? `?${query}` : ''}`
  )
}

export async function getMaterialCostEntry(id: number): Promise<MaterialCostEntry> {
  return fetchApi<MaterialCostEntry>(`/admin/material-costs/${id}`)
}

export async function createMaterialCostEntry(data: MaterialCostEntryCreate): Promise<MaterialCostEntry> {
  return fetchApi<MaterialCostEntry>('/admin/material-costs', {
    method: 'POST',
    body: JSON.stringify(data)
  })
}

export async function updateMaterialCostEntry(id: number, data: MaterialCostEntryUpdate): Promise<MaterialCostEntry> {
  return fetchApi<MaterialCostEntry>(`/admin/material-costs/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  })
}

export async function deleteMaterialCostEntry(id: number): Promise<void> {
  return fetchApi<void>(`/admin/material-costs/${id}`, {
    method: 'DELETE',
  })
}

export async function toggleMaterialCostStatus(id: number, isActive: boolean): Promise<MaterialCostEntry> {
  return fetchApi<MaterialCostEntry>(`/admin/material-costs/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active: isActive })
  })
}

// Categories CRUD
export async function getMaterialCostCategories(): Promise<MaterialCostCategory[]> {
  return fetchApi<MaterialCostCategory[]>('/admin/material-costs/categories')
}

export async function createMaterialCostCategory(data: MaterialCostCategoryCreate): Promise<MaterialCostCategory> {
  return fetchApi<MaterialCostCategory>('/admin/material-costs/categories', {
    method: 'POST',
    body: JSON.stringify(data)
  })
}

export async function updateMaterialCostCategory(id: number, data: Partial<MaterialCostCategoryCreate>): Promise<MaterialCostCategory> {
  return fetchApi<MaterialCostCategory>(`/admin/material-costs/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  })
}

export async function deleteMaterialCostCategory(id: number): Promise<void> {
  return fetchApi<void>(`/admin/material-costs/categories/${id}`, {
    method: 'DELETE',
  })
}

export async function reorderCategories(categoryIds: number[]): Promise<void> {
  return fetchApi<void>('/admin/material-costs/categories/reorder', {
    method: 'POST',
    body: JSON.stringify({ category_ids: categoryIds })
  })
}

// Reports
export async function getCostTrends(params?: {
  category_id?: number
  start_date?: string
  end_date?: string
}): Promise<CostTrendData[]> {
  const searchParams = new URLSearchParams()
  if (params?.category_id) searchParams.set('category_id', params.category_id.toString())
  if (params?.start_date) searchParams.set('start_date', params.start_date)
  if (params?.end_date) searchParams.set('end_date', params.end_date)

  const query = searchParams.toString()
  return fetchApi<CostTrendData[]>(
    `/admin/material-costs/reports/trends${query ? `?${query}` : ''}`
  )
}

export async function generateComparisonReport(params?: {
  categories?: number[]
  include_inactive?: boolean
}): Promise<CostComparisonReport> {
  const searchParams = new URLSearchParams()
  if (params?.categories?.length) searchParams.set('categories', params.categories.join(','))
  if (params?.include_inactive) searchParams.set('include_inactive', 'true')

  const query = searchParams.toString()
  return fetchApi<CostComparisonReport>(
    `/admin/material-costs/reports/comparison${query ? `?${query}` : ''}`
  )
}

export async function exportCostData(format: 'csv' | 'xlsx' | 'json'): Promise<Blob> {
  const response = await fetch(`${API_BASE}/admin/material-costs/export?format=${format}`)
  if (!response.ok) throw new Error('Export failed')
  return response.blob()
}

// Data Sources & Configuration
export async function getDataSources(): Promise<DataSourceConfig[]> {
  return fetchApi<DataSourceConfig[]>('/admin/material-costs/data-sources')
}

export async function updateDataSource(id: number, data: Partial<DataSourceConfig>): Promise<DataSourceConfig> {
  return fetchApi<DataSourceConfig>(`/admin/material-costs/data-sources/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  })
}

export async function getMethodologyConfig(): Promise<MethodologyConfig[]> {
  return fetchApi<MethodologyConfig[]>('/admin/material-costs/methodology')
}

export async function updateMethodologyConfig(key: string, value: string): Promise<MethodologyConfig> {
  return fetchApi<MethodologyConfig>('/admin/material-costs/methodology', {
    method: 'PUT',
    body: JSON.stringify({ key, value })
  })
}

// Bulk Operations
export async function bulkImportCosts(file: File): Promise<BulkImportResult> {
  const formData = new FormData()
  formData.append('file', file)

  const token = getAccessToken()
  const response = await fetch(`${API_BASE}/admin/material-costs/import`, {
    method: 'POST',
    headers: { ...(token ? { 'Authorization': `Bearer ${token}` } : {}) },
    body: formData
  })
  if (!response.ok) throw new Error('Import failed')
  return response.json()
}

export async function bulkUpdateCosts(updates: Array<{ id: number; data: MaterialCostEntryUpdate }>): Promise<{
  updated: number
  failed: number
  errors: Array<{ id: number; message: string }>
}> {
  return fetchApi('/admin/material-costs/bulk-update', {
    method: 'POST',
    body: JSON.stringify({ updates })
  })
}

// Audit Log
export async function getMaterialCostAuditLog(params?: {
  entry_id?: number
  action?: 'create' | 'update' | 'delete'
  start_date?: string
  end_date?: string
  page?: number
  page_size?: number
}): Promise<{
  items: Array<{
    id: number
    entry_id: number
    action: string
    changes: Record<string, { old: unknown; new: unknown }>
    user_id: number
    user_name: string
    created_at: string
  }>
  total: number
}> {
  const searchParams = new URLSearchParams()
  if (params?.entry_id) searchParams.set('entry_id', params.entry_id.toString())
  if (params?.action) searchParams.set('action', params.action)
  if (params?.start_date) searchParams.set('start_date', params.start_date)
  if (params?.end_date) searchParams.set('end_date', params.end_date)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.page_size) searchParams.set('page_size', params.page_size.toString())

  const query = searchParams.toString()
  return fetchApi(`/admin/material-costs/audit-log${query ? `?${query}` : ''}`)
}

// Helper functions
export function formatCostRange(low: string, high: string): string {
  const lowNum = parseFloat(low)
  const highNum = parseFloat(high)
  const formatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  })
  return `${formatter.format(lowNum)} - ${formatter.format(highNum)}`
}

export function calculateTotalCost(entry: MaterialCostEntry): { low: number; high: number } {
  return {
    low: parseFloat(entry.acquisition_cost_low) + parseFloat(entry.processing_cost_low),
    high: parseFloat(entry.acquisition_cost_high) + parseFloat(entry.processing_cost_high)
  }
}

export function getValueRating(costPerUse: number): 'excellent' | 'good' | 'fair' | 'poor' {
  if (costPerUse < 1.5) return 'excellent'
  if (costPerUse < 2.5) return 'good'
  if (costPerUse < 4) return 'fair'
  return 'poor'
}

export const VALUE_RATING_COLORS = {
  excellent: 'bg-status-success-100 text-status-success-800 dark:bg-status-success-900/30 dark:text-status-success-400',
  good: 'bg-earth-100 text-earth-800 dark:bg-earth-800/30 dark:text-lsc-rose-light',
  fair: 'bg-status-warning-100 text-status-warning-800 dark:bg-status-warning-900/30 dark:text-status-warning-400',
  poor: 'bg-status-danger-100 text-status-danger-800 dark:bg-status-danger-900/30 dark:text-status-danger-400',
}