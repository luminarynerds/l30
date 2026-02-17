import { fetchApi } from '@/lib/api-client'

// ==================== Training Types ====================

export interface TrainingModule {
  id: number
  title: string
  duration_minutes: number
  category?: string | null
}

// ==================== Training Service Functions ====================

/**
 * Fetch all available training modules for form population
 */
export async function getTrainingModules(token: string): Promise<TrainingModule[]> {
  try {
    return await fetchApi<TrainingModule[]>('/staff/training/modules', {
      token,
    })
  } catch (error) {
    console.error('Failed to fetch training modules:', error)
    return [] // Graceful fallback to empty array
  }
}
