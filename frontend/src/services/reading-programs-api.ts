import { API_BASE } from './types'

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
  achievements: ReadingAchievement[]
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

export interface ReadingAchievement {
  id: number
  user_id: number
  program_id: number
  badge_id: string
  badge_name: string
  badge_description: string | null
  unlocked_at: string
}

// ==================== Reading Programs Functions ====================

export async function getReadingPrograms(filters: ReadingProgramFilters = {}): Promise<ReadingProgram[]> {
  const params = new URLSearchParams()

  if (filters.active_only) params.set('active_only', 'true')
  if (filters.program_type) params.set('program_type', filters.program_type)

  const res = await fetch(`${API_BASE}/reading-programs/programs?${params}`)
  if (!res.ok) throw new Error('Failed to fetch reading programs')
  return res.json()
}

export async function getReadingProgram(programId: number): Promise<ReadingProgram> {
  const res = await fetch(`${API_BASE}/reading-programs/programs/${programId}`)
  if (!res.ok) throw new Error('Failed to fetch reading program')
  return res.json()
}

export async function registerForProgram(
  token: string,
  data: ReadingRegistrationCreate
): Promise<ReadingRegistration> {
  const res = await fetch(`${API_BASE}/reading-programs/registrations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Registration failed' }))
    throw new Error(error.detail || 'Registration failed')
  }
  return res.json()
}

export async function getMyRegistrations(token: string): Promise<ReadingRegistration[]> {
  const res = await fetch(`${API_BASE}/reading-programs/registrations/my`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  if (!res.ok) throw new Error('Failed to fetch registrations')
  return res.json()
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
  const res = await fetch(`${API_BASE}/reading-programs/log-entries`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Failed to create log entry' }))
    throw new Error(error.detail || 'Failed to create log entry')
  }
  return res.json()
}

export async function getProgramProgress(token: string, registrationId: number): Promise<ProgramProgress> {
  const res = await fetch(`${API_BASE}/reading-programs/progress/${registrationId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  if (!res.ok) throw new Error('Failed to fetch progress')
  return res.json()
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
  const res = await fetch(`${API_BASE}/reading-programs/programs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Failed to create program' }))
    throw new Error(error.detail || 'Failed to create program')
  }
  return res.json()
}

export async function updateReadingProgram(
  token: string,
  programId: number,
  data: ReadingProgramCreateData
): Promise<ReadingProgram> {
  const res = await fetch(`${API_BASE}/reading-programs/programs/${programId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Failed to update program' }))
    throw new Error(error.detail || 'Failed to update program')
  }
  return res.json()
}

export async function deleteReadingProgram(token: string, programId: number): Promise<void> {
  const res = await fetch(`${API_BASE}/reading-programs/programs/${programId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Failed to delete program' }))
    throw new Error(error.detail || 'Failed to delete program')
  }
}
