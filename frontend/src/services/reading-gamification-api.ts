import { API_BASE } from './types'
import { getAccessToken } from '../utils/tokenStore'

// Types
export interface ReadingBalance {
  total_minutes: number
  redeemed_minutes: number
  available_minutes: number
  fine_reduction_value: number
}

export interface ReadingLog {
  id: number
  user_id: number
  minutes: number
  book_title: string | null
  notes: string | null
  status: 'pending' | 'approved' | 'rejected'
  logged_at: string
  reviewed_at: string | null
  reviewed_by: number | null
}

export interface ReadingStats {
  total_minutes: number
  total_books: number
  current_streak: number
  longest_streak: number
  avg_minutes_per_day: number
  favorite_genres: string[]
  reading_by_month: { month: string; minutes: number }[]
}

export interface ReadingAchievement {
  id: number
  name: string
  description: string
  icon: string
  badge_type: 'bronze' | 'silver' | 'gold' | 'platinum'
  requirement_type: string
  requirement_value: number
  earned_at: string | null
  progress: number
  progress_percentage: number
}

export interface CommunityReadingData {
  total_community_minutes: number
  total_readers: number
  active_readers_today: number
  community_goal: number
  community_progress: number
  recent_milestones: { user_name: string; milestone: string; achieved_at: string }[]
}

export interface LeaderboardEntry {
  rank: number
  user_id: number
  user_name: string
  avatar_url: string | null
  minutes_read: number
  books_completed: number
  achievements_count: number
}

export interface ReadingLogCreateData {
  minutes: number
  book_title?: string
  notes?: string
}

// Helper function for authenticated requests
async function authFetch(url: string, options?: RequestInit) {
  const token = getAccessToken()
  const headers: Record<string, string> = {
    ...(options?.headers as Record<string, string> || {}),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`
  if (options?.body) headers['Content-Type'] = 'application/json'

  const res = await fetch(url, { ...options, headers })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(err.detail || 'Request failed')
  }
  return res.status === 204 ? null : res.json()
}

// Reading Balance & Logs
export async function getReadingBalance(): Promise<ReadingBalance> {
  return authFetch(`${API_BASE}/reading/balance`)
}

export async function logReading(data: ReadingLogCreateData): Promise<ReadingLog> {
  return authFetch(`${API_BASE}/reading/log`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function getReadingLogs(params?: {
  status?: string
  page?: number
  per_page?: number
}): Promise<{ items: ReadingLog[]; total: number }> {
  const searchParams = new URLSearchParams()
  if (params?.status) searchParams.set('status', params.status)
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/reading/logs${query}`)
}

// Stats & Achievements
export async function getMyReadingStats(): Promise<ReadingStats> {
  return authFetch(`${API_BASE}/reading/my-stats`)
}

export async function getReadingAchievements(): Promise<ReadingAchievement[]> {
  return authFetch(`${API_BASE}/reading/achievements`)
}

// Community & Leaderboard
export async function getCommunityReadingData(): Promise<CommunityReadingData> {
  return authFetch(`${API_BASE}/reading/community`)
}

export async function getReadingLeaderboard(params?: {
  period?: 'day' | 'week' | 'month' | 'year' | 'all'
  limit?: number
}): Promise<LeaderboardEntry[]> {
  const searchParams = new URLSearchParams()
  if (params?.period) searchParams.set('period', params.period)
  if (params?.limit) searchParams.set('limit', params.limit.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/reading/leaderboard${query}`)
}

// Export & Verification
export async function exportReadingReport(params: {
  format: 'pdf' | 'csv'
  start_date?: string
  end_date?: string
}): Promise<Blob> {
  const token = getAccessToken()
  const searchParams = new URLSearchParams()
  searchParams.set('format', params.format)
  if (params.start_date) searchParams.set('start_date', params.start_date)
  if (params.end_date) searchParams.set('end_date', params.end_date)

  const res = await fetch(`${API_BASE}/reading/export?${searchParams}`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) throw new Error('Export failed')
  return res.blob()
}

export async function verifyReadingCode(code: string): Promise<{ valid: boolean; minutes?: number; message: string }> {
  return authFetch(`${API_BASE}/reading/verify/${encodeURIComponent(code)}`)
}

// Staff Review
export async function getPendingReadingLogs(params?: {
  page?: number
  per_page?: number
}): Promise<{ items: (ReadingLog & { user_name: string })[]; total: number }> {
  const searchParams = new URLSearchParams()
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.per_page) searchParams.set('per_page', params.per_page.toString())
  const query = searchParams.toString() ? `?${searchParams}` : ''
  return authFetch(`${API_BASE}/reading/pending${query}`)
}

export async function reviewReadingLog(logId: number, data: { status: 'approved' | 'rejected'; notes?: string }): Promise<ReadingLog> {
  return authFetch(`${API_BASE}/reading/${logId}/review`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function getReadingStatistics(): Promise<{
  total_logs: number
  pending_logs: number
  approved_logs: number
  rejected_logs: number
  total_minutes_logged: number
  avg_minutes_per_log: number
}> {
  return authFetch(`${API_BASE}/reading/stats`)
}
