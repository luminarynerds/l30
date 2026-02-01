import { fetchApi } from '@/lib/api-client'

// ==================== Branch Types ====================

export type BranchType = 'main' | 'branch' | 'bookmobile' | 'kiosk' | 'digital_only' | 'outreach'
export type BranchStatus = 'open' | 'closed' | 'renovating' | 'temporary_closed' | 'planned'

export interface Branch {
  id: number
  library_system_id: number
  region_id: number | null
  code: string
  name: string
  short_name: string | null
  branch_type: BranchType
  status: BranchStatus
  phone: string | null
  fax: string | null
  email: string | null
  website: string | null
  address_line1: string | null
  address_line2: string | null
  city: string | null
  state: string | null
  zip_code: string | null
  country: string
  latitude: number | null
  longitude: number | null
  square_footage: number | null
  parking_spaces: number | null
  is_ada_accessible: boolean
  has_meeting_rooms: boolean
  has_computer_lab: boolean
  has_makerspace: boolean
  has_drive_through: boolean
  has_book_drop: boolean
  has_self_checkout: boolean
  ils_location_code: string | null
  display_order: number
  branch_manager_id: number | null
  opened_date: string | null
  closed_date: string | null
  created_at: string
  updated_at: string | null
}

export interface BranchHours {
  id: number
  branch_id: number
  day_of_week: string
  open_time: string | null
  close_time: string | null
  is_closed: boolean
  notes: string | null
}

export interface BranchWithDistance extends Branch {
  distance_miles: number | null
}

// ==================== Branch Functions ====================

/**
 * List all branches with optional filters.
 */
export async function listBranches(params?: {
  library_system_id?: number
  region_id?: number
  branch_type?: BranchType
  status?: BranchStatus
  active_only?: boolean
}): Promise<Branch[]> {
  const searchParams = new URLSearchParams()
  if (params?.library_system_id) searchParams.set('library_system_id', String(params.library_system_id))
  if (params?.region_id) searchParams.set('region_id', String(params.region_id))
  if (params?.branch_type) searchParams.set('branch_type', params.branch_type)
  if (params?.status) searchParams.set('status', params.status)
  if (params?.active_only !== undefined) searchParams.set('active_only', String(params.active_only))

  const query = searchParams.toString()
  return fetchApi<Branch[]>(`/api/v1/branches${query ? `?${query}` : ''}`)
}

/**
 * Get a single branch by ID.
 */
export async function getBranch(branchId: number): Promise<Branch> {
  return fetchApi<Branch>(`/api/v1/branches/${branchId}`)
}

/**
 * Get branch hours for a specific branch.
 */
export async function getBranchHours(branchId: number): Promise<BranchHours[]> {
  return fetchApi<BranchHours[]>(`/api/v1/branches/${branchId}/hours`)
}

// ==================== Geolocation Utilities ====================

/**
 * Calculate distance between two points using Haversine formula.
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 3958.8 // Earth's radius in miles

  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return R * c
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180)
}

/**
 * Get user's current position using the Geolocation API.
 */
export function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser'))
      return
    }

    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 300000, // Cache for 5 minutes
    })
  })
}

/**
 * Sort branches by distance from a given location.
 */
export function sortBranchesByDistance(
  branches: Branch[],
  userLat: number,
  userLon: number
): BranchWithDistance[] {
  return branches
    .map((branch) => ({
      ...branch,
      distance_miles:
        branch.latitude && branch.longitude
          ? calculateDistance(userLat, userLon, branch.latitude, branch.longitude)
          : null,
    }))
    .sort((a, b) => {
      // Branches without coordinates go to the end
      if (a.distance_miles === null && b.distance_miles === null) return 0
      if (a.distance_miles === null) return 1
      if (b.distance_miles === null) return -1
      return a.distance_miles - b.distance_miles
    })
}

/**
 * Format a branch's full address.
 */
export function formatBranchAddress(branch: Branch): string {
  const parts = [
    branch.address_line1,
    branch.address_line2,
    branch.city && branch.state ? `${branch.city}, ${branch.state}` : branch.city || branch.state,
    branch.zip_code,
  ].filter(Boolean)

  return parts.join(', ')
}

/**
 * Get a label for branch type.
 */
export function getBranchTypeLabel(type: BranchType): string {
  const labels: Record<BranchType, string> = {
    main: 'Main Library',
    branch: 'Branch',
    bookmobile: 'Bookmobile',
    kiosk: 'Kiosk',
    digital_only: 'Digital Only',
    outreach: 'Outreach',
  }
  return labels[type] || type
}

/**
 * Check if a branch is currently open based on hours.
 */
export function isBranchOpen(hours: BranchHours[]): boolean {
  const now = new Date()
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const todayName = dayNames[now.getDay()]

  const todayHours = hours.find((h) => h.day_of_week === todayName)
  if (!todayHours || todayHours.is_closed || !todayHours.open_time || !todayHours.close_time) {
    return false
  }

  const currentTime = now.toTimeString().slice(0, 5)
  return currentTime >= todayHours.open_time && currentTime <= todayHours.close_time
}
