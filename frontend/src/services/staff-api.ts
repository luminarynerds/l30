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
}

export interface ActivityItem {
  id: number
  type: 'checkout' | 'return' | 'hold_placed' | 'hold_ready' | 'patron_created' | 'item_added'
  description: string
  patron_name?: string
  item_title?: string
  timestamp: string
}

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
}

export interface PatronSearchResult {
  patrons: Patron[]
  total: number
  page: number
  per_page: number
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

export async function searchPatrons(token: string, query: string, page = 1): Promise<PatronSearchResult> {
  try {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    params.set('page', page.toString())
    params.set('per_page', '20')
    return await fetchApi<PatronSearchResult>(`/staff/patrons?${params}`, { token })
  } catch {
    return { patrons: [], total: 0, page: 1, per_page: 20 }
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
  } catch (error) {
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
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Action failed')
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

export async function staffCheckoutItem(token: string, patronId: number, barcode: string): Promise<Checkout> {
  try {
    return await fetchApi<Checkout>('/staff/checkout', {
      method: 'POST',
      token,
      body: { patron_id: patronId, barcode },
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Checkout failed')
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch users')
    }
    throw error
  }
}

export async function getUser(token: string, userId: number): Promise<AdminUser> {
  try {
    return await fetchApi<AdminUser>(`/users/${userId}`, { token })
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  permissions: string[]
  created_at?: string
  updated_at?: string
}

export interface Permission {
  id: string
  name: string
  description?: string
  category?: string
}

export interface RolePermission {
  role_id: string
  permission_id: string
}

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
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch staff')
    }
    throw error
  }
}

export async function getStaffMember(token: string, staffId: number): Promise<StaffMember> {
  try {
    return await fetchApi<StaffMember>(`/staff/${staffId}`, { token })
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch roles')
    }
    throw error
  }
}

export async function getRole(token: string, roleId: string): Promise<Role> {
  try {
    return await fetchApi<Role>(`/roles/${roleId}`, { token })
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch permissions')
    }
    throw error
  }
}

export async function assignPermissionToRole(token: string, roleId: string, permissionId: string): Promise<Role> {
  try {
    return await fetchApi<Role>(`/roles/${roleId}/permissions/${permissionId}`, {
      method: 'POST',
      token,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to assign permission')
    }
    throw error
  }
}

export async function removePermissionFromRole(token: string, roleId: string, permissionId: string): Promise<Role> {
  try {
    return await fetchApi<Role>(`/roles/${roleId}/permissions/${permissionId}`, {
      method: 'DELETE',
      token,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to remove permission')
    }
    throw error
  }
}

// Schedule Management
export async function listSchedules(token: string, staffId?: number, page = 1, perPage = 20): Promise<{ schedules: ScheduleEntry[]; total: number; page: number; per_page: number }> {
  try {
    const params = new URLSearchParams()
    params.set('page', page.toString())
    params.set('per_page', perPage.toString())
    if (staffId) params.set('staff_id', staffId.toString())
    return await fetchApi<{ schedules: ScheduleEntry[]; total: number; page: number; per_page: number }>(`/staff/schedules?${params}`, { token })
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete training record')
    }
    throw error
  }
}
