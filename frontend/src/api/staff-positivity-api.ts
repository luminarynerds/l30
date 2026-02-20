/**
 * Staff Positivity Hub API Client
 * Handles all positivity entry CRUD operations
 */

export interface PositivityEntry {
  id: number
  entry_type: string
  text: string
  created_at: string
  updated_at: string
  created_by_name?: string
}

export interface PositivityDigest {
  feedback: number
  win: number
  program: number
  thank_you: number
  compliment: number
  story: number
  appreciation: number
  total: number
}

export interface PositivityListResponse {
  entries: PositivityEntry[]
  total: number
  page: number
  per_page: number
  pages: number
}

const API_BASE = `/api/v1/staff/positivity`

/**
 * Create a new positivity entry
 */
export async function createPositivityEntry(
  entryType: string,
  text: string
): Promise<PositivityEntry> {
  const response = await fetch(`${API_BASE}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      entry_type: entryType,
      text,
    }),
  })

  if (!response.ok) {
    throw new Error(`Failed to create positivity entry: ${response.statusText}`)
  }

  return response.json()
}

/**
 * List positivity entries with optional filtering
 */
export async function listPositivityEntries(
  page: number = 1,
  perPage: number = 20,
  entryType?: string
): Promise<PositivityListResponse> {
  const params = new URLSearchParams({
    page: page.toString(),
    per_page: perPage.toString(),
  })

  if (entryType) {
    params.append('entry_type', entryType)
  }

  const response = await fetch(`${API_BASE}?${params}`, {
    method: 'GET',
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch positivity entries: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Get positivity digest (monthly statistics)
 */
export async function getPositivityDigest(days: number = 30): Promise<PositivityDigest> {
  const params = new URLSearchParams({
    days: days.toString(),
  })

  const response = await fetch(`${API_BASE}/digest?${params}`, {
    method: 'GET',
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch positivity digest: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Get a single positivity entry by ID
 */
export async function getPositivityEntry(entryId: number): Promise<PositivityEntry> {
  const response = await fetch(`${API_BASE}/${entryId}`, {
    method: 'GET',
  })

  if (!response.ok) {
    throw new Error(`Failed to fetch positivity entry: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Delete a positivity entry by ID
 */
export async function deletePositivityEntry(entryId: number): Promise<void> {
  const response = await fetch(`${API_BASE}/${entryId}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    throw new Error(`Failed to delete positivity entry: ${response.statusText}`)
  }
}
