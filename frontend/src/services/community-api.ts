import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== Community Types ====================

export interface StaffBio {
  id: number
  staff_name: string
  role: string
  bio: string
  photo_url: string | null
  fun_fact: string | null
  favorite_book: string | null
  years_of_service: number | null
  sort_order: number
}

export interface StaffBioCreate {
  staff_name: string
  role: string
  bio: string
  photo_url?: string | null
  fun_fact?: string | null
  favorite_book?: string | null
  years_of_service?: number | null
  is_visible?: boolean
  sort_order?: number
}

export interface StaffBioUpdate {
  staff_name?: string
  role?: string
  bio?: string
  photo_url?: string | null
  fun_fact?: string | null
  favorite_book?: string | null
  years_of_service?: number | null
  is_visible?: boolean
  sort_order?: number
}

export interface ErnieSighting {
  id: number
  location: string
  activity: string
  spotted_at: string
  reported_by: string
  photo_url: string | null
  created_at: string
}

export interface ErnieSightingCreate {
  location: string
  activity: string
  photo_url?: string | null
}

export interface CookieOfTheWeek {
  id: number
  flavor: string
  description: string | null
  week_of: string
  next_friday: string
  set_by: string
  recipe_url: string | null
  is_classic_recipe: boolean
  created_at: string
}

export interface CookieOfTheWeekCreate {
  flavor: string
  description?: string | null
  recipe_url?: string | null
  is_classic_recipe?: boolean
}

// ==================== Community Functions ====================

// Staff Bios
export async function getStaffBios(): Promise<StaffBio[]> {
  try {
    return await fetchApi<StaffBio[]>('/community/staff')
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch staff bios')
    }
    throw error
  }
}

export async function getStaffBio(staffId: number): Promise<StaffBio> {
  try {
    return await fetchApi<StaffBio>(`/community/staff/${staffId}`)
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch staff bio')
    }
    throw error
  }
}

export async function createStaffBio(token: string, data: StaffBioCreate): Promise<StaffBio> {
  try {
    return await fetchApi<StaffBio>('/community/admin/staff', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create staff bio')
    }
    throw error
  }
}

export async function updateStaffBio(token: string, staffId: number, data: StaffBioUpdate): Promise<StaffBio> {
  try {
    return await fetchApi<StaffBio>(`/community/admin/staff/${staffId}`, {
      method: 'PUT',
      token,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to update staff bio')
    }
    throw error
  }
}

export async function deleteStaffBio(token: string, staffId: number): Promise<void> {
  try {
    await fetchApi<void>(`/community/admin/staff/${staffId}`, {
      method: 'DELETE',
      token,
      skipJsonParse: true,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to delete staff bio')
    }
    throw error
  }
}

// Ernie Sightings
export async function getLatestErnieSighting(): Promise<ErnieSighting> {
  try {
    return await fetchApi<ErnieSighting>('/community/ernie')
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch Ernie sighting')
    }
    throw error
  }
}

export async function getErnieSightingHistory(): Promise<ErnieSighting[]> {
  try {
    return await fetchApi<ErnieSighting[]>('/community/ernie/history')
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch Ernie history')
    }
    throw error
  }
}

export async function reportErnieSighting(token: string, data: ErnieSightingCreate): Promise<ErnieSighting> {
  try {
    return await fetchApi<ErnieSighting>('/community/admin/ernie', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to report Ernie sighting')
    }
    throw error
  }
}

// Cookie of the Week
export async function getCurrentCookie(): Promise<CookieOfTheWeek> {
  try {
    return await fetchApi<CookieOfTheWeek>('/community/cookie')
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch cookie')
    }
    throw error
  }
}

export async function getCookieHistory(): Promise<CookieOfTheWeek[]> {
  try {
    return await fetchApi<CookieOfTheWeek[]>('/community/cookie/history')
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to fetch cookie history')
    }
    throw error
  }
}

export async function setCookieOfTheWeek(token: string, data: CookieOfTheWeekCreate): Promise<CookieOfTheWeek> {
  try {
    return await fetchApi<CookieOfTheWeek>('/community/admin/cookie', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to set cookie')
    }
    throw error
  }
}
