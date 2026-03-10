/**
 * Database Subscriptions API Service
 *
 * Provides typed functions for all 21 database subscription endpoints:
 * - Proxy configuration management (4 endpoints)
 * - Vendor management (4 endpoints)
 * - Subscription CRUD (5 endpoints)
 * - Public A-Z database list (2 endpoints)
 * - Access logging (1 endpoint)
 * - Usage statistics (2 endpoints)
 * - Dashboard (1 endpoint)
 * - Renewal notifications (1 endpoint)
 * - Proxy URL generation (1 endpoint)
 */

import { fetchApi } from '@/lib/api-client'

// ==================== Enums / Types ====================

export type DatabaseCategory =
  | 'general_reference'
  | 'academic'
  | 'newspapers'
  | 'magazines'
  | 'ebooks'
  | 'audiobooks'
  | 'genealogy'
  | 'business'
  | 'legal'
  | 'health'
  | 'children'
  | 'teen'
  | 'language_learning'
  | 'test_prep'
  | 'streaming_video'
  | 'streaming_music'
  | 'diy_crafts'
  | 'automotive'
  | 'other'

export type SubscriptionStatus =
  | 'active'
  | 'expiring_soon'
  | 'expired'
  | 'cancelled'
  | 'pending'
  | 'trial'

export type ProxyType =
  | 'ezproxy'
  | 'openathens'
  | 'direct'
  | 'referrer'
  | 'shibboleth'

// ==================== Response Types ====================

/** Proxy configuration response */
export interface ProxyConfiguration {
  id: number
  name: string
  proxy_type: ProxyType
  ezproxy_base_url: string | null
  ezproxy_login_path: string
  ezproxy_url_param: string
  openathens_org_id: string | null
  openathens_entity_id: string | null
  openathens_wayfless_url: string | null
  shibboleth_entity_id: string | null
  shibboleth_discovery_url: string | null
  onsite_ip_ranges: string[]
  requires_library_card: boolean
  allows_guest_access: boolean
  is_active: boolean
  is_default: boolean
  notes: string | null
  created_at: string
  updated_at: string | null
  created_by_id: number | null
}

/** Database vendor response */
export interface DatabaseVendor {
  id: number
  name: string
  short_name: string | null
  website: string | null
  support_url: string | null
  support_email: string | null
  support_phone: string | null
  account_number: string | null
  account_rep_name: string | null
  account_rep_email: string | null
  account_rep_phone: string | null
  admin_portal_url: string | null
  notes: string | null
  created_at: string
  updated_at: string | null
}

/** Brief vendor info for subscription responses */
export interface VendorBrief {
  id: number
  name: string
  short_name: string | null
  support_email: string | null
}

/** Full database subscription response (staff view) */
export interface DatabaseSubscription {
  id: number
  name: string
  short_name: string | null
  description: string | null
  category: DatabaseCategory
  subjects: string[]
  keywords: string[]
  vendor_id: number | null
  access_url: string
  mobile_url: string | null
  admin_url: string | null
  help_url: string | null
  proxy_config_id: number | null
  proxy_type: ProxyType
  custom_proxy_url: string | null
  requires_proxy: boolean
  auth_method: string | null
  auth_notes: string | null
  subscription_start: string
  subscription_end: string
  trial_end: string | null
  status: SubscriptionStatus
  auto_renew: boolean
  renewal_reminder_days: number
  last_renewal_reminder: string | null
  renewal_contact_email: string | null
  renewal_notes: string | null
  annual_cost: string | null
  cost_per_use: string | null
  payment_frequency: string
  contract_number: string | null
  purchase_order: string | null
  invoice_number: string | null
  simultaneous_users: number | null
  patron_types_allowed: string[]
  branch_restrictions: string[]
  is_active: boolean
  is_featured: boolean
  display_order: number
  logo_url: string | null
  usage_stats_url: string | null
  last_usage_sync: string | null
  notes: string | null
  internal_notes: string | null
  created_at: string
  updated_at: string | null
  created_by_id: number | null
  is_expired: boolean
  is_expiring_soon: boolean
  days_until_expiry: number
}

/** Subscription with vendor info included */
export interface DatabaseSubscriptionWithVendor extends DatabaseSubscription {
  vendor: VendorBrief | null
}

/** Public database info (A-Z list for patrons) */
export interface DatabaseSubscriptionPublic {
  id: number
  name: string
  short_name: string | null
  description: string | null
  category: DatabaseCategory
  subjects: string[]
  proxy_url: string
  mobile_url: string | null
  help_url: string | null
  is_featured: boolean
  logo_url: string | null
  patron_types_allowed: string[]
  simultaneous_users: number | null
}

/** Response for public A-Z database list */
export interface DatabaseAZListResponse {
  databases: DatabaseSubscriptionPublic[]
  total: number
  categories: string[]
}

/** Database usage statistics response */
export interface DatabaseUsageStats {
  id: number
  subscription_id: number
  stat_year: number
  stat_month: number
  total_item_requests: number
  unique_item_requests: number
  total_item_investigations: number
  unique_item_investigations: number
  searches_regular: number
  searches_federated: number
  searches_automated: number
  total_sessions: number
  unique_users: number
  no_license: number
  onsite_sessions: number
  offsite_sessions: number
  data_source: string | null
  imported_at: string
  cost_per_use: string | null
}

/** Expiration alert for dashboard */
export interface SubscriptionExpirationAlert {
  id: number
  name: string
  vendor_name: string | null
  subscription_end: string
  days_until_expiry: number
  status: SubscriptionStatus
  annual_cost: string | null
  renewal_contact_email: string | null
}

/** Subscription dashboard summary */
export interface SubscriptionDashboard {
  total_active: number
  total_expired: number
  total_expiring_soon: number
  total_annual_cost: string
  expiring_alerts: SubscriptionExpirationAlert[]
  recently_renewed: DatabaseSubscriptionWithVendor[]
  top_used: DatabaseUsageStats[]
}

/** Renewal notification history */
export interface RenewalNotification {
  id: number
  subscription_id: number
  notification_type: string
  sent_at: string
  sent_to: string | null
  sent_by_id: number | null
  message: string | null
  days_before_expiry: number
}

/** Proxy URL generation response */
export interface ProxyUrlResponse {
  database_id: number
  database_name: string
  original_url: string
  proxy_url: string
  requires_authentication: boolean
}

/** Database access response */
export interface DatabaseAccessResponse {
  url: string
  proxied: boolean
}

/** Database access log */
export interface DatabaseAccessLog {
  id: number
  subscription_id: number
  user_id: number | null
  patron_type: string | null
  user_role: string | null
  is_onsite: boolean
  ip_hash: string | null
  access_method: string
  referrer_type: string
  success: boolean
  failure_reason: string | null
  accessed_at: string
}

// ==================== Request Types ====================

/** Create proxy configuration request */
export interface ProxyConfigurationCreate {
  name: string
  proxy_type?: ProxyType
  ezproxy_base_url?: string
  ezproxy_login_path?: string
  ezproxy_url_param?: string
  openathens_org_id?: string
  openathens_entity_id?: string
  openathens_wayfless_url?: string
  shibboleth_entity_id?: string
  shibboleth_discovery_url?: string
  onsite_ip_ranges?: string[]
  requires_library_card?: boolean
  allows_guest_access?: boolean
  is_active?: boolean
  is_default?: boolean
  notes?: string
}

/** Update proxy configuration request */
export interface ProxyConfigurationUpdate {
  name?: string
  proxy_type?: ProxyType
  ezproxy_base_url?: string | null
  ezproxy_login_path?: string
  ezproxy_url_param?: string
  openathens_org_id?: string | null
  openathens_entity_id?: string | null
  openathens_wayfless_url?: string | null
  shibboleth_entity_id?: string | null
  shibboleth_discovery_url?: string | null
  onsite_ip_ranges?: string[]
  requires_library_card?: boolean
  allows_guest_access?: boolean
  is_active?: boolean
  is_default?: boolean
  notes?: string | null
}

/** Create database vendor request */
export interface DatabaseVendorCreate {
  name: string
  short_name?: string
  website?: string
  support_url?: string
  support_email?: string
  support_phone?: string
  account_number?: string
  account_rep_name?: string
  account_rep_email?: string
  account_rep_phone?: string
  admin_portal_url?: string
  notes?: string
}

/** Update database vendor request */
export interface DatabaseVendorUpdate {
  name?: string
  short_name?: string | null
  website?: string | null
  support_url?: string | null
  support_email?: string | null
  support_phone?: string | null
  account_number?: string | null
  account_rep_name?: string | null
  account_rep_email?: string | null
  account_rep_phone?: string | null
  admin_portal_url?: string | null
  notes?: string | null
}

/** Create database subscription request */
export interface DatabaseSubscriptionCreate {
  name: string
  short_name?: string
  description?: string
  category?: DatabaseCategory
  subjects?: string[]
  keywords?: string[]
  vendor_id?: number
  access_url: string
  mobile_url?: string
  admin_url?: string
  help_url?: string
  proxy_config_id?: number
  proxy_type?: ProxyType
  custom_proxy_url?: string
  requires_proxy?: boolean
  auth_method?: string
  auth_notes?: string
  subscription_start: string
  subscription_end: string
  trial_end?: string
  auto_renew?: boolean
  renewal_reminder_days?: number
  renewal_contact_email?: string
  renewal_notes?: string
  annual_cost?: string
  cost_per_use?: string
  payment_frequency?: string
  contract_number?: string
  purchase_order?: string
  invoice_number?: string
  simultaneous_users?: number
  patron_types_allowed?: string[]
  branch_restrictions?: string[]
  is_active?: boolean
  is_featured?: boolean
  display_order?: number
  logo_url?: string
  usage_stats_url?: string
  notes?: string
  internal_notes?: string
}

/** Update database subscription request */
export interface DatabaseSubscriptionUpdate {
  name?: string
  short_name?: string | null
  description?: string | null
  category?: DatabaseCategory
  subjects?: string[]
  keywords?: string[]
  vendor_id?: number | null
  access_url?: string
  mobile_url?: string | null
  admin_url?: string | null
  help_url?: string | null
  proxy_config_id?: number | null
  proxy_type?: ProxyType
  custom_proxy_url?: string | null
  requires_proxy?: boolean
  auth_method?: string | null
  auth_notes?: string | null
  subscription_start?: string
  subscription_end?: string
  trial_end?: string | null
  auto_renew?: boolean
  renewal_reminder_days?: number
  renewal_contact_email?: string | null
  renewal_notes?: string | null
  annual_cost?: string | null
  cost_per_use?: string | null
  payment_frequency?: string
  contract_number?: string | null
  purchase_order?: string | null
  invoice_number?: string | null
  simultaneous_users?: number | null
  patron_types_allowed?: string[]
  branch_restrictions?: string[]
  is_active?: boolean
  is_featured?: boolean
  display_order?: number
  logo_url?: string | null
  usage_stats_url?: string | null
  notes?: string | null
  internal_notes?: string | null
}

/** Create usage statistics request */
export interface DatabaseUsageStatsCreate {
  stat_year: number
  stat_month: number
  total_item_requests?: number
  unique_item_requests?: number
  total_item_investigations?: number
  unique_item_investigations?: number
  searches_regular?: number
  searches_federated?: number
  searches_automated?: number
  total_sessions?: number
  unique_users?: number
  no_license?: number
  onsite_sessions?: number
  offsite_sessions?: number
  data_source?: string
}

/** Proxy URL generation request */
export interface ProxyUrlRequest {
  database_id: number
}

/** Filter parameters for listing subscriptions */
export interface SubscriptionListParams {
  status_filter?: SubscriptionStatus
  category?: DatabaseCategory
  vendor_id?: number
  include_inactive?: boolean
}

/** Filter parameters for public database list */
export interface PublicDatabaseListParams {
  category?: string
  search?: string
  featured_only?: boolean
}

// ==================== Proxy Configuration API (4 endpoints) ====================

/**
 * List all proxy configurations (staff only).
 * GET /databases/proxy-configs
 */
export async function listProxyConfigs(): Promise<ProxyConfiguration[]> {
  return fetchApi<ProxyConfiguration[]>('/databases/proxy-configs')
}

/**
 * Create a new proxy configuration (admin only).
 * POST /databases/proxy-configs
 */
export async function createProxyConfig(
  data: ProxyConfigurationCreate
): Promise<ProxyConfiguration> {
  return fetchApi<ProxyConfiguration>('/databases/proxy-configs', {
    method: 'POST',
    body: data,
  })
}

/**
 * Update an existing proxy configuration (admin only).
 * PUT /databases/proxy-configs/{configId}
 */
export async function updateProxyConfig(
  configId: number,
  data: ProxyConfigurationUpdate
): Promise<ProxyConfiguration> {
  return fetchApi<ProxyConfiguration>(`/databases/proxy-configs/${configId}`, {
    method: 'PUT',
    body: data,
  })
}

/**
 * Delete a proxy configuration (admin only).
 * DELETE /databases/proxy-configs/{configId}
 */
export async function deleteProxyConfig(configId: number): Promise<void> {
  return fetchApi<void>(`/databases/proxy-configs/${configId}`, {
    method: 'DELETE',
    skipJsonParse: true,
  })
}

// ==================== Vendor API (4 endpoints) ====================

/**
 * List all database vendors (staff only).
 * GET /databases/vendors
 */
export async function listVendors(): Promise<DatabaseVendor[]> {
  return fetchApi<DatabaseVendor[]>('/databases/vendors')
}

/**
 * Create a new database vendor (staff only).
 * POST /databases/vendors
 */
export async function createDatabaseVendor(
  data: DatabaseVendorCreate
): Promise<DatabaseVendor> {
  return fetchApi<DatabaseVendor>('/databases/vendors', {
    method: 'POST',
    body: data,
  })
}

/**
 * Update an existing database vendor (staff only).
 * PUT /databases/vendors/{vendorId}
 */
export async function updateDatabaseVendor(
  vendorId: number,
  data: DatabaseVendorUpdate
): Promise<DatabaseVendor> {
  return fetchApi<DatabaseVendor>(`/databases/vendors/${vendorId}`, {
    method: 'PUT',
    body: data,
  })
}

/**
 * Delete a database vendor (admin only).
 * DELETE /databases/vendors/{vendorId}
 */
export async function deleteDatabaseVendor(vendorId: number): Promise<void> {
  return fetchApi<void>(`/databases/vendors/${vendorId}`, {
    method: 'DELETE',
    skipJsonParse: true,
  })
}

// ==================== Subscription API (5 endpoints) ====================

/**
 * List all database subscriptions (staff only).
 * GET /databases/subscriptions
 */
export async function listSubscriptions(
  params?: SubscriptionListParams
): Promise<DatabaseSubscriptionWithVendor[]> {
  const urlParams = new URLSearchParams()
  if (params?.status_filter) urlParams.set('status_filter', params.status_filter)
  if (params?.category) urlParams.set('category', params.category)
  if (params?.vendor_id) urlParams.set('vendor_id', String(params.vendor_id))
  if (params?.include_inactive) urlParams.set('include_inactive', 'true')

  const query = urlParams.toString()
  return fetchApi<DatabaseSubscriptionWithVendor[]>(
    `/databases/subscriptions${query ? `?${query}` : ''}`
  )
}

/**
 * Get a specific database subscription (staff only).
 * GET /databases/subscriptions/{subscriptionId}
 */
export async function getSubscription(
  subscriptionId: number
): Promise<DatabaseSubscriptionWithVendor> {
  return fetchApi<DatabaseSubscriptionWithVendor>(
    `/databases/subscriptions/${subscriptionId}`
  )
}

/**
 * Create a new database subscription (staff only).
 * POST /databases/subscriptions
 */
export async function createSubscription(
  data: DatabaseSubscriptionCreate
): Promise<DatabaseSubscription> {
  return fetchApi<DatabaseSubscription>('/databases/subscriptions', {
    method: 'POST',
    body: data,
  })
}

/**
 * Update an existing database subscription (staff only).
 * PUT /databases/subscriptions/{subscriptionId}
 */
export async function updateSubscription(
  subscriptionId: number,
  data: DatabaseSubscriptionUpdate
): Promise<DatabaseSubscription> {
  return fetchApi<DatabaseSubscription>(
    `/databases/subscriptions/${subscriptionId}`,
    {
      method: 'PUT',
      body: data,
    }
  )
}

/**
 * Delete a database subscription (admin only).
 * DELETE /databases/subscriptions/{subscriptionId}
 */
export async function deleteSubscription(subscriptionId: number): Promise<void> {
  return fetchApi<void>(`/databases/subscriptions/${subscriptionId}`, {
    method: 'DELETE',
    skipJsonParse: true,
  })
}

// ==================== Public Database List API (2 endpoints) ====================

/**
 * Get the public A-Z database list for patrons.
 * GET /databases/public/list
 */
export async function getPublicDatabaseList(
  params?: PublicDatabaseListParams
): Promise<DatabaseAZListResponse> {
  const urlParams = new URLSearchParams()
  if (params?.category) urlParams.set('category', params.category)
  if (params?.search) urlParams.set('search', params.search)
  if (params?.featured_only) urlParams.set('featured_only', 'true')

  const query = urlParams.toString()
  return fetchApi<DatabaseAZListResponse>(
    `/databases/public/list${query ? `?${query}` : ''}`
  )
}

/**
 * Get a specific database's public information with proxy URL.
 * GET /databases/public/{databaseId}
 */
export async function getPublicDatabase(
  databaseId: number
): Promise<DatabaseSubscriptionPublic> {
  return fetchApi<DatabaseSubscriptionPublic>(`/databases/public/${databaseId}`)
}

// ==================== Access Logging API (1 endpoint) ====================

/**
 * Log database access and return the proxy URL.
 * Called when a patron clicks on a database link.
 * POST /databases/access/{databaseId}
 */
export async function logDatabaseAccess(
  databaseId: number
): Promise<DatabaseAccessResponse> {
  return fetchApi<DatabaseAccessResponse>(`/databases/access/${databaseId}`, {
    method: 'POST',
  })
}

// ==================== Usage Statistics API (2 endpoints) ====================

/**
 * Get usage statistics for a subscription (staff only).
 * GET /databases/subscriptions/{subscriptionId}/usage
 */
export async function getSubscriptionUsage(
  subscriptionId: number,
  year?: number
): Promise<DatabaseUsageStats[]> {
  const query = year ? `?year=${year}` : ''
  return fetchApi<DatabaseUsageStats[]>(
    `/databases/subscriptions/${subscriptionId}/usage${query}`
  )
}

/**
 * Add usage statistics for a subscription (staff only).
 * POST /databases/subscriptions/{subscriptionId}/usage
 */
export async function addSubscriptionUsage(
  subscriptionId: number,
  data: DatabaseUsageStatsCreate
): Promise<DatabaseUsageStats> {
  return fetchApi<DatabaseUsageStats>(
    `/databases/subscriptions/${subscriptionId}/usage`,
    {
      method: 'POST',
      body: data,
    }
  )
}

// ==================== Dashboard API (1 endpoint) ====================

/**
 * Get subscription management dashboard (staff only).
 * GET /databases/dashboard
 */
export async function getSubscriptionDashboard(): Promise<SubscriptionDashboard> {
  return fetchApi<SubscriptionDashboard>('/databases/dashboard')
}

// ==================== Renewal Notifications API (1 endpoint) ====================

/**
 * Get renewal notification history for a subscription (staff only).
 * GET /databases/subscriptions/{subscriptionId}/notifications
 */
export async function getRenewalNotifications(
  subscriptionId: number
): Promise<RenewalNotification[]> {
  return fetchApi<RenewalNotification[]>(
    `/databases/subscriptions/${subscriptionId}/notifications`
  )
}

// ==================== Proxy URL Generation API (1 endpoint) ====================

/**
 * Generate a proxy URL for a database (any authenticated user).
 * POST /databases/generate-proxy-url
 */
export async function generateProxyUrl(
  databaseId: number
): Promise<ProxyUrlResponse> {
  return fetchApi<ProxyUrlResponse>('/databases/generate-proxy-url', {
    method: 'POST',
    body: { database_id: databaseId },
  })
}

// ==================== Utility Functions ====================

/** Human-readable category names */
export const DATABASE_CATEGORY_LABELS: Record<DatabaseCategory, string> = {
  general_reference: 'General Reference',
  academic: 'Academic',
  newspapers: 'Newspapers',
  magazines: 'Magazines',
  ebooks: 'E-Books',
  audiobooks: 'Audiobooks',
  genealogy: 'Genealogy',
  business: 'Business',
  legal: 'Legal',
  health: 'Health & Wellness',
  children: 'Children',
  teen: 'Teen',
  language_learning: 'Language Learning',
  test_prep: 'Test Preparation',
  streaming_video: 'Streaming Video',
  streaming_music: 'Streaming Music',
  diy_crafts: 'DIY & Crafts',
  automotive: 'Automotive',
  other: 'Other',
}

/** Human-readable status labels */
export const SUBSCRIPTION_STATUS_LABELS: Record<SubscriptionStatus, string> = {
  active: 'Active',
  expiring_soon: 'Expiring Soon',
  expired: 'Expired',
  cancelled: 'Cancelled',
  pending: 'Pending',
  trial: 'Trial',
}

/** Status badge color classes */
export const SUBSCRIPTION_STATUS_COLORS: Record<SubscriptionStatus, string> = {
  active: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  expiring_soon: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  expired: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  cancelled: 'bg-earth-100 text-earth-800 dark:bg-earth-700 dark:text-earth-200',
  pending: 'bg-earth-100 text-earth-800 dark:bg-earth-800 dark:text-lsc-orange-light/80',
  trial: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
}

/** Get human-readable category name */
export function getCategoryLabel(category: DatabaseCategory): string {
  return DATABASE_CATEGORY_LABELS[category] || category
}

/** Get human-readable status label */
export function getStatusLabel(status: SubscriptionStatus): string {
  return SUBSCRIPTION_STATUS_LABELS[status] || status
}

/** Get status badge color class */
export function getStatusColor(status: SubscriptionStatus): string {
  return SUBSCRIPTION_STATUS_COLORS[status] || SUBSCRIPTION_STATUS_COLORS.active
}
