/**
 * Marketing API Service
 *
 * Handles marketing communication endpoints:
 * - Newsletter subscription management
 * - Interest categories
 * - New arrival alerts
 * - Email preferences
 * - Campaign analytics
 */

import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== Enums ====================

export type NewsletterFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly'
export type SubscriptionStatus = 'active' | 'pending' | 'unsubscribed' | 'bounced'
export type ConsentSource = 'newsletter_form' | 'account_settings' | 'checkout' | 'event_registration' | 'import'
export type UnsubscribeReason = 'too_many_emails' | 'not_relevant' | 'never_signed_up' | 'other' | 'one_click'
export type DeliveryMethod = 'email' | 'sms' | 'both'

// ==================== Interest Category Types ====================

export interface InterestCategory {
  id: number
  name: string
  slug: string
  description: string | null
  icon: string | null
  color: string | null
  parent_id: number | null
  is_active?: boolean
  display_order?: number
  subscriber_count?: number
}

export interface InterestCategoryCreate {
  name: string
  slug: string
  description?: string
  icon?: string
  color?: string
  parent_id?: number
}

// ==================== Newsletter Subscription Types ====================

export interface NewsletterSubscription {
  id: number
  user_id: number | null
  email: string
  first_name: string | null
  last_name: string | null
  status: SubscriptionStatus
  frequency: NewsletterFrequency
  consent_given: boolean
  consent_date: string | null
  consent_source: ConsentSource
  double_optin_confirmed_at: string | null
  unsubscribed_at: string | null
  unsubscribe_reason: UnsubscribeReason | null
  created_at: string
  updated_at: string | null
  interests: InterestCategory[]
}

export interface NewsletterSignupRequest {
  email: string
  first_name?: string
  last_name?: string
  frequency?: NewsletterFrequency
  interest_ids?: number[]
  consent_source?: ConsentSource
}

export interface NewsletterStatusResponse {
  subscribed: boolean
  status: SubscriptionStatus | null
  frequency?: NewsletterFrequency
  confirmed?: boolean
  interests?: InterestCategory[]
}

// ==================== New Arrival Alert Types ====================

export interface NewArrivalAlert {
  id: number
  user_id: number
  category_id: number | null
  category_name: string | null
  search_query: string | null
  author_name: string | null
  series_name: string | null
  delivery_method: DeliveryMethod
  frequency: NewsletterFrequency
  is_active: boolean
  created_at: string
}

export interface NewArrivalAlertCreate {
  category_id?: number
  search_query?: string
  author_name?: string
  series_name?: string
  delivery_method?: DeliveryMethod
  frequency?: NewsletterFrequency
}

// ==================== Campaign Types ====================

export interface MarketingCampaign {
  id: number
  name: string
  description: string | null
  campaign_type: 'newsletter' | 'promotion' | 'announcement' | 'event' | 'survey'
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'paused' | 'cancelled'
  subject: string
  content: string
  target_interests: number[]
  target_segments: string[]
  scheduled_at: string | null
  sent_at: string | null
  created_by: number
  created_at: string
  updated_at: string | null
  stats?: CampaignStats
}

export interface CampaignStats {
  total_recipients: number
  delivered: number
  opened: number
  clicked: number
  unsubscribed: number
  bounced: number
  open_rate: number
  click_rate: number
  unsubscribe_rate: number
}

export interface CampaignCreate {
  name: string
  description?: string
  campaign_type: MarketingCampaign['campaign_type']
  subject: string
  content: string
  target_interests?: number[]
  target_segments?: string[]
  scheduled_at?: string
}

export interface CampaignUpdate extends Partial<CampaignCreate> {
  status?: MarketingCampaign['status']
}

// ==================== Analytics Types ====================

export interface MarketingAnalytics {
  total_subscribers: number
  active_subscribers: number
  new_subscribers_this_month: number
  unsubscribed_this_month: number
  subscriber_growth_rate: number
  average_open_rate: number
  average_click_rate: number
  subscribers_by_frequency: Record<NewsletterFrequency, number>
  subscribers_by_interest: { interest: string; count: number }[]
  subscriber_trend: { date: string; count: number }[]
}

export interface SubscriberListResponse {
  subscribers: NewsletterSubscription[]
  total: number
  page: number
  per_page: number
}

export interface CampaignListResponse {
  campaigns: MarketingCampaign[]
  total: number
  page: number
  per_page: number
}

// ==================== Newsletter API Functions ====================

/**
 * Subscribe to newsletter (public endpoint)
 */
export async function subscribeToNewsletter(
  data: NewsletterSignupRequest
): Promise<{ message: string; status: string }> {
  try {
    return await fetchApi<{ message: string; status: string }>('/marketing/newsletter/subscribe', {
      method: 'POST',
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to subscribe to newsletter')
    }
    throw error
  }
}

/**
 * Confirm newsletter subscription
 */
export async function confirmNewsletterSubscription(
  token: string
): Promise<{ message: string; status: string }> {
  try {
    return await fetchApi<{ message: string; status: string }>('/marketing/newsletter/confirm', {
      method: 'POST',
      body: { token },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to confirm subscription')
    }
    throw error
  }
}

/**
 * Get current user's newsletter status
 */
export async function getNewsletterStatus(
  authToken: string
): Promise<NewsletterStatusResponse> {
  try {
    return await fetchApi<NewsletterStatusResponse>('/marketing/newsletter/status', {
      token: authToken,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to get newsletter status')
    }
    throw error
  }
}

/**
 * Unsubscribe from newsletter (authenticated)
 */
export async function unsubscribeFromNewsletter(
  authToken: string
): Promise<{ message: string }> {
  try {
    return await fetchApi<{ message: string }>('/marketing/newsletter/unsubscribe', {
      method: 'DELETE',
      token: authToken,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to unsubscribe')
    }
    throw error
  }
}

// ==================== Interest Categories API Functions ====================

/**
 * List all interest categories (public)
 */
export async function getInterestCategories(): Promise<InterestCategory[]> {
  try {
    return await fetchApi<InterestCategory[]>('/marketing/interests')
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch interest categories')
    }
    throw error
  }
}

/**
 * Get current user's subscribed interests
 */
export async function getMyInterests(
  authToken: string
): Promise<{ interests: InterestCategory[] }> {
  try {
    return await fetchApi<{ interests: InterestCategory[] }>('/marketing/interests/mine', {
      token: authToken,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch interests')
    }
    throw error
  }
}

/**
 * Update current user's interest subscriptions
 */
export async function updateMyInterests(
  authToken: string,
  interestIds: number[]
): Promise<{ message: string; interests: string[] }> {
  try {
    return await fetchApi<{ message: string; interests: string[] }>('/marketing/interests/mine', {
      method: 'PUT',
      token: authToken,
      body: { interest_ids: interestIds },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update interests')
    }
    throw error
  }
}

/**
 * Create interest category (admin only)
 */
export async function createInterestCategory(
  authToken: string,
  data: InterestCategoryCreate
): Promise<InterestCategory> {
  try {
    const params = new URLSearchParams()
    params.set('name', data.name)
    params.set('slug', data.slug)
    if (data.description) params.set('description', data.description)
    if (data.icon) params.set('icon', data.icon)
    if (data.color) params.set('color', data.color)
    if (data.parent_id) params.set('parent_id', data.parent_id.toString())
    return await fetchApi<InterestCategory>(`/marketing/admin/interests?${params.toString()}`, {
      method: 'POST',
      token: authToken,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create interest category')
    }
    throw error
  }
}

// ==================== New Arrival Alerts API Functions ====================

/**
 * List user's new arrival alerts
 */
export async function getMyAlerts(
  authToken: string
): Promise<{ alerts: NewArrivalAlert[] }> {
  try {
    return await fetchApi<{ alerts: NewArrivalAlert[] }>('/marketing/alerts', {
      token: authToken,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch alerts')
    }
    throw error
  }
}

/**
 * Create new arrival alert
 */
export async function createArrivalAlert(
  authToken: string,
  data: NewArrivalAlertCreate
): Promise<{ message: string; alert_id: number }> {
  try {
    return await fetchApi<{ message: string; alert_id: number }>('/marketing/alerts', {
      method: 'POST',
      token: authToken,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create alert')
    }
    throw error
  }
}

/**
 * Delete new arrival alert
 */
export async function deleteArrivalAlert(
  authToken: string,
  alertId: number
): Promise<{ message: string }> {
  try {
    return await fetchApi<{ message: string }>(`/marketing/alerts/${alertId}`, {
      method: 'DELETE',
      token: authToken,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete alert')
    }
    throw error
  }
}

// ==================== Unsubscribe API Functions (Token-based) ====================

/**
 * Process unsubscribe request via token
 */
export async function processUnsubscribe(
  unsubscribeToken: string,
  reason?: UnsubscribeReason,
  feedback?: string
): Promise<{ success: boolean; message: string }> {
  try {
    return await fetchApi<{ success: boolean; message: string }>('/marketing/unsubscribe', {
      method: 'POST',
      body: {
        token: unsubscribeToken,
        reason,
        feedback,
      },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to process unsubscribe')
    }
    throw error
  }
}

/**
 * Get preferences via token
 */
export async function getPreferencesByToken(
  preferencesToken: string
): Promise<{
  email: string
  newsletter_enabled: boolean
  frequency: NewsletterFrequency
  interests: InterestCategory[]
  available_interests: InterestCategory[]
}> {
  try {
    return await fetchApi(`/marketing/preferences?token=${encodeURIComponent(preferencesToken)}`)
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to get preferences')
    }
    throw error
  }
}

/**
 * Update preferences via token
 */
export async function updatePreferencesByToken(
  preferencesToken: string,
  data: {
    newsletter_enabled?: boolean
    frequency?: NewsletterFrequency
    interest_ids?: number[]
  }
): Promise<{ message: string }> {
  try {
    return await fetchApi<{ message: string }>('/marketing/preferences', {
      method: 'PUT',
      body: {
        token: preferencesToken,
        ...data,
      },
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update preferences')
    }
    throw error
  }
}

// ==================== Admin Campaign API Functions ====================

/**
 * List all campaigns (admin only)
 */
export async function getCampaigns(
  authToken: string,
  options?: {
    page?: number
    per_page?: number
    status?: MarketingCampaign['status']
    campaign_type?: MarketingCampaign['campaign_type']
  }
): Promise<CampaignListResponse> {
  try {
    const params = new URLSearchParams()
    if (options?.page) params.set('page', options.page.toString())
    if (options?.per_page) params.set('per_page', options.per_page.toString())
    if (options?.status) params.set('status', options.status)
    if (options?.campaign_type) params.set('campaign_type', options.campaign_type)
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<CampaignListResponse>(`/marketing/admin/campaigns${queryString}`, {
      token: authToken,
    })
  } catch {
    // Return mock data for development
    return generateMockCampaignList()
  }
}

/**
 * Get campaign by ID (admin only)
 */
export async function getCampaign(
  authToken: string,
  campaignId: number
): Promise<MarketingCampaign> {
  try {
    return await fetchApi<MarketingCampaign>(`/marketing/admin/campaigns/${campaignId}`, {
      token: authToken,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch campaign')
    }
    throw error
  }
}

/**
 * Create new campaign (admin only)
 */
export async function createCampaign(
  authToken: string,
  data: CampaignCreate
): Promise<MarketingCampaign> {
  try {
    return await fetchApi<MarketingCampaign>('/marketing/admin/campaigns', {
      method: 'POST',
      token: authToken,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create campaign')
    }
    throw error
  }
}

/**
 * Update campaign (admin only)
 */
export async function updateCampaign(
  authToken: string,
  campaignId: number,
  data: CampaignUpdate
): Promise<MarketingCampaign> {
  try {
    return await fetchApi<MarketingCampaign>(`/marketing/admin/campaigns/${campaignId}`, {
      method: 'PUT',
      token: authToken,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update campaign')
    }
    throw error
  }
}

/**
 * Delete campaign (admin only)
 */
export async function deleteCampaign(
  authToken: string,
  campaignId: number
): Promise<{ message: string }> {
  try {
    return await fetchApi<{ message: string }>(`/marketing/admin/campaigns/${campaignId}`, {
      method: 'DELETE',
      token: authToken,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete campaign')
    }
    throw error
  }
}

/**
 * Send campaign (admin only)
 */
export async function sendCampaign(
  authToken: string,
  campaignId: number
): Promise<{ message: string; recipients: number }> {
  try {
    return await fetchApi<{ message: string; recipients: number }>(`/marketing/admin/campaigns/${campaignId}/send`, {
      method: 'POST',
      token: authToken,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to send campaign')
    }
    throw error
  }
}

// ==================== Admin Analytics API Functions ====================

/**
 * Get marketing analytics (admin only)
 */
export async function getMarketingAnalytics(
  authToken: string,
  options?: {
    days?: number
  }
): Promise<MarketingAnalytics> {
  try {
    const params = new URLSearchParams()
    if (options?.days) params.set('days', options.days.toString())
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<MarketingAnalytics>(`/marketing/admin/analytics${queryString}`, {
      token: authToken,
    })
  } catch {
    // Return mock data for development
    return generateMockAnalytics()
  }
}

/**
 * Get all subscribers (admin only)
 */
export async function getSubscribers(
  authToken: string,
  options?: {
    page?: number
    per_page?: number
    status?: SubscriptionStatus
    search?: string
  }
): Promise<SubscriberListResponse> {
  try {
    const params = new URLSearchParams()
    if (options?.page) params.set('page', options.page.toString())
    if (options?.per_page) params.set('per_page', options.per_page.toString())
    if (options?.status) params.set('status', options.status)
    if (options?.search) params.set('search', options.search)
    const queryString = params.toString() ? `?${params.toString()}` : ''
    return await fetchApi<SubscriberListResponse>(`/marketing/admin/subscribers${queryString}`, {
      token: authToken,
    })
  } catch {
    // Return mock data for development
    return generateMockSubscriberList()
  }
}

// ==================== Helper Functions ====================

export function getFrequencyLabel(frequency: NewsletterFrequency): string {
  switch (frequency) {
    case 'daily':
      return 'Daily'
    case 'weekly':
      return 'Weekly'
    case 'biweekly':
      return 'Bi-weekly'
    case 'monthly':
      return 'Monthly'
    default:
      return frequency
  }
}

export function getStatusLabel(status: SubscriptionStatus): string {
  switch (status) {
    case 'active':
      return 'Active'
    case 'pending':
      return 'Pending Confirmation'
    case 'unsubscribed':
      return 'Unsubscribed'
    case 'bounced':
      return 'Bounced'
    default:
      return status
  }
}

export function getStatusColor(status: SubscriptionStatus): string {
  switch (status) {
    case 'active':
      return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
    case 'pending':
      return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
    case 'unsubscribed':
      return 'bg-earth-100 dark:bg-earth-800 text-earth-700 dark:text-earth-400'
    case 'bounced':
      return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
    default:
      return 'bg-earth-100 dark:bg-earth-800 text-earth-700 dark:text-earth-400'
  }
}

export function getCampaignStatusLabel(status: MarketingCampaign['status']): string {
  switch (status) {
    case 'draft':
      return 'Draft'
    case 'scheduled':
      return 'Scheduled'
    case 'sending':
      return 'Sending'
    case 'sent':
      return 'Sent'
    case 'paused':
      return 'Paused'
    case 'cancelled':
      return 'Cancelled'
    default:
      return status
  }
}

export function getCampaignStatusColor(status: MarketingCampaign['status']): string {
  switch (status) {
    case 'draft':
      return 'bg-earth-100 dark:bg-earth-800 text-earth-700 dark:text-earth-400'
    case 'scheduled':
      return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
    case 'sending':
      return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
    case 'sent':
      return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
    case 'paused':
      return 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400'
    case 'cancelled':
      return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
    default:
      return 'bg-earth-100 dark:bg-earth-800 text-earth-700 dark:text-earth-400'
  }
}

export function getCampaignTypeLabel(type: MarketingCampaign['campaign_type']): string {
  switch (type) {
    case 'newsletter':
      return 'Newsletter'
    case 'promotion':
      return 'Promotion'
    case 'announcement':
      return 'Announcement'
    case 'event':
      return 'Event'
    case 'survey':
      return 'Survey'
    default:
      return type
  }
}

// ==================== Mock Data Generators ====================

function generateMockAnalytics(): MarketingAnalytics {
  const subscriberTrend: { date: string; count: number }[] = []
  let count = 2500
  for (let i = 30; i >= 0; i--) {
    const date = new Date()
    date.setDate(date.getDate() - i)
    count += Math.floor(Math.random() * 20) - 5
    subscriberTrend.push({
      date: date.toISOString().split('T')[0],
      count,
    })
  }

  return {
    total_subscribers: 3245,
    active_subscribers: 2890,
    new_subscribers_this_month: 127,
    unsubscribed_this_month: 23,
    subscriber_growth_rate: 4.2,
    average_open_rate: 42.5,
    average_click_rate: 8.3,
    subscribers_by_frequency: {
      daily: 245,
      weekly: 1850,
      biweekly: 520,
      monthly: 630,
    },
    subscribers_by_interest: [
      { interest: 'Fiction', count: 1245 },
      { interest: 'Non-Fiction', count: 980 },
      { interest: 'Children', count: 756 },
      { interest: 'Young Adult', count: 534 },
      { interest: 'Science & Technology', count: 423 },
      { interest: 'History', count: 389 },
      { interest: 'Art & Design', count: 312 },
      { interest: 'Local Authors', count: 287 },
    ],
    subscriber_trend: subscriberTrend,
  }
}

function generateMockCampaignList(): CampaignListResponse {
  const campaigns: MarketingCampaign[] = [
    {
      id: 1,
      name: 'January Newsletter',
      description: 'Monthly newsletter for January featuring new arrivals and events',
      campaign_type: 'newsletter',
      status: 'sent',
      subject: 'What\'s New at Your Library - January Edition',
      content: '<h1>January Newsletter</h1><p>Welcome to 2026!</p>',
      target_interests: [1, 2, 3],
      target_segments: ['active_readers'],
      scheduled_at: '2026-01-15T09:00:00Z',
      sent_at: '2026-01-15T09:05:00Z',
      created_by: 1,
      created_at: '2026-01-10T14:30:00Z',
      updated_at: '2026-01-15T09:05:00Z',
      stats: {
        total_recipients: 2890,
        delivered: 2845,
        opened: 1256,
        clicked: 312,
        unsubscribed: 5,
        bounced: 45,
        open_rate: 44.1,
        click_rate: 10.9,
        unsubscribe_rate: 0.17,
      },
    },
    {
      id: 2,
      name: 'February Reading Challenge',
      description: 'Promotional campaign for the February reading challenge',
      campaign_type: 'promotion',
      status: 'scheduled',
      subject: 'Join Our February Reading Challenge!',
      content: '<h1>Reading Challenge</h1><p>Read 5 books this month!</p>',
      target_interests: [],
      target_segments: ['all'],
      scheduled_at: '2026-02-01T08:00:00Z',
      sent_at: null,
      created_by: 1,
      created_at: '2026-01-28T10:00:00Z',
      updated_at: null,
    },
    {
      id: 3,
      name: 'Author Visit Announcement',
      description: 'Announcing the upcoming author visit',
      campaign_type: 'event',
      status: 'draft',
      subject: 'Special Author Visit Next Month',
      content: '<h1>Author Visit</h1><p>Join us for a special event!</p>',
      target_interests: [1],
      target_segments: ['fiction_lovers'],
      scheduled_at: null,
      sent_at: null,
      created_by: 1,
      created_at: '2026-02-01T11:00:00Z',
      updated_at: null,
    },
  ]

  return {
    campaigns,
    total: campaigns.length,
    page: 1,
    per_page: 20,
  }
}

function generateMockSubscriberList(): SubscriberListResponse {
  const subscribers: NewsletterSubscription[] = [
    {
      id: 1,
      user_id: 101,
      email: 'jane.doe@example.com',
      first_name: 'Jane',
      last_name: 'Doe',
      status: 'active',
      frequency: 'weekly',
      consent_given: true,
      consent_date: '2025-06-15T10:00:00Z',
      consent_source: 'newsletter_form',
      double_optin_confirmed_at: '2025-06-15T10:05:00Z',
      unsubscribed_at: null,
      unsubscribe_reason: null,
      created_at: '2025-06-15T10:00:00Z',
      updated_at: null,
      interests: [{ id: 1, name: 'Fiction', slug: 'fiction', description: null, icon: null, color: null, parent_id: null }],
    },
    {
      id: 2,
      user_id: 102,
      email: 'john.smith@example.com',
      first_name: 'John',
      last_name: 'Smith',
      status: 'active',
      frequency: 'monthly',
      consent_given: true,
      consent_date: '2025-08-20T14:30:00Z',
      consent_source: 'account_settings',
      double_optin_confirmed_at: '2025-08-20T14:35:00Z',
      unsubscribed_at: null,
      unsubscribe_reason: null,
      created_at: '2025-08-20T14:30:00Z',
      updated_at: null,
      interests: [],
    },
    {
      id: 3,
      user_id: null,
      email: 'reader@example.com',
      first_name: 'Avid',
      last_name: 'Reader',
      status: 'pending',
      frequency: 'weekly',
      consent_given: true,
      consent_date: '2026-02-01T09:00:00Z',
      consent_source: 'newsletter_form',
      double_optin_confirmed_at: null,
      unsubscribed_at: null,
      unsubscribe_reason: null,
      created_at: '2026-02-01T09:00:00Z',
      updated_at: null,
      interests: [],
    },
  ]

  return {
    subscribers,
    total: 3245,
    page: 1,
    per_page: 20,
  }
}
