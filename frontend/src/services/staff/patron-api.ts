import { fetchApi, isApiError } from '@/lib/api-client'
import type { Checkout, Hold } from '../circulation-api'
import type { CatalogItem } from '../catalog-api'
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

// Enhanced Dashboard Stats for Real-time Situational Awareness
export interface HourlyStats {
  hour: number
  checkouts: number
  returns: number
  total_activity: number
}

export interface ItemTrend {
  item_id: number
  title: string
  author?: string
  checkouts_today: number
  holds_current: number
  trend_score: number
}

export interface ComparisonStats {
  checkouts_today: number
  checkouts_last_week_same_day: number
  checkouts_last_year_same_day: number
  returns_today: number
  returns_last_week_same_day: number
  returns_last_year_same_day: number
  percent_change_from_last_week: number
  percent_change_from_last_year: number
}

export interface EnhancedDashboardStats {
  checkouts_today: number
  returns_today: number
  total_transactions_today: number
  pending_holds: number
  ready_holds: number
  items_on_hold_shelf: number
  total_items_on_hold: number
  active_checkouts: number
  overdue_count: number
  busiest_hour: number
  busiest_hour_activity: number
  hourly_breakdown: HourlyStats[]
  comparison: ComparisonStats
  trending_items: ItemTrend[]
  total_patrons: number
  active_patrons_30d: number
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch patron activity')
    }
    throw error
  }
}

// ==================== Patron Photo Functions ====================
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete photo')
    }
    throw error
  }
}

// ==================== Quick Circulation Functions ====================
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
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
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update profile')
    }
    throw error
  }
}

// ==================== Lost & Damaged Items Types ====================
