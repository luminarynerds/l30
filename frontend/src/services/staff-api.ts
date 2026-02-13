import { fetchApi, isApiError } from '@/lib/api-client'
import type { Checkout, Hold } from './circulation-api'
import type { CatalogItem } from './catalog-api'

// ==================== Staff Types ====================

export interface StaffDashboardStats {
  checkouts_today: number
  returns_today: number
  overdue_items: number
  active_holds: number
  new_patrons_this_week: number
  total_patrons: number
  // Additional metrics from backend
  active_checkouts?: number
  overdue_count?: number
  pending_holds?: number
  ready_holds?: number
  active_patrons_30d?: number
  outstanding_fines_total?: number
  patrons_with_fines?: number
  // Lost and damaged
  lost_items_total?: number
  lost_items_this_month?: number
  damaged_items_pending?: number
  items_in_mending?: number
  claims_returned_pending?: number
  lost_item_charges_outstanding?: number
  // Outreach
  active_outreach_partners?: number
  upcoming_visits?: number
  overdue_bulk_checkouts?: number
  deposits_held_total?: number
}

export interface ActivityItem {
  id: number
  type: 'checkout' | 'return' | 'hold_placed' | 'hold_ready' | 'patron_created' | 'item_added'
  description: string
  patron_name?: string
  item_title?: string
  timestamp: string
}

// Patron lifecycle status type
export type PatronStatus = 'active' | 'suspended' | 'blocked' | 'deceased'

export interface Patron {
  id: number
  email: string
  first_name: string
  last_name: string
  role: string
  is_active: boolean
  library_card: string | null
  phone: string | null
  address: string | null
  created_at: string
  fines_balance: number
  total_checkouts: number
  current_checkouts: number
  current_holds: number
  photo_url?: string
  // Lifecycle status fields
  patron_status?: PatronStatus
  suspension_reason?: string | null
  suspended_until?: string | null
  suspended_at?: string | null
  block_reason?: string | null
  blocked_at?: string | null
  date_of_death?: string | null
  estate_contact_name?: string | null
  estate_followup_required?: boolean
}

export interface PatronSearchResult {
  patrons: Patron[]
  total: number
  page: number
  per_page: number
}

// Advanced filter types
export type PatronSortField = 'name' | 'member_date' | 'fines_balance' | 'checkout_count'
export type SortDirection = 'asc' | 'desc'
export type OverdueFilter = 'all' | 'has_overdue' | 'no_overdue'

export interface PatronAdvancedFilters {
  memberSinceFrom?: string  // ISO date string
  memberSinceTo?: string    // ISO date string
  finesMin?: number
  finesMax?: number
  checkoutCountMin?: number
  hasOverdue?: OverdueFilter
  sortBy?: PatronSortField
  sortDirection?: SortDirection
}

export interface FilterPreset {
  id: string
  name: string
  filters: PatronAdvancedFilters & { statusFilter?: 'all' | 'active' | 'blocked' }
  createdAt: string
}

export interface PatronCheckout extends Checkout {
  patron_name?: string
  patron_email?: string
  barcode?: string
}

export interface CatalogItemCreate {
  title: string
  author?: string
  item_type: string
  isbn?: string
  publisher?: string
  publication_year?: number
  description?: string
  subjects?: string
  cover_url?: string
  page_count?: number
  location?: string
  barcode?: string
  status?: string

  // Multimedia fields - DVD/Blu-ray/Video
  director?: string
  actors?: string
  runtime_minutes?: number
  media_format?: string
  content_rating?: string
  disc_count?: number
  studio?: string

  // Multimedia fields - CD/Vinyl/Audio
  artist?: string
  track_count?: number
  music_genre?: string

  // Multimedia fields - Games
  platform?: string
  player_count?: string
  game_genre?: string

  // Multimedia fields - Equipment/Kits
  brand?: string
  model_number?: string
  dimensions?: string
  material?: string
  kit_contents?: string
}

// ==================== Patron Statistics Types ====================

export interface AtRiskCounts {
  patrons_with_many_overdue: number
  patrons_with_high_fines: number
  inactive_patrons: number
}

export interface AtRiskPatron {
  id: number
  first_name: string
  last_name: string
  email: string
  library_card: string | null
  overdue_count: number
  fines_balance: number
  last_activity_date: string | null
}

export interface PatronStatistics {
  total_patrons: number
  active_patrons: number
  blocked_patrons: number
  new_this_week: number
  new_this_month: number
  total_fines_outstanding: number
  total_overdue_items: number
  at_risk_counts: AtRiskCounts
  patrons_with_many_overdue: AtRiskPatron[]
  patrons_with_high_fines: AtRiskPatron[]
  inactive_patrons: AtRiskPatron[]
}

// ==================== Staff Functions ====================

export async function getStaffDashboardStats(token: string): Promise<StaffDashboardStats> {
  try {
    return await fetchApi<StaffDashboardStats>('/staff/dashboard/stats', { token })
  } catch {
    return { checkouts_today: 12, returns_today: 8, overdue_items: 23, active_holds: 45, new_patrons_this_week: 7, total_patrons: 1234 }
  }
}

export async function getStaffActivityFeed(token: string, limit = 10): Promise<ActivityItem[]> {
  try {
    const data = await fetchApi<ActivityItem[] | { data: ActivityItem[] }>(`/staff/dashboard/activity?limit=${limit}`, { token })
    // Handle both array and wrapped responses
    return Array.isArray(data) ? data : (data.data ? (Array.isArray(data.data) ? data.data : []) : [])
  } catch {
    return []
  }
}

export async function getPatronStatistics(token: string): Promise<PatronStatistics> {
  try {
    return await fetchApi<PatronStatistics>('/staff/patrons/statistics', { token })
  } catch {
    // Return mock data for development/fallback
    return {
      total_patrons: 0,
      active_patrons: 0,
      blocked_patrons: 0,
      new_this_week: 0,
      new_this_month: 0,
      total_fines_outstanding: 0,
      total_overdue_items: 0,
      at_risk_counts: {
        patrons_with_many_overdue: 0,
        patrons_with_high_fines: 0,
        inactive_patrons: 0,
      },
      patrons_with_many_overdue: [],
      patrons_with_high_fines: [],
      inactive_patrons: [],
    }
  }
}

export async function searchPatrons(
  token: string,
  query: string,
  page = 1,
  advancedFilters?: PatronAdvancedFilters,
  statusFilter?: 'all' | 'active' | 'blocked'
): Promise<PatronSearchResult> {
  try {
    const params = new URLSearchParams()
    if (query) params.set('search', query)

    // Pagination - backend uses limit/offset, convert from page
    const perPage = 20
    params.set('limit', perPage.toString())
    params.set('offset', ((page - 1) * perPage).toString())

    // Status filter
    if (statusFilter && statusFilter !== 'all') {
      params.set('is_active', statusFilter === 'active' ? 'true' : 'false')
    }

    // Advanced filters
    if (advancedFilters) {
      if (advancedFilters.memberSinceFrom) {
        params.set('member_since_from', advancedFilters.memberSinceFrom)
      }
      if (advancedFilters.memberSinceTo) {
        params.set('member_since_to', advancedFilters.memberSinceTo)
      }
      if (advancedFilters.finesMin !== undefined) {
        params.set('fines_min', advancedFilters.finesMin.toString())
      }
      if (advancedFilters.finesMax !== undefined) {
        params.set('fines_max', advancedFilters.finesMax.toString())
      }
      if (advancedFilters.checkoutCountMin !== undefined) {
        params.set('checkout_count_min', advancedFilters.checkoutCountMin.toString())
      }
      if (advancedFilters.hasOverdue && advancedFilters.hasOverdue !== 'all') {
        params.set('has_overdue', advancedFilters.hasOverdue)
      }
      if (advancedFilters.sortBy) {
        params.set('sort_by', advancedFilters.sortBy)
      }
      if (advancedFilters.sortDirection) {
        params.set('sort_direction', advancedFilters.sortDirection)
      }
    }

    const response = await fetchApi<{ patrons: Patron[]; total_count: number }>(`/staff/patrons?${params}`, { token })

    return {
      patrons: response.patrons,
      total: response.total_count,
      page,
      per_page: perPage,
    }
  } catch {
    return { patrons: [], total: 0, page: 1, per_page: 20 }
  }
}

// Quick search for autocomplete suggestions (limited results)
export async function searchPatronsSuggestions(
  token: string,
  query: string
): Promise<Patron[]> {
  try {
    if (!query || query.length < 2) return []

    const params = new URLSearchParams()
    params.set('search', query)
    params.set('limit', '5')
    params.set('offset', '0')

    const response = await fetchApi<{ patrons: Patron[]; total_count: number }>(`/staff/patrons?${params}`, { token })
    return response.patrons
  } catch {
    return []
  }
}

export async function getPatron(token: string, patronId: number): Promise<Patron> {
  try {
    return await fetchApi<Patron>(`/staff/patrons/${patronId}`, { token })
  } catch {
    throw new Error('Failed to fetch patron')
  }
}

export async function updatePatron(token: string, patronId: number, data: Partial<Patron>): Promise<Patron> {
  try {
    return await fetchApi<Patron>(`/staff/patrons/${patronId}`, {
      method: 'PUT',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Update failed')
    }
    throw error
  }
}

export async function togglePatronBlock(token: string, patronId: number, blocked: boolean): Promise<Patron> {
  try {
    return await fetchApi<Patron>(`/staff/patrons/${patronId}/block`, {
      method: 'POST',
      token,
      body: { blocked },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Action failed')
    }
    throw error
  }
}

export interface BlockPatronRequest {
  reason?: string
}

export interface BlockPatronResponse {
  patron: Patron
  message: string
}

export async function blockPatron(
  token: string,
  patronId: number,
  reason?: string
): Promise<BlockPatronResponse> {
  try {
    return await fetchApi<BlockPatronResponse>(`/staff/patrons/${patronId}/block`, {
      method: 'POST',
      token,
      body: { blocked: true, reason },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to block patron')
    }
    throw error
  }
}

export interface UpdatePatronStatusRequest {
  status: PatronStatus
  reason?: string
  suspended_until?: string
  date_of_death?: string
  estate_contact_name?: string
  estate_followup_required?: boolean
}

export interface UpdatePatronStatusResponse {
  patron: Patron
  message: string
  previous_status: PatronStatus
}

export async function updatePatronStatus(
  token: string,
  patronId: number,
  data: UpdatePatronStatusRequest
): Promise<UpdatePatronStatusResponse> {
  try {
    return await fetchApi<UpdatePatronStatusResponse>(`/staff/patrons/${patronId}/status`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update patron status')
    }
    throw error
  }
}

export async function getPatronCheckouts(token: string, patronId: number): Promise<PatronCheckout[]> {
  try {
    return await fetchApi<PatronCheckout[]>(`/staff/patrons/${patronId}/checkouts`, { token })
  } catch {
    throw new Error('Failed to fetch patron checkouts')
  }
}

export async function getPatronHolds(token: string, patronId: number): Promise<Hold[]> {
  try {
    return await fetchApi<Hold[]>(`/staff/patrons/${patronId}/holds`, { token })
  } catch {
    throw new Error('Failed to fetch patron holds')
  }
}

// ==================== Family / Linked Accounts Types ====================

export interface LinkedAccountInfo {
  id: number
  first_name: string
  last_name: string
  email: string
  library_card: string | null
  is_active: boolean
}

export interface PatronFamilyResponse {
  patron_id: number
  parent_guardian: LinkedAccountInfo | null
  children: LinkedAccountInfo[]
}

export async function getPatronFamily(token: string, patronId: number): Promise<PatronFamilyResponse> {
  try {
    return await fetchApi<PatronFamilyResponse>(`/staff/patrons/${patronId}/family`, { token })
  } catch {
    // Return empty family data if endpoint fails
    return {
      patron_id: patronId,
      parent_guardian: null,
      children: [],
    }
  }
}

export async function staffCheckoutItem(token: string, patronId: number, barcode: string): Promise<Checkout> {
  try {
    return await fetchApi<Checkout>('/staff/checkout', {
      method: 'POST',
      token,
      body: { patron_id: patronId, barcode },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      const err = new Error(error.detail || 'Checkout failed') as any
      // Preserve the full error response for problem details
      err.response = error
      throw err
    }
    throw error
  }
}

export async function staffCheckinItem(token: string, barcode: string): Promise<{ message: string; checkout: Checkout }> {
  try {
    return await fetchApi<{ message: string; checkout: Checkout }>('/staff/checkin-barcode', {
      method: 'POST',
      token,
      body: { barcode },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Check-in failed')
    }
    throw error
  }
}

export async function getOverdueItems(token: string): Promise<PatronCheckout[]> {
  try {
    return await fetchApi<PatronCheckout[]>('/staff/circulation/overdue', { token })
  } catch {
    return []
  }
}

export async function createCatalogItem(token: string, data: CatalogItemCreate): Promise<CatalogItem> {
  try {
    return await fetchApi<CatalogItem>('/staff/catalog', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create item')
    }
    throw error
  }
}

export async function updateCatalogItem(token: string, itemId: number, data: Partial<CatalogItemCreate>): Promise<CatalogItem> {
  try {
    return await fetchApi<CatalogItem>(`/staff/catalog/${itemId}`, {
      method: 'PUT',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update item')
    }
    throw error
  }
}

export async function deleteCatalogItem(token: string, itemId: number): Promise<void> {
  try {
    await fetchApi<void>(`/staff/catalog/${itemId}`, {
      method: 'DELETE',
      token,
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete item')
    }
    throw error
  }
}

// ==================== User Management Functions ====================

export interface AdminUser {
  id: number
  email: string
  first_name: string
  last_name: string
  role: 'SUPER_ADMIN' | 'ADMIN' | 'STAFF' | 'PATRON' | 'CHILD' | 'BOOKMOBILE' | 'HOMEBOND'
  is_active: boolean
  is_locked: boolean
  created_at: string
  updated_at?: string | null
  // Contact info
  phone?: string | null
  address?: string | null
  // Library info
  library_card?: string | null
  // Account security
  failed_login_attempts: number
  locked_until?: string | null
  // Login tracking
  last_login?: string | null
  // Email verification
  email_verified: boolean
}

export interface UserSearchResult {
  users: AdminUser[]
  total: number
  page: number
  per_page: number
}

export interface CreateUserData {
  email: string
  password: string
  first_name?: string
  last_name?: string
  role: string
}

export interface UpdateUserData {
  email?: string
  first_name?: string
  last_name?: string
  role?: string
  is_active?: boolean
}

export interface UserSearchFilters {
  search?: string
  role?: string
  status?: string
  sort_by?: 'name' | 'email' | 'role' | 'created_at' | 'last_login'
  sort_order?: 'asc' | 'desc'
}

export interface UserStats {
  total_users: number
  active_users: number
  new_this_month: number
  locked_accounts: number
}

export async function getUserStats(token: string): Promise<UserStats> {
  try {
    return await fetchApi<UserStats>('/users/stats', { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch user stats')
    }
    throw error
  }
}

export async function searchUsers(
  token: string,
  filters?: UserSearchFilters,
  page = 1,
  perPage = 20
): Promise<UserSearchResult> {
  try {
    const params = new URLSearchParams()
    if (filters?.search) params.set('search', filters.search)
    if (filters?.role) params.set('role', filters.role)
    if (filters?.status) params.set('status', filters.status)
    if (filters?.sort_by) params.set('sort_by', filters.sort_by)
    if (filters?.sort_order) params.set('sort_order', filters.sort_order)
    params.set('page', page.toString())
    params.set('limit', perPage.toString())
    return await fetchApi<UserSearchResult>(`/users?${params}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch users')
    }
    throw error
  }
}

export async function getUser(token: string, userId: number): Promise<AdminUser> {
  try {
    return await fetchApi<AdminUser>(`/users/${userId}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch user')
    }
    throw error
  }
}

export async function createUser(token: string, data: CreateUserData): Promise<AdminUser> {
  try {
    return await fetchApi<AdminUser>('/users', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create user')
    }
    throw error
  }
}

export async function updateUser(token: string, userId: number, data: UpdateUserData): Promise<AdminUser> {
  try {
    return await fetchApi<AdminUser>(`/users/${userId}`, {
      method: 'PUT',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update user')
    }
    throw error
  }
}

export async function deleteUser(token: string, userId: number): Promise<void> {
  try {
    await fetchApi<void>(`/users/${userId}`, {
      method: 'DELETE',
      token,
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete user')
    }
    throw error
  }
}

export async function lockUser(token: string, userId: number): Promise<AdminUser> {
  try {
    return await fetchApi<AdminUser>(`/users/${userId}/lock`, {
      method: 'POST',
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to lock user')
    }
    throw error
  }
}

export async function unlockUser(token: string, userId: number): Promise<AdminUser> {
  try {
    return await fetchApi<AdminUser>(`/users/${userId}/unlock`, {
      method: 'POST',
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to unlock user')
    }
    throw error
  }
}

export interface PasswordResetResponse {
  message: string
  reset_link: string
}

export async function sendPasswordReset(token: string, userId: number): Promise<PasswordResetResponse> {
  try {
    return await fetchApi<PasswordResetResponse>(`/users/${userId}/reset-password`, {
      method: 'POST',
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to send password reset')
    }
    throw error
  }
}

// ==================== Bulk User Actions ====================

export interface BulkActionResponse {
  success: boolean
  processed: number
  skipped: number
  message: string
}

export async function bulkLockUsers(token: string, userIds: number[]): Promise<BulkActionResponse> {
  try {
    return await fetchApi<BulkActionResponse>('/users/bulk-lock', {
      method: 'POST',
      token,
      body: { user_ids: userIds },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to lock users')
    }
    throw error
  }
}

export async function bulkUnlockUsers(token: string, userIds: number[]): Promise<BulkActionResponse> {
  try {
    return await fetchApi<BulkActionResponse>('/users/bulk-unlock', {
      method: 'POST',
      token,
      body: { user_ids: userIds },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to unlock users')
    }
    throw error
  }
}

export async function bulkActivateUsers(token: string, userIds: number[]): Promise<BulkActionResponse> {
  try {
    return await fetchApi<BulkActionResponse>('/users/bulk-activate', {
      method: 'POST',
      token,
      body: { user_ids: userIds },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to activate users')
    }
    throw error
  }
}

export async function bulkDeactivateUsers(token: string, userIds: number[]): Promise<BulkActionResponse> {
  try {
    return await fetchApi<BulkActionResponse>('/users/bulk-deactivate', {
      method: 'POST',
      token,
      body: { user_ids: userIds },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to deactivate users')
    }
    throw error
  }
}

export async function bulkDeleteUsers(token: string, userIds: number[]): Promise<BulkActionResponse> {
  try {
    return await fetchApi<BulkActionResponse>('/users/bulk-delete', {
      method: 'POST',
      token,
      body: { user_ids: userIds },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete users')
    }
    throw error
  }
}

// ==================== User Export Functions ====================

export interface ExportUsersOptions {
  search?: string
  role?: string
  status?: string
  userIds?: number[]
}

/**
 * Export users to CSV file.
 * Triggers a file download in the browser.
 */
export async function exportUsersCSV(
  token: string,
  options: ExportUsersOptions = {}
): Promise<void> {
  const { API_BASE } = await import('./types')

  const params = new URLSearchParams()
  if (options.search) params.set('search', options.search)
  if (options.role) params.set('role', options.role)
  if (options.status) params.set('status', options.status)
  if (options.userIds && options.userIds.length > 0) {
    params.set('user_ids', options.userIds.join(','))
  }

  const url = `${API_BASE}/users/export?${params.toString()}`

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
    credentials: 'include',
  })

  if (!response.ok) {
    let errorMessage = 'Failed to export users'
    try {
      const errorData = await response.json()
      errorMessage = errorData.detail || errorMessage
    } catch {
      // Ignore JSON parse errors
    }
    throw new Error(errorMessage)
  }

  // Get the filename from Content-Disposition header or generate one
  const contentDisposition = response.headers.get('Content-Disposition')
  let filename = `users-export-${new Date().toISOString().split('T')[0]}.csv`
  if (contentDisposition) {
    const match = contentDisposition.match(/filename="?([^"]+)"?/)
    if (match) {
      filename = match[1]
    }
  }

  // Get the CSV content as blob
  const blob = await response.blob()

  // Create a download link and trigger the download
  const downloadUrl = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = downloadUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.URL.revokeObjectURL(downloadUrl)
}

// ==================== Staff Management Types ====================

export interface StaffMember {
  id: number
  email: string
  first_name: string
  last_name: string
  role: string
  department?: string
  hire_date?: string
  phone?: string
  is_active: boolean
  permissions?: string[]
}

export interface StaffListResult {
  staff: StaffMember[]
  total: number
  page: number
  per_page: number
}

export interface Role {
  id: string
  name: string
  description?: string
  permissions: string[]  // Array of permission codes
}

export interface Permission {
  id: number
  code: string
  name: string
  description?: string | null
  category: string
}

export interface RolePermission {
  role_id: string
  permission_id: number
}

// Permission templates for common role configurations
export interface PermissionTemplate {
  id: string
  name: string
  description: string
  permissionCodes: string[]
}

// Pre-defined permission templates
export const PERMISSION_TEMPLATES: PermissionTemplate[] = [
  {
    id: 'full_circulation',
    name: 'Full Circulation Access',
    description: 'All checkout, return, hold, and renewal operations',
    permissionCodes: ['circulation.checkout', 'circulation.return', 'circulation.hold', 'circulation.renew', 'circulation.view'],
  },
  {
    id: 'catalog_management',
    name: 'Catalog Management',
    description: 'Add, edit, and manage catalog items',
    permissionCodes: ['catalog.view', 'catalog.create', 'catalog.update', 'catalog.delete'],
  },
  {
    id: 'patron_management',
    name: 'Patron Management',
    description: 'View and manage patron accounts',
    permissionCodes: ['patron.view', 'patron.create', 'patron.update', 'patron.block'],
  },
  {
    id: 'reports_readonly',
    name: 'Reports (Read Only)',
    description: 'View reports and analytics',
    permissionCodes: ['reports.view', 'analytics.view'],
  },
  {
    id: 'staff_basic',
    name: 'Basic Staff Access',
    description: 'Standard staff operations for daily work',
    permissionCodes: ['circulation.checkout', 'circulation.return', 'circulation.view', 'patron.view', 'catalog.view'],
  },
]

export interface ScheduleEntry {
  id: number
  staff_id: number
  date: string
  start_time: string
  end_time: string
  status: 'scheduled' | 'confirmed' | 'absent' | 'vacation'
}

export interface PerformanceMetric {
  id: number
  staff_id: number
  metric_name: string
  value: number | string
  date: string
  notes?: string
}

export interface PerformanceEvaluation {
  id: number
  staff_id: number
  evaluator_id: number
  rating: number
  feedback: string
  eval_date: string
  categories: {
    communication: number
    teamwork: number
    reliability: number
    customer_service: number
    technical_skills: number
  }
}

export interface Training {
  id: number
  staff_id: number
  training_name: string
  provider?: string
  completion_date?: string
  expiry_date?: string
  status: 'pending' | 'in_progress' | 'completed' | 'expired'
  certification_number?: string
}

export interface TrainingCompletionResult {
  trainings: Training[]
  total: number
  page: number
  per_page: number
}

// ==================== Staff Management Functions ====================

// Staff List & Management
export async function listStaff(token: string, page = 1, perPage = 20, filters?: { department?: string; role?: string; search?: string }): Promise<StaffListResult> {
  try {
    const params = new URLSearchParams()
    params.set('page', page.toString())
    params.set('per_page', perPage.toString())
    if (filters?.department) params.set('department', filters.department)
    if (filters?.role) params.set('role', filters.role)
    if (filters?.search) params.set('search', filters.search)
    return await fetchApi<StaffListResult>(`/staff?${params}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch staff')
    }
    throw error
  }
}

export async function getStaffMember(token: string, staffId: number): Promise<StaffMember> {
  try {
    return await fetchApi<StaffMember>(`/staff/${staffId}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch staff member')
    }
    throw error
  }
}

export async function createStaffMember(token: string, data: Partial<StaffMember>): Promise<StaffMember> {
  try {
    return await fetchApi<StaffMember>('/staff', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create staff member')
    }
    throw error
  }
}

export async function updateStaffMember(token: string, staffId: number, data: Partial<StaffMember>): Promise<StaffMember> {
  try {
    return await fetchApi<StaffMember>(`/staff/${staffId}`, {
      method: 'PUT',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update staff member')
    }
    throw error
  }
}

export async function deleteStaffMember(token: string, staffId: number): Promise<void> {
  try {
    await fetchApi<void>(`/staff/${staffId}`, {
      method: 'DELETE',
      token,
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete staff member')
    }
    throw error
  }
}

// Roles Management
export async function listRoles(token: string): Promise<Role[]> {
  try {
    return await fetchApi<Role[]>('/roles', { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch roles')
    }
    throw error
  }
}

export async function getRole(token: string, roleId: string): Promise<Role> {
  try {
    return await fetchApi<Role>(`/roles/${roleId}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch role')
    }
    throw error
  }
}

export async function createRole(token: string, data: Partial<Role>): Promise<Role> {
  try {
    return await fetchApi<Role>('/roles', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create role')
    }
    throw error
  }
}

export async function updateRole(token: string, roleId: string, data: Partial<Role>): Promise<Role> {
  try {
    return await fetchApi<Role>(`/roles/${roleId}`, {
      method: 'PUT',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update role')
    }
    throw error
  }
}

export async function deleteRole(token: string, roleId: string): Promise<void> {
  try {
    await fetchApi<void>(`/roles/${roleId}`, {
      method: 'DELETE',
      token,
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete role')
    }
    throw error
  }
}

// Permissions Management
export async function listPermissions(token: string): Promise<Permission[]> {
  try {
    return await fetchApi<Permission[]>('/permissions', { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch permissions')
    }
    throw error
  }
}

export async function assignPermissionToRole(token: string, roleId: string, permissionId: number): Promise<Role> {
  try {
    return await fetchApi<Role>(`/roles/${roleId}/permissions/${permissionId}`, {
      method: 'POST',
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to assign permission')
    }
    throw error
  }
}

export async function removePermissionFromRole(token: string, roleId: string, permissionId: number): Promise<Role> {
  try {
    return await fetchApi<Role>(`/roles/${roleId}/permissions/${permissionId}`, {
      method: 'DELETE',
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to remove permission')
    }
    throw error
  }
}

// Bulk permission operations for templates
export async function applyPermissionTemplate(
  token: string,
  roleId: string,
  permissionCodes: string[],
  allPermissions: Permission[]
): Promise<Role> {
  // Map permission codes to IDs
  const permissionMap = new Map(allPermissions.map(p => [p.code, p.id]))

  // Get current role permissions
  const role = await getRole(token, roleId)
  const currentCodes = new Set(role.permissions)

  // Add missing permissions from template
  for (const code of permissionCodes) {
    if (!currentCodes.has(code)) {
      const permissionId = permissionMap.get(code)
      if (permissionId) {
        await assignPermissionToRole(token, roleId, permissionId)
      }
    }
  }

  // Return updated role
  return getRole(token, roleId)
}

// Schedule Management
export async function listSchedules(token: string, staffId?: number, page = 1, perPage = 20): Promise<{ schedules: ScheduleEntry[]; total: number; page: number; per_page: number }> {
  try {
    const params = new URLSearchParams()
    params.set('page', page.toString())
    params.set('per_page', perPage.toString())
    if (staffId) params.set('staff_id', staffId.toString())
    return await fetchApi<{ schedules: ScheduleEntry[]; total: number; page: number; per_page: number }>(`/staff/schedules?${params}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch schedules')
    }
    throw error
  }
}

export async function createSchedule(token: string, data: Partial<ScheduleEntry>): Promise<ScheduleEntry> {
  try {
    return await fetchApi<ScheduleEntry>('/staff/schedules', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create schedule')
    }
    throw error
  }
}

export async function updateSchedule(token: string, scheduleId: number, data: Partial<ScheduleEntry>): Promise<ScheduleEntry> {
  try {
    return await fetchApi<ScheduleEntry>(`/staff/schedules/${scheduleId}`, {
      method: 'PUT',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update schedule')
    }
    throw error
  }
}

export async function deleteSchedule(token: string, scheduleId: number): Promise<void> {
  try {
    await fetchApi<void>(`/staff/schedules/${scheduleId}`, {
      method: 'DELETE',
      token,
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete schedule')
    }
    throw error
  }
}

// Performance Management
export async function listPerformanceMetrics(token: string, staffId: number, page = 1, perPage = 20): Promise<{ metrics: PerformanceMetric[]; total: number; page: number; per_page: number }> {
  try {
    const params = new URLSearchParams()
    params.set('page', page.toString())
    params.set('per_page', perPage.toString())
    return await fetchApi<{ metrics: PerformanceMetric[]; total: number; page: number; per_page: number }>(`/staff/${staffId}/performance/metrics?${params}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch performance metrics')
    }
    throw error
  }
}

export async function createPerformanceMetric(token: string, staffId: number, data: Partial<PerformanceMetric>): Promise<PerformanceMetric> {
  try {
    return await fetchApi<PerformanceMetric>(`/staff/${staffId}/performance/metrics`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create performance metric')
    }
    throw error
  }
}

export async function listEvaluations(token: string, staffId: number, page = 1, perPage = 20): Promise<{ evaluations: PerformanceEvaluation[]; total: number; page: number; per_page: number }> {
  try {
    const params = new URLSearchParams()
    params.set('page', page.toString())
    params.set('per_page', perPage.toString())
    return await fetchApi<{ evaluations: PerformanceEvaluation[]; total: number; page: number; per_page: number }>(`/staff/${staffId}/performance/evaluations?${params}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch evaluations')
    }
    throw error
  }
}

export async function createEvaluation(token: string, staffId: number, data: Partial<PerformanceEvaluation>): Promise<PerformanceEvaluation> {
  try {
    return await fetchApi<PerformanceEvaluation>(`/staff/${staffId}/performance/evaluations`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create evaluation')
    }
    throw error
  }
}

// Training Management
export async function listTrainings(token: string, staffId: number, page = 1, perPage = 20): Promise<TrainingCompletionResult> {
  try {
    const params = new URLSearchParams()
    params.set('page', page.toString())
    params.set('per_page', perPage.toString())
    return await fetchApi<TrainingCompletionResult>(`/staff/${staffId}/training?${params}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch training')
    }
    throw error
  }
}

export async function createTraining(token: string, staffId: number, data: Partial<Training>): Promise<Training> {
  try {
    return await fetchApi<Training>(`/staff/${staffId}/training`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create training record')
    }
    throw error
  }
}

export async function updateTraining(token: string, staffId: number, trainingId: number, data: Partial<Training>): Promise<Training> {
  try {
    return await fetchApi<Training>(`/staff/${staffId}/training/${trainingId}`, {
      method: 'PUT',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update training record')
    }
    throw error
  }
}

export async function deleteTraining(token: string, staffId: number, trainingId: number): Promise<void> {
  try {
    await fetchApi<void>(`/staff/${staffId}/training/${trainingId}`, {
      method: 'DELETE',
      token,
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete training record')
    }
    throw error
  }
}

// ==================== Bulk Operations Types ====================

export interface BulkBlockRequest {
  patron_ids: number[]
  blocked: boolean
  reason?: string
}

export interface BulkBlockResponse {
  success: boolean
  processed_count: number
  failed_ids: number[]
  message: string
}

export interface BulkWaiveFinesRequest {
  patron_ids: number[]
  reason?: string
}

export interface BulkWaiveFinesResponse {
  success: boolean
  patrons_processed: number
  fines_waived: number
  total_amount_waived: number
  failed_ids: number[]
  message: string
}

export interface BulkNotificationRequest {
  patron_ids: number[]
  subject: string
  message: string
  notification_type?: 'general' | 'reminder' | 'alert'
}

export interface BulkNotificationResponse {
  success: boolean
  sent_count: number
  failed_ids: number[]
  message: string
}

export interface PatronExportData {
  id: number
  first_name: string
  last_name: string
  email: string
  library_card: string | null
  phone: string | null
  address: string | null
  is_active: boolean
  created_at: string
  fines_balance: number
  current_checkouts: number
  current_holds: number
  total_checkouts: number
}

export interface PatronExportResponse {
  patrons: PatronExportData[]
  total_count: number
  exported_at: string
}

// ==================== Bulk Operations Functions ====================

export async function bulkBlockPatrons(token: string, data: BulkBlockRequest): Promise<BulkBlockResponse> {
  try {
    return await fetchApi<BulkBlockResponse>('/staff/patrons/bulk-block', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Bulk block operation failed')
    }
    throw error
  }
}

export async function bulkWaiveFines(token: string, data: BulkWaiveFinesRequest): Promise<BulkWaiveFinesResponse> {
  try {
    return await fetchApi<BulkWaiveFinesResponse>('/staff/patrons/bulk-waive-fines', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Bulk waive fines operation failed')
    }
    throw error
  }
}

export async function bulkSendNotification(token: string, data: BulkNotificationRequest): Promise<BulkNotificationResponse> {
  try {
    return await fetchApi<BulkNotificationResponse>('/staff/patrons/bulk-notify', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Bulk notification operation failed')
    }
    throw error
  }
}

export async function exportPatrons(
  token: string,
  options?: {
    patronIds?: number[]
    statusFilter?: 'active' | 'blocked' | 'all'
    format?: 'json' | 'csv'
  }
): Promise<PatronExportResponse | Blob> {
  const params = new URLSearchParams()
  if (options?.patronIds && options.patronIds.length > 0) {
    params.set('patron_ids', options.patronIds.join(','))
  }
  if (options?.statusFilter) {
    params.set('status_filter', options.statusFilter)
  }
  if (options?.format) {
    params.set('format', options.format)
  }

  const queryString = params.toString() ? `?${params.toString()}` : ''

  // For CSV format, handle as blob
  if (options?.format === 'csv') {
    const response = await fetch(`/api/v1/staff/patrons/export${queryString}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!response.ok) {
      throw new Error('Export failed')
    }
    return response.blob()
  }

  try {
    return await fetchApi<PatronExportResponse>(`/staff/patrons/export${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Export failed')
    }
    throw error
  }
}

// ==================== Fine Management Types ====================

export type FineType = 'overdue' | 'lost_item' | 'damaged_item' | 'other'
export type FineStatus = 'unpaid' | 'paid' | 'waived' | 'partial'
export type PaymentMethod = 'cash' | 'card' | 'check' | 'online' | 'other'
export type PaymentPlanFrequency = 'weekly' | 'biweekly' | 'monthly'
export type PaymentPlanStatus = 'active' | 'completed' | 'cancelled' | 'defaulted'

export interface Fine {
  id: number
  user_id: number
  checkout_id: number | null
  fine_type: FineType
  status: FineStatus
  amount: number
  amount_paid: number
  balance: number
  description: string | null
  notes: string | null
  created_at: string
  paid_at: string | null
  waived_at: string | null
  waived_by_id: number | null
  patron_name: string | null
  patron_email: string | null
  patron_library_card: string | null
}

export interface PaymentHistory {
  id: number
  fine_id: number
  user_id: number | null
  amount: number
  payment_method: PaymentMethod
  notes: string | null
  receipt_number: string | null
  processed_by_id: number | null
  processed_by_name: string | null
  created_at: string
}

export interface PaymentPlan {
  id: number
  user_id: number
  total_amount: number
  installment_amount: number
  frequency: PaymentPlanFrequency
  status: PaymentPlanStatus
  amount_paid: number
  remaining_balance: number
  payments_made: number
  total_payments_expected: number
  progress_percentage: number
  start_date: string
  next_payment_date: string | null
  completed_at: string | null
  reminder_enabled: boolean
  last_reminder_sent: string | null
  notes: string | null
  created_by_id: number | null
  created_by_name: string | null
  created_at: string
  updated_at: string | null
}

export interface FineHistoryResponse {
  patron_id: number
  patron_name: string
  fines: Fine[]
  payments: PaymentHistory[]
  total_count: number
  total_fines_amount: number
  total_paid_amount: number
  current_balance: number
}

export interface PartialPaymentRequest {
  amount: number
  payment_method: PaymentMethod
  notes?: string
}

export interface PartialPaymentResponse {
  fine: Fine
  payment: PaymentHistory
  receipt_number: string
}

export interface PaymentPlanCreate {
  total_amount: number
  installment_amount: number
  frequency: PaymentPlanFrequency
  reminder_enabled?: boolean
  notes?: string
}

export interface PaymentPlanUpdate {
  installment_amount?: number
  frequency?: PaymentPlanFrequency
  reminder_enabled?: boolean
  status?: PaymentPlanStatus
  notes?: string
}

export interface ReceiptData {
  receipt_number: string
  payment_date: string
  payment_amount: number
  payment_method: PaymentMethod
  patron_id: number
  patron_name: string
  patron_email: string | null
  patron_library_card: string | null
  fine_id: number
  fine_type: FineType
  fine_description: string | null
  original_fine_amount: number
  amount_paid_before: number
  amount_paid_now: number
  remaining_balance: number
  staff_id: number
  staff_name: string
  library_name: string
  library_address: string | null
  library_phone: string | null
}

export interface FineAnalyticsByType {
  fine_type: FineType
  count: number
  total_amount: number
  percentage: number
}

export interface FineAccumulationPoint {
  date: string
  amount: number
  count: number
}

export interface PatronFinePatterns {
  frequent_late_returns: boolean
  average_days_overdue: number | null
  most_common_fine_type: FineType | null
  total_lifetime_fines: number
  total_lifetime_paid: number
  average_fine_amount: number | null
}

export interface FineAnalyticsResponse {
  patron_id: number
  patron_name: string
  current_balance: number
  total_fines_count: number
  unpaid_fines_count: number
  breakdown_by_type: FineAnalyticsByType[]
  accumulation_history: FineAccumulationPoint[]
  patterns: PatronFinePatterns
  average_patron_balance: number
  comparison_to_average: 'above' | 'below' | 'average'
}

export interface PaymentHistoryListResponse {
  payments: PaymentHistory[]
  total_count: number
  total_amount: number
}

// ==================== Fine Management Functions ====================

export async function getPatronFineHistory(token: string, patronId: number): Promise<FineHistoryResponse> {
  try {
    return await fetchApi<FineHistoryResponse>(`/staff/patrons/${patronId}/fines/history`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch fine history')
    }
    throw error
  }
}

export async function makePartialPayment(
  token: string,
  fineId: number,
  data: PartialPaymentRequest
): Promise<PartialPaymentResponse> {
  try {
    return await fetchApi<PartialPaymentResponse>(`/staff/fines/${fineId}/partial-payment`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to process payment')
    }
    throw error
  }
}

export async function createPaymentPlan(
  token: string,
  patronId: number,
  data: PaymentPlanCreate
): Promise<PaymentPlan> {
  try {
    return await fetchApi<PaymentPlan>(`/staff/patrons/${patronId}/payment-plan`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create payment plan')
    }
    throw error
  }
}

export async function getPaymentPlan(token: string, patronId: number): Promise<PaymentPlan | null> {
  try {
    return await fetchApi<PaymentPlan | null>(`/staff/patrons/${patronId}/payment-plan`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      // 404 means no active plan, return null
      if (error.status === 404) return null
      throw new Error(error.detail || 'Failed to fetch payment plan')
    }
    throw error
  }
}

export async function updatePaymentPlan(
  token: string,
  patronId: number,
  data: PaymentPlanUpdate
): Promise<PaymentPlan> {
  try {
    return await fetchApi<PaymentPlan>(`/staff/patrons/${patronId}/payment-plan`, {
      method: 'PUT',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update payment plan')
    }
    throw error
  }
}

export async function recordPaymentPlanPayment(
  token: string,
  patronId: number,
  data: PartialPaymentRequest
): Promise<PaymentPlan> {
  try {
    return await fetchApi<PaymentPlan>(`/staff/patrons/${patronId}/payment-plan/payment`, {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to record payment')
    }
    throw error
  }
}

export async function getReceipt(token: string, fineId: number, paymentId?: number): Promise<ReceiptData> {
  try {
    const params = paymentId ? `?payment_id=${paymentId}` : ''
    return await fetchApi<ReceiptData>(`/staff/fines/${fineId}/receipt${params}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to generate receipt')
    }
    throw error
  }
}

export async function getPatronFineAnalytics(token: string, patronId: number): Promise<FineAnalyticsResponse> {
  try {
    return await fetchApi<FineAnalyticsResponse>(`/staff/patrons/${patronId}/fines/analytics`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch fine analytics')
    }
    throw error
  }
}

export async function getPatronPayments(
  token: string,
  patronId: number,
  limit = 50,
  offset = 0
): Promise<PaymentHistoryListResponse> {
  try {
    return await fetchApi<PaymentHistoryListResponse>(
      `/staff/patrons/${patronId}/payments?limit=${limit}&offset=${offset}`,
      { token }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch payment history')
    }
    throw error
  }
}

// ==================== Patron Account Management Types ====================

export interface PasswordResetRequest {
  send_email?: boolean
  generate_temp_code?: boolean
}

export interface PasswordResetResponse {
  message: string
  email_sent: boolean
  temp_code?: string
  last_password_change?: string
}

export interface PasswordInfo {
  patron_id: number
  last_password_change: string
  password_change_count: number
  has_pending_reset: boolean
}

export interface DuplicatePatron {
  id: number
  email: string
  first_name: string
  last_name: string
  phone?: string
  library_card?: string
  created_at: string
  is_active: boolean
  match_type: string
  match_score: number
  total_checkouts: number
  total_holds: number
  fines_balance: number
}

export interface DuplicateSearchResponse {
  patron_id: number
  duplicates: DuplicatePatron[]
  search_criteria: {
    email: string
    name: string
    phone?: string
  }
}

export interface MergeRequest {
  primary_patron_id: number
  secondary_patron_id: number
  merge_checkouts?: boolean
  merge_holds?: boolean
  merge_fines?: boolean
  merge_history?: boolean
}

export interface MergePreview {
  primary_patron: {
    id: number
    email: string
    name: string
    library_card?: string
    created_at: string
  }
  secondary_patron: {
    id: number
    email: string
    name: string
    library_card?: string
    created_at: string
  }
  checkouts_to_transfer: number
  holds_to_transfer: number
  fines_to_transfer: number
  history_records_to_transfer: number
}

export interface MergeResponse {
  message: string
  merged_patron_id: number
  deleted_patron_id: number
  checkouts_transferred: number
  holds_transferred: number
  fines_transferred: number
  history_transferred: number
}

export interface LibraryCardData {
  patron_id: number
  patron_name: string
  library_card_number: string
  barcode_value: string
  library_name: string
  library_logo_url?: string
  expiration_date?: string
  card_type: 'standard' | 'youth' | 'senior'
  issue_date: string
  patron_photo_url?: string
}

export interface CardPrintedRequest {
  card_type?: string
  is_replacement?: boolean
  reason?: string
}

export interface CardPrintHistory {
  id: number
  printed_at: string
  card_type: string
  is_replacement: boolean
  reason?: string
  printed_by_id: number
  printed_by_name: string
}

export interface CardPrintedResponse {
  message: string
  print_count: number
  print_history: CardPrintHistory[]
}

export interface AccountSettings {
  patron_id: number
  notification_email: boolean
  notification_sms: boolean
  notification_hold_ready: boolean
  notification_due_reminder: boolean
  notification_overdue: boolean
  checkout_limit: number
  hold_limit: number
  saved_searches_count: number
  reading_lists_count: number
}

export interface AccountSettingsUpdate {
  notification_email?: boolean
  notification_sms?: boolean
  notification_hold_ready?: boolean
  notification_due_reminder?: boolean
  notification_overdue?: boolean
  checkout_limit?: number
  hold_limit?: number
}

// ==================== Patron Account Management Functions ====================

// Password Reset
export async function resetPatronPassword(token: string, patronId: number, options: PasswordResetRequest = {}): Promise<PasswordResetResponse> {
  try {
    return await fetchApi<PasswordResetResponse>(`/staff/patrons/${patronId}/reset-password`, {
      method: 'POST',
      token,
      body: options,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to reset password')
    }
    throw error
  }
}

export async function getPatronPasswordInfo(token: string, patronId: number): Promise<PasswordInfo> {
  try {
    return await fetchApi<PasswordInfo>(`/staff/patrons/${patronId}/password-info`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to get password info')
    }
    throw error
  }
}

// Duplicate Detection
export async function findDuplicatePatrons(token: string, patronId: number): Promise<DuplicateSearchResponse> {
  try {
    return await fetchApi<DuplicateSearchResponse>(`/staff/patrons/${patronId}/duplicates`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to find duplicates')
    }
    throw error
  }
}

export async function previewPatronMerge(token: string, request: MergeRequest): Promise<MergePreview> {
  try {
    return await fetchApi<MergePreview>('/staff/patrons/merge/preview', {
      method: 'POST',
      token,
      body: request,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to preview merge')
    }
    throw error
  }
}

export async function mergePatronRecords(token: string, request: MergeRequest): Promise<MergeResponse> {
  try {
    return await fetchApi<MergeResponse>('/staff/patrons/merge', {
      method: 'POST',
      token,
      body: request,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to merge patrons')
    }
    throw error
  }
}

// Library Card
export async function getLibraryCardData(token: string, patronId: number, cardType: string = 'standard'): Promise<LibraryCardData> {
  try {
    return await fetchApi<LibraryCardData>(`/staff/patrons/${patronId}/card?card_type=${cardType}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to get card data')
    }
    throw error
  }
}

export async function logCardPrinted(token: string, patronId: number, request: CardPrintedRequest = {}): Promise<CardPrintedResponse> {
  try {
    return await fetchApi<CardPrintedResponse>(`/staff/patrons/${patronId}/card-printed`, {
      method: 'POST',
      token,
      body: request,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to log card print')
    }
    throw error
  }
}

// Account Settings
export async function getPatronAccountSettings(token: string, patronId: number): Promise<AccountSettings> {
  try {
    return await fetchApi<AccountSettings>(`/staff/patrons/${patronId}/settings`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to get account settings')
    }
    throw error
  }
}

export async function updatePatronAccountSettings(token: string, patronId: number, settings: AccountSettingsUpdate): Promise<AccountSettings> {
  try {
    return await fetchApi<AccountSettings>(`/staff/patrons/${patronId}/settings`, {
      method: 'PUT',
      token,
      body: settings,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update account settings')
    }
    throw error
  }
}

// ==================== Merge History Types ====================

export interface MergeAuditLog {
  id: number
  merged_at: string
  merged_by_id?: number
  merged_by_name?: string
  primary_patron_id?: number
  secondary_patron_id: number
  deleted_patron_email?: string
  deleted_patron_name?: string
  checkouts_transferred: number
  holds_transferred: number
  fines_transferred: number
  reading_lists_transferred: number
  favorites_transferred: number
  total_items_transferred: number
  has_archived_data: boolean
}

export interface MergeHistoryResponse {
  patron_id: number
  as_primary: MergeAuditLog[]
  as_secondary: MergeAuditLog[]
  total_merges: number
}

export interface MergeAuditDetails {
  id: number
  merged_at: string
  merged_by?: {
    id: number
    name: string
    email: string
  }
  primary_patron?: {
    id: number
    name: string
    email: string
    library_card?: string
  }
  primary_patron_id?: number
  secondary_patron_id: number
  data_transferred: {
    checkouts: Array<{ id: number; item_id: number; status?: string }>
    holds: Array<{ id: number; item_id: number; status?: string }>
    fines: Array<{ id: number; amount: string; status?: string }>
    reading_lists: Array<{ id: number; name: string }>
    favorites: Array<{ id: number; catalog_item_id: number }>
  }
  data_archived: {
    user: {
      id: number
      email: string
      first_name: string
      last_name: string
      phone?: string
      address?: string
      library_card?: string
    }
    checkouts: Array<{ id: number; item_id: number; status?: string }>
    holds: Array<{ id: number; item_id: number; status?: string }>
    fines: Array<{ id: number; amount: string; status?: string }>
    reading_lists: Array<{ id: number; name: string }>
    favorites: Array<{ id: number; catalog_item_id: number }>
  }
  checkouts_transferred: number
  holds_transferred: number
  fines_transferred: number
  reading_lists_transferred: number
  favorites_transferred: number
  total_items_transferred: number
  notes?: string
  ip_address?: string
  created_at: string
}

// ==================== Merge History Functions ====================

export async function getPatronMergeHistory(token: string, patronId: number): Promise<MergeHistoryResponse> {
  try {
    return await fetchApi<MergeHistoryResponse>(`/staff/patrons/${patronId}/merge-history`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch merge history')
    }
    throw error
  }
}

export async function getMergeAuditDetails(token: string, auditId: number): Promise<MergeAuditDetails> {
  try {
    return await fetchApi<MergeAuditDetails>(`/staff/patrons/merge-audit/${auditId}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch merge audit details')
    }
    throw error
  }
}

// ==================== Deceased/Estate Management Types ====================

export interface MarkDeceasedRequest {
  date_of_death?: string
  estate_contact_name?: string
  estate_contact_email?: string
  estate_contact_phone?: string
  notes?: string
}

export interface DeceasedPatronResponse {
  message: string
  patron_id: number
  patron_name: string
  date_of_death?: string
  outstanding_checkouts: number
  outstanding_holds: number
  outstanding_fines_amount: number
  estate_followup_required: boolean
  estate_contact_name?: string
  estate_contact_email?: string
  notification_sent: boolean
}

export interface EstateOutstandingItem {
  checkout_id: number
  item_id: number
  title: string
  author?: string
  barcode?: string
  checked_out_at?: string
  due_date?: string
  status: string
}

export interface EstateFine {
  fine_id: number
  type: string
  amount: number
  amount_paid: number
  amount_due: number
  description?: string
  created_at?: string
}

export interface EstateOutstandingResponse {
  patron_id: number
  patron_name: string
  date_of_death?: string
  estate_contact_name?: string
  estate_contact_email?: string
  estate_contact_phone?: string
  checkouts: EstateOutstandingItem[]
  fines: EstateFine[]
  total_fines_amount: number
  notes?: string
}

export interface EstateContactUpdate {
  estate_contact_name?: string
  estate_contact_email?: string
  estate_contact_phone?: string
  notes?: string
}

export interface EstateResolvedResponse {
  message: string
  patron_id: number
  estate_followup_required: boolean
}

// ==================== Deceased/Estate Management Functions ====================

export async function markPatronDeceased(
  token: string,
  patronId: number,
  request: MarkDeceasedRequest
): Promise<DeceasedPatronResponse> {
  try {
    return await fetchApi<DeceasedPatronResponse>(`/staff/patrons/${patronId}/mark-deceased`, {
      method: 'POST',
      token,
      body: request,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to mark patron as deceased')
    }
    throw error
  }
}

export async function getEstateOutstanding(token: string, patronId: number): Promise<EstateOutstandingResponse> {
  try {
    return await fetchApi<EstateOutstandingResponse>(`/staff/patrons/${patronId}/estate-outstanding`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch estate outstanding items')
    }
    throw error
  }
}

export async function updateEstateContact(
  token: string,
  patronId: number,
  contact: EstateContactUpdate
): Promise<{ message: string; patron_id: number; estate_contact_name?: string; estate_contact_email?: string; estate_contact_phone?: string }> {
  try {
    const params = new URLSearchParams()
    if (contact.estate_contact_name) params.set('estate_contact_name', contact.estate_contact_name)
    if (contact.estate_contact_email) params.set('estate_contact_email', contact.estate_contact_email)
    if (contact.estate_contact_phone) params.set('estate_contact_phone', contact.estate_contact_phone)
    if (contact.notes) params.set('notes', contact.notes)

    return await fetchApi(`/staff/patrons/${patronId}/estate-contact?${params.toString()}`, {
      method: 'PUT',
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update estate contact')
    }
    throw error
  }
}

export async function markEstateResolved(
  token: string,
  patronId: number,
  resolutionNotes?: string
): Promise<EstateResolvedResponse> {
  try {
    const params = resolutionNotes ? `?resolution_notes=${encodeURIComponent(resolutionNotes)}` : ''
    return await fetchApi<EstateResolvedResponse>(`/staff/patrons/${patronId}/estate-resolved${params}`, {
      method: 'POST',
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to mark estate as resolved')
    }
    throw error
  }
}

// ==================== Patron Activity Timeline Types ====================

export type PatronActivityType =
  | 'checkout'
  | 'return'
  | 'renewal'
  | 'fine_created'
  | 'fine_paid'
  | 'fine_waived'
  | 'hold_placed'
  | 'hold_fulfilled'
  | 'hold_cancelled'
  | 'hold_expired'
  | 'account_blocked'
  | 'account_unblocked'
  | 'account_created'
  | 'profile_updated'

export interface PatronActivity {
  id: number
  patron_id: number
  staff_id: number | null
  staff_name: string | null
  activity_type: PatronActivityType
  description: string
  item_id: number | null
  item_title: string | null
  item_author: string | null
  fine_id: number | null
  fine_amount: string | null
  checkout_id: number | null
  hold_id: number | null
  metadata: string | null
  created_at: string
}

export interface PatronActivityListResponse {
  activities: PatronActivity[]
  total: number
  page: number
  per_page: number
  has_more: boolean
}

// ==================== Patron Photo Types ====================

export interface PatronPhotoUpload {
  photo_data: string
  content_type: string
}

export interface PatronPhotoResponse {
  photo_url: string
  message: string
}

// ==================== Quick Circulation Types ====================

export interface QuickCheckoutRequest {
  barcode: string
}

export interface QuickCheckoutResponse {
  checkout: PatronCheckout
  message: string
}

export interface RenewAllResponse {
  renewed_count: number
  failed_count: number
  renewals: PatronCheckout[]
  failures: Array<{
    item_id: number
    item_title: string
    reason: string
  }>
  message: string
}

export interface ReturnAllResponse {
  returned_count: number
  returns: PatronCheckout[]
  message: string
}

export interface PlaceHoldForPatronRequest {
  item_id: number
}

export interface PlaceHoldForPatronResponse {
  hold: Hold
  message: string
}

// ==================== Enhanced Patron Profile Types ====================

export interface EnhancedPatronProfile extends Patron {
  emergency_contact_name?: string
  emergency_contact_phone?: string
  preferred_contact_method?: 'email' | 'phone' | 'mail'
  language_preference?: string
  accessibility_needs?: string
  patron_type?: 'adult' | 'teen' | 'child'
  custom_fields?: string
  photo_url?: string
  date_of_birth?: string
}

export interface PatronProfileUpdate {
  first_name?: string
  last_name?: string
  phone?: string
  address?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  preferred_contact_method?: 'email' | 'phone' | 'mail'
  language_preference?: string
  accessibility_needs?: string
  patron_type?: 'adult' | 'teen' | 'child'
  custom_fields?: string
  date_of_birth?: string
}

// ==================== Patron Activity Timeline Functions ====================

export async function getPatronActivity(
  token: string,
  patronId: number,
  options?: {
    activityType?: PatronActivityType
    page?: number
    perPage?: number
  }
): Promise<PatronActivityListResponse> {
  try {
    const params = new URLSearchParams()
    if (options?.activityType) params.set('activity_type', options.activityType)
    if (options?.page) params.set('page', options.page.toString())
    if (options?.perPage) params.set('per_page', options.perPage.toString())
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<PatronActivityListResponse>(`/staff/patrons/${patronId}/activity${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch patron activity')
    }
    throw error
  }
}

// ==================== Patron Photo Functions ====================

export async function uploadPatronPhoto(
  token: string,
  patronId: number,
  photoData: string,
  contentType: string = 'image/jpeg'
): Promise<PatronPhotoResponse> {
  try {
    return await fetchApi<PatronPhotoResponse>(`/staff/patrons/${patronId}/photo`, {
      method: 'POST',
      token,
      body: { photo_data: photoData, content_type: contentType },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to upload photo')
    }
    throw error
  }
}

export async function deletePatronPhoto(token: string, patronId: number): Promise<void> {
  try {
    await fetchApi<void>(`/staff/patrons/${patronId}/photo`, {
      method: 'DELETE',
      token,
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete photo')
    }
    throw error
  }
}

// ==================== Quick Circulation Functions ====================

export async function quickCheckoutForPatron(
  token: string,
  patronId: number,
  barcode: string
): Promise<QuickCheckoutResponse> {
  try {
    return await fetchApi<QuickCheckoutResponse>(`/staff/patrons/${patronId}/quick-checkout`, {
      method: 'POST',
      token,
      body: { barcode },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Checkout failed')
    }
    throw error
  }
}

export async function renewAllEligible(token: string, patronId: number): Promise<RenewAllResponse> {
  try {
    return await fetchApi<RenewAllResponse>(`/staff/patrons/${patronId}/renew-all`, {
      method: 'POST',
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Renew all failed')
    }
    throw error
  }
}

export async function returnAllItems(token: string, patronId: number): Promise<ReturnAllResponse> {
  try {
    return await fetchApi<ReturnAllResponse>(`/staff/patrons/${patronId}/return-all`, {
      method: 'POST',
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Return all failed')
    }
    throw error
  }
}

export async function placeHoldForPatron(
  token: string,
  patronId: number,
  itemId: number
): Promise<PlaceHoldForPatronResponse> {
  try {
    return await fetchApi<PlaceHoldForPatronResponse>(`/staff/patrons/${patronId}/place-hold`, {
      method: 'POST',
      token,
      body: { item_id: itemId },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to place hold')
    }
    throw error
  }
}

// ==================== Enhanced Patron Profile Functions ====================

export async function updatePatronProfile(
  token: string,
  patronId: number,
  data: PatronProfileUpdate
): Promise<EnhancedPatronProfile> {
  try {
    return await fetchApi<EnhancedPatronProfile>(`/staff/patrons/${patronId}`, {
      method: 'PUT',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update profile')
    }
    throw error
  }
}

// ==================== Lost & Damaged Items Types ====================

export type LostItemStatus = 'reported' | 'confirmed' | 'charged' | 'found' | 'written_off'
export type LostItemType = 'lost_by_patron' | 'lost_in_transit' | 'missing_inventory' | 'claims_returned'
export type DamagedItemStatus = 'reported' | 'assessing' | 'in_mending' | 'repaired' | 'withdrawn'
export type DamageSeverity = 'minor' | 'moderate' | 'severe' | 'destroyed'
export type ClaimDisputeStatus = 'filed' | 'under_review' | 'searching' | 'resolved_approved' | 'resolved_denied' | 'resolved_found'

export interface ReplacementCostBreakdown {
  item_price: number
  processing_fee: number
  total: number
  source: string
}

export interface DamageAssessment {
  is_repairable: boolean
  severity: string
  estimated_repair_cost: number | null
  recommended_action: string
  patron_charge_amount: number | null
  charge_percentage: number | null
}

export interface LostItemRecord {
  id: number
  item_copy_id: number
  checkout_id: number | null
  catalog_item_id: number
  patron_id: number | null
  status: LostItemStatus
  lost_type: LostItemType
  item_price: number
  processing_fee: number
  replacement_cost: number
  credit_amount: number | null
  days_overdue_at_loss: number | null
  report_notes: string | null
  resolution_notes: string | null
  reported_at: string
  confirmed_at: string | null
  charged_at: string | null
  found_at: string | null
  written_off_at: string | null
  last_known_location: string | null
  patron_name: string | null
  item_title: string | null
  fine_amount: number | null
  fine_status: string | null
}

export interface DamagedItemRecord {
  id: number
  item_copy_id: number
  checkout_id: number | null
  catalog_item_id: number
  patron_id: number | null
  status: DamagedItemStatus
  severity: DamageSeverity
  damage_types: string[]
  damage_description: string
  photo_urls: string[] | null
  assessment_notes: string | null
  is_patron_responsible: boolean
  estimated_repair_cost: number | null
  actual_repair_cost: number | null
  replacement_cost: number | null
  charge_amount: number | null
  repair_priority: number | null
  repair_notes: string | null
  reported_at: string
  assessed_at: string | null
  resolved_at: string | null
  patron_name: string | null
  item_title: string | null
  fine_status: string | null
}

export interface MendingQueueEntry {
  id: number
  damaged_item_record_id: number
  item_copy_id: number
  priority: number
  queue_position: number
  repair_type: string | null
  repair_instructions: string | null
  materials_needed: string | null
  estimated_time_hours: number | null
  estimated_cost: number | null
  actual_cost: number | null
  is_in_progress: boolean
  is_completed: boolean
  added_at: string
  started_at: string | null
  completed_at: string | null
  notes: string | null
  completion_notes: string | null
  item_title: string | null
  assigned_to_name: string | null
}

export interface ClaimsReturnedDispute {
  id: number
  lost_item_record_id: number | null
  item_copy_id: number
  checkout_id: number
  patron_id: number
  status: ClaimDisputeStatus
  patron_statement: string
  claimed_return_date: string | null
  claimed_return_location: string | null
  investigation_notes: string | null
  search_locations: string[] | null
  resolution: string | null
  resolution_reason: string | null
  credit_amount: number | null
  patron_previous_claims_count: number
  filed_at: string
  reviewed_at: string | null
  resolved_at: string | null
  patron_name: string | null
  item_title: string | null
  reviewer_name: string | null
}

export interface PatronClaimsHistory {
  patron_id: number
  total_claims: number
  claims_this_year: number
  approved_claims: number
  denied_claims: number
  pending_claims: number
  items_later_found: number
  is_at_risk: boolean
  max_claims_allowed: number
}

// List response types
export interface LostItemListResponse {
  items: LostItemRecord[]
  total: number
  limit: number
  offset: number
}

export interface DamagedItemListResponse {
  items: DamagedItemRecord[]
  total: number
  limit: number
  offset: number
}

export interface MendingQueueListResponse {
  items: MendingQueueEntry[]
  total: number
  limit: number
  offset: number
}

export interface ClaimsListResponse {
  items: ClaimsReturnedDispute[]
  total: number
  limit: number
  offset: number
}

// Workflow response types
export interface LostItemWorkflowResponse {
  success: boolean
  message: string
  lost_item_record: LostItemRecord | null
  replacement_cost: ReplacementCostBreakdown | null
  fine_id: number | null
  notification_sent: boolean
}

export interface FoundItemResponse {
  success: boolean
  message: string
  lost_item_record: LostItemRecord | null
  credit_amount: number | null
  item_restored: boolean
  notification_sent: boolean
}

export interface DamagedItemWorkflowResponse {
  success: boolean
  message: string
  damaged_item_record: DamagedItemRecord | null
  assessment: DamageAssessment | null
  fine_id: number | null
  mending_entry_id: number | null
  notification_sent: boolean
}

export interface RepairCompletionResponse {
  success: boolean
  message: string
  damaged_item_record: DamagedItemRecord | null
  item_restored: boolean
  actual_cost: number | null
}

export interface ClaimsReturnedWorkflowResponse {
  success: boolean
  message: string
  dispute: ClaimsReturnedDispute | null
  notification_sent: boolean
}

export interface ClaimResolutionResponse {
  success: boolean
  message: string
  dispute: ClaimsReturnedDispute | null
  credit_amount: number | null
  item_found: boolean
  notification_sent: boolean
}

// Reports types
export interface FinancialSummaryReport {
  total_charges: number
  total_collected: number
  total_outstanding: number
  total_waived: number
  total_credits: number
  collection_rate: number
  period_start: string | null
  period_end: string | null
}

export interface ChargesByTypeReport {
  lost_item_charges: number
  damaged_item_charges: number
  processing_fees: number
  total: number
}

export interface InventorySummaryReport {
  total_lost: number
  lost_by_patron: number
  lost_in_transit: number
  claims_returned: number
  total_damaged: number
  damaged_repairable: number
  damaged_withdrawn: number
  in_mending: number
  items_found: number
  period_start: string | null
  period_end: string | null
}

export interface LostByCategoryReport {
  item_type: string
  count: number
  total_value: number
  percentage_of_total: number
}

export interface LostByLocationReport {
  location: string
  count: number
  total_value: number
  percentage_of_total: number
}

export interface TrendDataReport {
  period: string
  lost_count: number
  damaged_count: number
  charges: number
  credits: number
  net: number
}

export interface PatronRiskReport {
  patron_id: number
  patron_name: string
  patron_email: string
  lost_item_count: number
  damaged_item_count: number
  claims_returned_count: number
  total_charges: number
  outstanding_balance: number
  risk_score: number
}

// Bulk operation types
export interface BulkWriteOffRequest {
  lost_record_ids: number[]
  notes?: string
}

export interface BulkWriteOffResponse {
  success_count: number
  failure_count: number
  results: Array<{ record_id: number; success: boolean; message: string }>
}

export interface BulkMendingAssignRequest {
  mending_entry_ids: number[]
  assigned_to_id: number
  priority?: number
}

export interface BulkMendingAssignResponse {
  success_count: number
  failure_count: number
  results: Array<{ entry_id: number; success: boolean; message: string }>
}

export interface BulkMarkLostRequest {
  checkout_ids: number[]
  lost_type: string
  notes?: string
  send_notifications: boolean
}

export interface BulkMarkLostResponse {
  success_count: number
  failure_count: number
  total_charges: number
  notifications_sent: number
  results: Array<{ checkout_id: number; success: boolean; message: string; charge_amount?: string }>
}

// ==================== Lost Items API Functions ====================

export async function markItemLost(
  token: string,
  data: {
    checkout_id: number
    lost_type: string
    report_notes?: string
    custom_replacement_cost?: number
    send_notification?: boolean
  }
): Promise<LostItemWorkflowResponse> {
  try {
    return await fetchApi<LostItemWorkflowResponse>('/staff/lost-damaged/lost-items/mark', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to mark item as lost')
    }
    throw error
  }
}

export async function processFoundItem(
  token: string,
  data: {
    lost_record_id: number
    found_condition: string
    resolution_notes?: string
    send_notification?: boolean
  }
): Promise<FoundItemResponse> {
  try {
    return await fetchApi<FoundItemResponse>('/staff/lost-damaged/lost-items/found', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to process found item')
    }
    throw error
  }
}

export async function writeOffLostItem(
  token: string,
  recordId: number,
  notes?: string
): Promise<LostItemWorkflowResponse> {
  try {
    const params = notes ? `?notes=${encodeURIComponent(notes)}` : ''
    return await fetchApi<LostItemWorkflowResponse>(`/staff/lost-damaged/lost-items/${recordId}/write-off${params}`, {
      method: 'POST',
      token,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to write off lost item')
    }
    throw error
  }
}

export async function listLostItems(
  token: string,
  filters?: {
    status?: string
    lost_type?: string
    patron_id?: number
    days_ago?: number
    limit?: number
    offset?: number
  }
): Promise<LostItemListResponse> {
  try {
    const params = new URLSearchParams()
    if (filters?.status) params.set('status', filters.status)
    if (filters?.lost_type) params.set('lost_type', filters.lost_type)
    if (filters?.patron_id) params.set('patron_id', filters.patron_id.toString())
    if (filters?.days_ago) params.set('days_ago', filters.days_ago.toString())
    if (filters?.limit) params.set('limit', filters.limit.toString())
    if (filters?.offset) params.set('offset', filters.offset.toString())
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<LostItemListResponse>(`/staff/lost-damaged/lost-items${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch lost items')
    }
    throw error
  }
}

export async function autoConvertOverdueToLost(
  token: string,
  data: {
    threshold_days: number
    dry_run?: boolean
  }
): Promise<{ processed_count: number; dry_run: boolean; results: LostItemWorkflowResponse[] }> {
  try {
    return await fetchApi<{ processed_count: number; dry_run: boolean; results: LostItemWorkflowResponse[] }>(
      '/staff/lost-damaged/lost-items/auto-convert',
      {
        method: 'POST',
        token,
        body: data,
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to auto-convert overdue items')
    }
    throw error
  }
}

// ==================== Damaged Items API Functions ====================

export async function reportDamage(
  token: string,
  data: {
    item_copy_id: number
    damage_types: string[]
    damage_description: string
    severity: string
    checkout_id?: number
    patron_id?: number
    is_patron_responsible?: boolean
    photo_urls?: string[]
    send_notification?: boolean
  }
): Promise<DamagedItemWorkflowResponse> {
  try {
    return await fetchApi<DamagedItemWorkflowResponse>('/staff/lost-damaged/damaged-items/report', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to report damage')
    }
    throw error
  }
}

export async function completeAssessment(
  token: string,
  data: {
    damage_record_id: number
    is_repairable: boolean
    charge_patron?: boolean
    charge_amount?: number
    assessment_notes?: string
    patron_responsibility_reason?: string
    send_notification?: boolean
  }
): Promise<DamagedItemWorkflowResponse> {
  try {
    return await fetchApi<DamagedItemWorkflowResponse>('/staff/lost-damaged/damaged-items/assess', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to complete assessment')
    }
    throw error
  }
}

export async function sendToMending(
  token: string,
  data: {
    damage_record_id: number
    priority?: number
    repair_type?: string
    repair_instructions?: string
    materials_needed?: string
    estimated_time_hours?: number
    estimated_cost?: number
    assigned_to_id?: number
  }
): Promise<DamagedItemWorkflowResponse> {
  try {
    return await fetchApi<DamagedItemWorkflowResponse>('/staff/lost-damaged/damaged-items/mending', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to send to mending')
    }
    throw error
  }
}

export async function completeRepair(
  token: string,
  data: {
    mending_entry_id: number
    actual_cost?: number
    completion_notes?: string
    new_condition: string
  }
): Promise<RepairCompletionResponse> {
  try {
    return await fetchApi<RepairCompletionResponse>('/staff/lost-damaged/damaged-items/repair-complete', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to complete repair')
    }
    throw error
  }
}

export async function withdrawDamagedItem(
  token: string,
  data: {
    damage_record_id: number
    withdrawal_reason: string
    charge_patron?: boolean
    charge_amount?: number
    send_notification?: boolean
  }
): Promise<DamagedItemWorkflowResponse> {
  try {
    return await fetchApi<DamagedItemWorkflowResponse>('/staff/lost-damaged/damaged-items/withdraw', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to withdraw damaged item')
    }
    throw error
  }
}

export async function listDamagedItems(
  token: string,
  filters?: {
    status?: string
    severity?: string
    patron_id?: number
    is_patron_responsible?: boolean
    days_ago?: number
    limit?: number
    offset?: number
  }
): Promise<DamagedItemListResponse> {
  try {
    const params = new URLSearchParams()
    if (filters?.status) params.set('status', filters.status)
    if (filters?.severity) params.set('severity', filters.severity)
    if (filters?.patron_id) params.set('patron_id', filters.patron_id.toString())
    if (filters?.is_patron_responsible !== undefined) params.set('is_patron_responsible', filters.is_patron_responsible.toString())
    if (filters?.days_ago) params.set('days_ago', filters.days_ago.toString())
    if (filters?.limit) params.set('limit', filters.limit.toString())
    if (filters?.offset) params.set('offset', filters.offset.toString())
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<DamagedItemListResponse>(`/staff/lost-damaged/damaged-items${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch damaged items')
    }
    throw error
  }
}

export async function listMendingQueue(
  token: string,
  filters?: {
    include_completed?: boolean
    assigned_to_id?: number
    priority?: number
    limit?: number
    offset?: number
  }
): Promise<MendingQueueListResponse> {
  try {
    const params = new URLSearchParams()
    if (filters?.include_completed !== undefined) params.set('include_completed', filters.include_completed.toString())
    if (filters?.assigned_to_id) params.set('assigned_to_id', filters.assigned_to_id.toString())
    if (filters?.priority) params.set('priority', filters.priority.toString())
    if (filters?.limit) params.set('limit', filters.limit.toString())
    if (filters?.offset) params.set('offset', filters.offset.toString())
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<MendingQueueListResponse>(`/staff/lost-damaged/mending-queue${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch mending queue')
    }
    throw error
  }
}

// ==================== Claims Returned API Functions ====================

export async function fileClaim(
  token: string,
  data: {
    checkout_id: number
    patron_statement: string
    claimed_return_date?: string
    claimed_return_location?: string
    send_notification?: boolean
  }
): Promise<ClaimsReturnedWorkflowResponse> {
  try {
    return await fetchApi<ClaimsReturnedWorkflowResponse>('/staff/lost-damaged/claims-returned/file', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to file claim')
    }
    throw error
  }
}

export async function startClaimReview(
  token: string,
  data: {
    dispute_id: number
    initial_notes?: string
  }
): Promise<ClaimsReturnedWorkflowResponse> {
  try {
    return await fetchApi<ClaimsReturnedWorkflowResponse>('/staff/lost-damaged/claims-returned/start-review', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to start review')
    }
    throw error
  }
}

export async function startClaimSearch(
  token: string,
  data: {
    dispute_id: number
    search_locations?: string[]
    search_notes?: string
  }
): Promise<ClaimsReturnedWorkflowResponse> {
  try {
    return await fetchApi<ClaimsReturnedWorkflowResponse>('/staff/lost-damaged/claims-returned/start-search', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to start search')
    }
    throw error
  }
}

export async function resolveClaim(
  token: string,
  data: {
    dispute_id: number
    approved: boolean
    resolution_reason: string
    item_found?: boolean
    credit_amount?: number
    send_notification?: boolean
  }
): Promise<ClaimResolutionResponse> {
  try {
    return await fetchApi<ClaimResolutionResponse>('/staff/lost-damaged/claims-returned/resolve', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to resolve claim')
    }
    throw error
  }
}

export async function listClaims(
  token: string,
  filters?: {
    status?: string
    patron_id?: number
    days_ago?: number
    unresolved_only?: boolean
    limit?: number
    offset?: number
  }
): Promise<ClaimsListResponse> {
  try {
    const params = new URLSearchParams()
    if (filters?.status) params.set('status', filters.status)
    if (filters?.patron_id) params.set('patron_id', filters.patron_id.toString())
    if (filters?.days_ago) params.set('days_ago', filters.days_ago.toString())
    if (filters?.unresolved_only !== undefined) params.set('unresolved_only', filters.unresolved_only.toString())
    if (filters?.limit) params.set('limit', filters.limit.toString())
    if (filters?.offset) params.set('offset', filters.offset.toString())
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<ClaimsListResponse>(`/staff/lost-damaged/claims-returned${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch claims')
    }
    throw error
  }
}

export async function getPatronClaimsHistory(token: string, patronId: number): Promise<PatronClaimsHistory> {
  try {
    return await fetchApi<PatronClaimsHistory>(`/staff/lost-damaged/claims-returned/patron/${patronId}/history`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch patron claims history')
    }
    throw error
  }
}

export async function getOverdueDisputes(token: string): Promise<{ count: number; items: ClaimsReturnedDispute[] }> {
  try {
    return await fetchApi<{ count: number; items: ClaimsReturnedDispute[] }>('/staff/lost-damaged/claims-returned/overdue', { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch overdue disputes')
    }
    throw error
  }
}

// ==================== Reports API Functions ====================

export async function getFinancialSummary(
  token: string,
  filters?: {
    start_date?: string
    end_date?: string
    location?: string
  }
): Promise<FinancialSummaryReport> {
  try {
    const params = new URLSearchParams()
    if (filters?.start_date) params.set('start_date', filters.start_date)
    if (filters?.end_date) params.set('end_date', filters.end_date)
    if (filters?.location) params.set('location', filters.location)
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<FinancialSummaryReport>(`/staff/lost-damaged/reports/financial-summary${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch financial summary')
    }
    throw error
  }
}

export async function getChargesByType(
  token: string,
  filters?: {
    start_date?: string
    end_date?: string
  }
): Promise<ChargesByTypeReport> {
  try {
    const params = new URLSearchParams()
    if (filters?.start_date) params.set('start_date', filters.start_date)
    if (filters?.end_date) params.set('end_date', filters.end_date)
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<ChargesByTypeReport>(`/staff/lost-damaged/reports/charges-by-type${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch charges by type')
    }
    throw error
  }
}

export async function getInventorySummary(
  token: string,
  filters?: {
    start_date?: string
    end_date?: string
    location?: string
  }
): Promise<InventorySummaryReport> {
  try {
    const params = new URLSearchParams()
    if (filters?.start_date) params.set('start_date', filters.start_date)
    if (filters?.end_date) params.set('end_date', filters.end_date)
    if (filters?.location) params.set('location', filters.location)
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<InventorySummaryReport>(`/staff/lost-damaged/reports/inventory-summary${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch inventory summary')
    }
    throw error
  }
}

export async function getLostByCategory(
  token: string,
  filters?: {
    start_date?: string
    end_date?: string
  }
): Promise<LostByCategoryReport[]> {
  try {
    const params = new URLSearchParams()
    if (filters?.start_date) params.set('start_date', filters.start_date)
    if (filters?.end_date) params.set('end_date', filters.end_date)
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<LostByCategoryReport[]>(`/staff/lost-damaged/reports/lost-by-category${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch lost by category')
    }
    throw error
  }
}

export async function getLostByLocation(
  token: string,
  filters?: {
    start_date?: string
    end_date?: string
  }
): Promise<LostByLocationReport[]> {
  try {
    const params = new URLSearchParams()
    if (filters?.start_date) params.set('start_date', filters.start_date)
    if (filters?.end_date) params.set('end_date', filters.end_date)
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<LostByLocationReport[]>(`/staff/lost-damaged/reports/lost-by-location${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch lost by location')
    }
    throw error
  }
}

export async function getMonthlyTrend(token: string, months: number = 12): Promise<TrendDataReport[]> {
  try {
    return await fetchApi<TrendDataReport[]>(`/staff/lost-damaged/reports/monthly-trend?months=${months}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch monthly trend')
    }
    throw error
  }
}

export async function getPatronRiskReportLostDamaged(
  token: string,
  filters?: {
    min_incidents?: number
    days_back?: number
    limit?: number
  }
): Promise<PatronRiskReport[]> {
  try {
    const params = new URLSearchParams()
    if (filters?.min_incidents) params.set('min_incidents', filters.min_incidents.toString())
    if (filters?.days_back) params.set('days_back', filters.days_back.toString())
    if (filters?.limit) params.set('limit', filters.limit.toString())
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<PatronRiskReport[]>(`/staff/lost-damaged/reports/patron-risk${queryString}`, { token })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch patron risk report')
    }
    throw error
  }
}

// ==================== Bulk Operations API Functions ====================

export async function bulkWriteOffLostItems(token: string, data: BulkWriteOffRequest): Promise<BulkWriteOffResponse> {
  try {
    return await fetchApi<BulkWriteOffResponse>('/staff/lost-damaged/bulk/write-off', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Bulk write-off failed')
    }
    throw error
  }
}

export async function bulkAssignMending(token: string, data: BulkMendingAssignRequest): Promise<BulkMendingAssignResponse> {
  try {
    return await fetchApi<BulkMendingAssignResponse>('/staff/lost-damaged/bulk/mending-assign', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Bulk mending assignment failed')
    }
    throw error
  }
}

export async function bulkMarkLost(token: string, data: BulkMarkLostRequest): Promise<BulkMarkLostResponse> {
  try {
    return await fetchApi<BulkMarkLostResponse>('/staff/lost-damaged/bulk/mark-lost', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Bulk mark lost failed')
    }
    throw error
  }
}

export async function bulkUpdateMendingPriority(
  token: string,
  entryIds: number[],
  priority: number
): Promise<{ updated_count: number; requested_count: number; priority: number }> {
  try {
    const params = new URLSearchParams()
    params.set('entry_ids', entryIds.join(','))
    params.set('priority', priority.toString())
    return await fetchApi<{ updated_count: number; requested_count: number; priority: number }>(
      `/staff/lost-damaged/bulk/mending-priority?${params.toString()}`,
      {
        method: 'POST',
        token,
      }
    )
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Bulk priority update failed')
    }
    throw error
  }
}
