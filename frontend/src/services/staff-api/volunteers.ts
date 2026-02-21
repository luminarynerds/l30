import { fetchApi } from '@/api/fetchApi'

// ==================== Types ====================

export interface VolunteerRoleOption {
  key: string
  label: string
  description: string
}

export interface SkillLevelOption {
  key: string
  label: string
  description: string
}

// ==================== Service Functions ====================

/**
 * Fetch all available volunteer role options for form population
 */
export async function getVolunteerRoles(token?: string): Promise<VolunteerRoleOption[]> {
  try {
    const result = await fetchApi<VolunteerRoleOption[]>('/volunteers/config/roles', {
      ...(token && { token }),
    })
    return result || []
  } catch (error) {
    console.error('Failed to fetch volunteer roles:', error)
    return [] // Graceful fallback to empty array
  }
}

/**
 * Fetch all available skill proficiency levels for form population
 */
export async function getSkillLevels(token?: string): Promise<SkillLevelOption[]> {
  try {
    const result = await fetchApi<SkillLevelOption[]>('/volunteers/config/skill-levels', {
      ...(token && { token }),
    })
    return result || []
  } catch (error) {
    console.error('Failed to fetch skill levels:', error)
    return [] // Graceful fallback to empty array
  }
}
