import { fetchApi } from '@/lib/api-client'

// ==================== Onboarding Types ====================

export interface CheckInPeriod {
  key: string
  label: string
  days_offset?: number | null
}

export interface FeedbackType {
  key: string
  label: string
}

// ==================== Onboarding Service Functions ====================

/**
 * Fetch all available check-in meeting periods for form population
 */
export async function getCheckInPeriods(token: string): Promise<CheckInPeriod[]> {
  try {
    return await fetchApi<CheckInPeriod[]>('/onboarding/config/periods', {
      token,
    })
  } catch (error) {
    console.error('Failed to fetch check-in periods:', error)
    return [] // Graceful fallback to empty array
  }
}

/**
 * Fetch all available feedback types for form population
 */
export async function getFeedbackTypes(token: string): Promise<FeedbackType[]> {
  try {
    return await fetchApi<FeedbackType[]>('/onboarding/config/feedback-types', {
      token,
    })
  } catch (error) {
    console.error('Failed to fetch feedback types:', error)
    return [] // Graceful fallback to empty array
  }
}
