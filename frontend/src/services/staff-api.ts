import { API_BASE } from './types'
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
  const res = await fetch(`${API_BASE}/staff/dashboard/stats`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) return { checkouts_today: 12, returns_today: 8, overdue_items: 23, active_holds: 45, new_patrons_this_week: 7, total_patrons: 1234 }
  return res.json()
}

export async function getStaffActivityFeed(token: string, limit = 10): Promise<ActivityItem[]> {
  const res = await fetch(`${API_BASE}/staff/dashboard/activity?limit=${limit}`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) return []
  const data = await res.json()
  // Handle both array and wrapped responses
  return Array.isArray(data) ? data : (data.data ? (Array.isArray(data.data) ? data.data : []) : [])
}

export async function searchPatrons(token: string, query: string, page = 1): Promise<PatronSearchResult> {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  params.set('page', page.toString())
  params.set('per_page', '20')
  const res = await fetch(`${API_BASE}/staff/patrons?${params}`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) return { patrons: [], total: 0, page: 1, per_page: 20 }
  return res.json()
}

export async function getPatron(token: string, patronId: number): Promise<Patron> {
  const res = await fetch(`${API_BASE}/staff/patrons/${patronId}`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error('Failed to fetch patron')
  return res.json()
}

export async function updatePatron(token: string, patronId: number, data: Partial<Patron>): Promise<Patron> {
  const res = await fetch(`${API_BASE}/staff/patrons/${patronId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Update failed' }))
    throw new Error(err.detail || 'Update failed')
  }
  return res.json()
}

export async function togglePatronBlock(token: string, patronId: number, blocked: boolean): Promise<Patron> {
  const res = await fetch(`${API_BASE}/staff/patrons/${patronId}/block`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ blocked }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Action failed' }))
    throw new Error(err.detail || 'Action failed')
  }
  return res.json()
}

export async function getPatronCheckouts(token: string, patronId: number): Promise<PatronCheckout[]> {
  const res = await fetch(`${API_BASE}/staff/patrons/${patronId}/checkouts`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error('Failed to fetch patron checkouts')
  return res.json()
}

export async function getPatronHolds(token: string, patronId: number): Promise<Hold[]> {
  const res = await fetch(`${API_BASE}/staff/patrons/${patronId}/holds`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) throw new Error('Failed to fetch patron holds')
  return res.json()
}

export async function staffCheckoutItem(token: string, patronId: number, barcode: string): Promise<Checkout> {
  const res = await fetch(`${API_BASE}/staff/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ patron_id: patronId, barcode }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Checkout failed' }))
    throw new Error(err.detail || 'Checkout failed')
  }
  return res.json()
}

export async function staffCheckinItem(token: string, barcode: string): Promise<{ message: string; checkout: Checkout }> {
  const res = await fetch(`${API_BASE}/staff/checkin-barcode`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ barcode }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Check-in failed' }))
    throw new Error(err.detail || 'Check-in failed')
  }
  return res.json()
}

export async function getOverdueItems(token: string): Promise<PatronCheckout[]> {
  const res = await fetch(`${API_BASE}/staff/circulation/overdue`, { headers: { Authorization: `Bearer ${token}` } })
  if (!res.ok) return []
  return res.json()
}

export async function createCatalogItem(token: string, data: CatalogItemCreate): Promise<CatalogItem> {
  const res = await fetch(`${API_BASE}/staff/catalog`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to create item' }))
    throw new Error(err.detail || 'Failed to create item')
  }
  return res.json()
}

export async function updateCatalogItem(token: string, itemId: number, data: Partial<CatalogItemCreate>): Promise<CatalogItem> {
  const res = await fetch(`${API_BASE}/staff/catalog/${itemId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to update item' }))
    throw new Error(err.detail || 'Failed to update item')
  }
  return res.json()
}

export async function deleteCatalogItem(token: string, itemId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/staff/catalog/${itemId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to delete item' }))
    throw new Error(err.detail || 'Failed to delete item')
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
  updated_at?: string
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

export async function searchUsers(token: string, query?: string, page = 1, perPage = 20): Promise<UserSearchResult> {
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  params.set('page', page.toString())
  params.set('per_page', perPage.toString())
  const res = await fetch(`${API_BASE}/admin/users?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch users' }))
    throw new Error(err.detail || 'Failed to fetch users')
  }
  return res.json()
}

export async function getUser(token: string, userId: number): Promise<AdminUser> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch user' }))
    throw new Error(err.detail || 'Failed to fetch user')
  }
  return res.json()
}

export async function createUser(token: string, data: CreateUserData): Promise<AdminUser> {
  const res = await fetch(`${API_BASE}/admin/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to create user' }))
    throw new Error(err.detail || 'Failed to create user')
  }
  return res.json()
}

export async function updateUser(token: string, userId: number, data: UpdateUserData): Promise<AdminUser> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to update user' }))
    throw new Error(err.detail || 'Failed to update user')
  }
  return res.json()
}

export async function deleteUser(token: string, userId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to delete user' }))
    throw new Error(err.detail || 'Failed to delete user')
  }
}

export async function lockUser(token: string, userId: number): Promise<AdminUser> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/lock`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to lock user' }))
    throw new Error(err.detail || 'Failed to lock user')
  }
  return res.json()
}

export async function unlockUser(token: string, userId: number): Promise<AdminUser> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/unlock`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to unlock user' }))
    throw new Error(err.detail || 'Failed to unlock user')
  }
  return res.json()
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
  const params = new URLSearchParams()
  params.set('page', page.toString())
  params.set('per_page', perPage.toString())
  if (filters?.department) params.set('department', filters.department)
  if (filters?.role) params.set('role', filters.role)
  if (filters?.search) params.set('search', filters.search)

  const res = await fetch(`${API_BASE}/staff?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch staff' }))
    throw new Error(err.detail || 'Failed to fetch staff')
  }
  return res.json()
}

export async function getStaffMember(token: string, staffId: number): Promise<StaffMember> {
  const res = await fetch(`${API_BASE}/staff/${staffId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch staff member' }))
    throw new Error(err.detail || 'Failed to fetch staff member')
  }
  return res.json()
}

export async function createStaffMember(token: string, data: Partial<StaffMember>): Promise<StaffMember> {
  const res = await fetch(`${API_BASE}/staff`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to create staff member' }))
    throw new Error(err.detail || 'Failed to create staff member')
  }
  return res.json()
}

export async function updateStaffMember(token: string, staffId: number, data: Partial<StaffMember>): Promise<StaffMember> {
  const res = await fetch(`${API_BASE}/staff/${staffId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to update staff member' }))
    throw new Error(err.detail || 'Failed to update staff member')
  }
  return res.json()
}

export async function deleteStaffMember(token: string, staffId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/staff/${staffId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to delete staff member' }))
    throw new Error(err.detail || 'Failed to delete staff member')
  }
}

// Roles Management
export async function listRoles(token: string): Promise<Role[]> {
  const res = await fetch(`${API_BASE}/roles`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch roles' }))
    throw new Error(err.detail || 'Failed to fetch roles')
  }
  return res.json()
}

export async function getRole(token: string, roleId: string): Promise<Role> {
  const res = await fetch(`${API_BASE}/roles/${roleId}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch role' }))
    throw new Error(err.detail || 'Failed to fetch role')
  }
  return res.json()
}

export async function createRole(token: string, data: Partial<Role>): Promise<Role> {
  const res = await fetch(`${API_BASE}/roles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to create role' }))
    throw new Error(err.detail || 'Failed to create role')
  }
  return res.json()
}

export async function updateRole(token: string, roleId: string, data: Partial<Role>): Promise<Role> {
  const res = await fetch(`${API_BASE}/roles/${roleId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to update role' }))
    throw new Error(err.detail || 'Failed to update role')
  }
  return res.json()
}

export async function deleteRole(token: string, roleId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/roles/${roleId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to delete role' }))
    throw new Error(err.detail || 'Failed to delete role')
  }
}

// Permissions Management
export async function listPermissions(token: string): Promise<Permission[]> {
  const res = await fetch(`${API_BASE}/permissions`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch permissions' }))
    throw new Error(err.detail || 'Failed to fetch permissions')
  }
  return res.json()
}

export async function assignPermissionToRole(token: string, roleId: string, permissionId: string): Promise<Role> {
  const res = await fetch(`${API_BASE}/roles/${roleId}/permissions/${permissionId}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to assign permission' }))
    throw new Error(err.detail || 'Failed to assign permission')
  }
  return res.json()
}

export async function removePermissionFromRole(token: string, roleId: string, permissionId: string): Promise<Role> {
  const res = await fetch(`${API_BASE}/roles/${roleId}/permissions/${permissionId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to remove permission' }))
    throw new Error(err.detail || 'Failed to remove permission')
  }
  return res.json()
}

// Schedule Management
export async function listSchedules(token: string, staffId?: number, page = 1, perPage = 20): Promise<{ schedules: ScheduleEntry[]; total: number; page: number; per_page: number }> {
  const params = new URLSearchParams()
  params.set('page', page.toString())
  params.set('per_page', perPage.toString())
  if (staffId) params.set('staff_id', staffId.toString())

  const res = await fetch(`${API_BASE}/staff/schedules?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch schedules' }))
    throw new Error(err.detail || 'Failed to fetch schedules')
  }
  return res.json()
}

export async function createSchedule(token: string, data: Partial<ScheduleEntry>): Promise<ScheduleEntry> {
  const res = await fetch(`${API_BASE}/staff/schedules`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to create schedule' }))
    throw new Error(err.detail || 'Failed to create schedule')
  }
  return res.json()
}

export async function updateSchedule(token: string, scheduleId: number, data: Partial<ScheduleEntry>): Promise<ScheduleEntry> {
  const res = await fetch(`${API_BASE}/staff/schedules/${scheduleId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to update schedule' }))
    throw new Error(err.detail || 'Failed to update schedule')
  }
  return res.json()
}

export async function deleteSchedule(token: string, scheduleId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/staff/schedules/${scheduleId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to delete schedule' }))
    throw new Error(err.detail || 'Failed to delete schedule')
  }
}

// Performance Management
export async function listPerformanceMetrics(token: string, staffId: number, page = 1, perPage = 20): Promise<{ metrics: PerformanceMetric[]; total: number; page: number; per_page: number }> {
  const params = new URLSearchParams()
  params.set('page', page.toString())
  params.set('per_page', perPage.toString())

  const res = await fetch(`${API_BASE}/staff/${staffId}/performance/metrics?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch performance metrics' }))
    throw new Error(err.detail || 'Failed to fetch performance metrics')
  }
  return res.json()
}

export async function createPerformanceMetric(token: string, staffId: number, data: Partial<PerformanceMetric>): Promise<PerformanceMetric> {
  const res = await fetch(`${API_BASE}/staff/${staffId}/performance/metrics`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to create performance metric' }))
    throw new Error(err.detail || 'Failed to create performance metric')
  }
  return res.json()
}

export async function listEvaluations(token: string, staffId: number, page = 1, perPage = 20): Promise<{ evaluations: PerformanceEvaluation[]; total: number; page: number; per_page: number }> {
  const params = new URLSearchParams()
  params.set('page', page.toString())
  params.set('per_page', perPage.toString())

  const res = await fetch(`${API_BASE}/staff/${staffId}/performance/evaluations?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch evaluations' }))
    throw new Error(err.detail || 'Failed to fetch evaluations')
  }
  return res.json()
}

export async function createEvaluation(token: string, staffId: number, data: Partial<PerformanceEvaluation>): Promise<PerformanceEvaluation> {
  const res = await fetch(`${API_BASE}/staff/${staffId}/performance/evaluations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to create evaluation' }))
    throw new Error(err.detail || 'Failed to create evaluation')
  }
  return res.json()
}

// Training Management
export async function listTrainings(token: string, staffId: number, page = 1, perPage = 20): Promise<TrainingCompletionResult> {
  const params = new URLSearchParams()
  params.set('page', page.toString())
  params.set('per_page', perPage.toString())

  const res = await fetch(`${API_BASE}/staff/${staffId}/training?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to fetch training' }))
    throw new Error(err.detail || 'Failed to fetch training')
  }
  return res.json()
}

export async function createTraining(token: string, staffId: number, data: Partial<Training>): Promise<Training> {
  const res = await fetch(`${API_BASE}/staff/${staffId}/training`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to create training record' }))
    throw new Error(err.detail || 'Failed to create training record')
  }
  return res.json()
}

export async function updateTraining(token: string, staffId: number, trainingId: number, data: Partial<Training>): Promise<Training> {
  const res = await fetch(`${API_BASE}/staff/${staffId}/training/${trainingId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to update training record' }))
    throw new Error(err.detail || 'Failed to update training record')
  }
  return res.json()
}

export async function deleteTraining(token: string, staffId: number, trainingId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/staff/${staffId}/training/${trainingId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to delete training record' }))
    throw new Error(err.detail || 'Failed to delete training record')
  }
}
