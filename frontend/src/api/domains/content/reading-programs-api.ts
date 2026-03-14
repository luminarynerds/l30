import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== Reading Programs Types ====================

export interface ReadingProgram {
  id: number
  name: string
  description: string | null
  program_type: 'summer' | 'winter' | 'year_round' | 'special'
  age_group: string | null
  target_age_min: number | null
  target_age_max: number | null
  start_date: string
  end_date: string
  reading_goal_type: string | null // 'minutes', 'books', 'pages'
  reading_goal_value: number | null
  is_active: boolean
  created_at: string
  created_by_id: number | null
  registration_count: number
  total_minutes_read: number
  total_books_read: number
}

export interface ReadingProgramsResult {
  items: ReadingProgram[]
  total: number
  limit: number
  offset: number
}

export interface ReadingProgramFilters {
  active_only?: boolean
  program_type?: 'summer' | 'winter' | 'year_round' | 'special' | undefined
}

export interface ReadingRegistrationCreate {
  program_id: number
  goal_target?: number | undefined
}

export interface ReadingRegistration {
  id: number
  user_id: number
  program_id: number
  registered_at: string
  goal_target: number | null
  total_minutes: number
  total_books: number
  total_pages: number
  progress_percentage: number
}

export interface ProgramProgress {
  registration: ReadingRegistration
  program: ReadingProgram
  log_entries: ReadingLogEntry[]
  achievements: ReadingProgramAchievement[]
  total_minutes: number
  total_books: number
  total_pages: number
  days_participated: number
  completion_percentage: number
}

export interface ReadingLogEntry {
  id: number
  registration_id: number
  logged_at: string
  books_read: number
  minutes_read: number
  pages_read: number
  title: string | null
  author: string | null
  notes: string | null
  rating: number | null
  book_cover_url: string | null
}

export interface ReadingProgramAchievement {
  id: number
  user_id: number
  program_id: number
  badge_id: string
  badge_name: string
  badge_description: string | null
  unlocked_at: string
}

export interface LogEntryWithAchievementsResponse {
  log_entry: ReadingLogEntry
  new_achievements: ReadingProgramAchievement[]
  achievements_earned: number
}

export interface JoinProgramRequest {
  program_id: number
}

export interface LogProgramReadingRequest {
  program_id: number
  book_title?: string
  pages_read?: number
  reading_minutes?: number
  notes?: string
}

// ==================== Reading Programs Functions ====================

export async function getReadingPrograms(filters: ReadingProgramFilters = {}): Promise<ReadingProgram[]> {
  try {
    const params = new URLSearchParams()

    if (filters.active_only) params.set('active_only', 'true')
    if (filters.program_type) params.set('program_type', filters.program_type)

    const response = await fetchApi<ReadingProgramsResult>(`/reading-programs/programs?${params}`)
    return response.items
  } catch {
    throw new Error('Failed to fetch reading programs')
  }
}

export async function getReadingProgram(programId: number): Promise<ReadingProgram> {
  try {
    return await fetchApi<ReadingProgram>(`/reading-programs/programs/${programId}`)
  } catch {
    throw new Error('Failed to fetch reading program')
  }
}

export async function registerForProgram(
  token: string,
  data: ReadingRegistrationCreate
): Promise<ReadingRegistration> {
  try {
    return await fetchApi<ReadingRegistration>('/reading-programs/registrations', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      const detail = error.detail
      const message = typeof detail === 'string'
        ? detail
        : Array.isArray(detail)
          ? detail.map((d: { msg?: string }) => d.msg || String(d)).join('; ')
          : 'Registration failed'
      throw new Error(message)
    }
    throw error
  }
}

export async function getMyRegistrations(token: string): Promise<ReadingRegistration[]> {
  try {
    return await fetchApi<ReadingRegistration[]>('/reading-programs/registrations/my', { token })
  } catch {
    throw new Error('Failed to fetch registrations')
  }
}

export async function createLogEntry(
  token: string,
  data: {
    registration_id: number
    books_read?: number
    minutes_read?: number
    pages_read?: number
    title?: string
    author?: string
    notes?: string
    rating?: number
    book_cover_url?: string
  }
): Promise<ReadingLogEntry> {
  try {
    return await fetchApi<ReadingLogEntry>('/reading-programs/log-entries', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create log entry')
    }
    throw error
  }
}

export async function getProgramProgress(token: string, registrationId: number): Promise<ProgramProgress> {
  try {
    return await fetchApi<ProgramProgress>(`/reading-programs/progress/${registrationId}`, { token })
  } catch {
    throw new Error('Failed to fetch progress')
  }
}

export async function createLogEntryWithAchievements(
  token: string,
  data: {
    registration_id: number
    books_read?: number
    minutes_read?: number
    pages_read?: number
    title?: string
    author?: string
    notes?: string
    rating?: number
    book_cover_url?: string
  }
): Promise<LogEntryWithAchievementsResponse> {
  try {
    return await fetchApi<LogEntryWithAchievementsResponse>('/reading-programs/log-entries-with-achievements', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create log entry with achievements')
    }
    throw error
  }
}

export async function joinProgram(
  token: string,
  data: JoinProgramRequest
): Promise<ReadingRegistration> {
  try {
    return await fetchApi<ReadingRegistration>('/reading-programs/join', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to join program')
    }
    throw error
  }
}

export async function logProgramReading(
  token: string,
  data: LogProgramReadingRequest
): Promise<ReadingLogEntry> {
  try {
    return await fetchApi<ReadingLogEntry>('/reading-programs/log-reading', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to log reading')
    }
    throw error
  }
}

// ==================== Admin Functions ====================

export interface ReadingProgramCreateData {
  name: string
  description?: string
  program_type?: 'summer' | 'winter' | 'year_round' | 'special'
  age_group?: string
  target_age_min?: number
  target_age_max?: number
  start_date: string // ISO date string
  end_date: string // ISO date string
  reading_goal_type?: 'minutes' | 'books' | 'pages'
  reading_goal_value?: number
  is_active?: boolean
}

export async function createReadingProgram(
  token: string,
  data: ReadingProgramCreateData
): Promise<ReadingProgram> {
  try {
    return await fetchApi<ReadingProgram>('/reading-programs/programs', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create program')
    }
    throw error
  }
}

export async function updateReadingProgram(
  token: string,
  programId: number,
  data: ReadingProgramCreateData
): Promise<ReadingProgram> {
  try {
    return await fetchApi<ReadingProgram>(`/reading-programs/programs/${programId}`, {
      method: 'PUT',
      token,
      body: data,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update program')
    }
    throw error
  }
}

export async function deleteReadingProgram(token: string, programId: number): Promise<void> {
  try {
    await fetchApi<void>(`/reading-programs/programs/${programId}`, {
      method: 'DELETE',
      token,
      skipJsonParse: true,
    })
  } catch (error: unknown) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete program')
    }
    throw error
  }
}
