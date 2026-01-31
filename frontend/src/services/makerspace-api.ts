import { fetchApi, isApiError } from '@/lib/api-client'

// ==================== Types ====================

export type ResourceType =
  | '3d_printer'
  | 'laser_cutter'
  | 'cnc_router'
  | 'vinyl_cutter'
  | 'embroidery_machine'
  | 'sewing_machine'
  | 'soldering_station'
  | 'electronics_workbench'
  | 'woodworking_station'
  | 'recording_studio'
  | 'video_editing_station'
  | 'vr_station'
  | 'other'

export type ResourceStatus = 'available' | 'in_use' | 'maintenance' | 'out_of_order' | 'reserved' | 'retired'

export type ReservationStatus = 'pending' | 'confirmed' | 'checked_in' | 'completed' | 'cancelled' | 'no_show' | 'expired'

export type JobStatus =
  | 'submitted'
  | 'pending_review'
  | 'rejected'
  | 'approved'
  | 'queued'
  | 'in_progress'
  | 'paused'
  | 'failed'
  | 'completed'
  | 'ready_pickup'
  | 'picked_up'
  | 'cancelled'

export type CertificationStatus = 'pending' | 'active' | 'expired' | 'suspended' | 'revoked'

export type PaymentStatus = 'pending' | 'paid' | 'waived' | 'refunded' | 'failed'

export interface MakerspaceResource {
  id: number
  name: string
  description: string | null
  resource_type: ResourceType
  location: string | null
  asset_tag: string | null
  status: ResourceStatus
  requires_certification: boolean
  certification_type_id: number | null
  minimum_age: number
  hourly_cost: string
  setup_fee: string
  max_reservation_hours: number
  min_reservation_hours: number
  available_from: string
  available_until: string
  available_days: number[]
  build_volume_x: number | null
  build_volume_y: number | null
  build_volume_z: number | null
  supported_materials: string | null
  supported_file_formats: string | null
  image_url: string | null
  total_reservations: number
  total_hours_used: string
  total_revenue: string
  last_maintenance_date: string | null
  next_maintenance_date: string | null
  is_active: boolean
  created_at: string
}

export interface ResourceSummary {
  id: number
  name: string
  resource_type: ResourceType
  status: ResourceStatus
  location: string | null
  hourly_cost: string
  requires_certification: boolean
  certification_type_id: number | null
}

export interface TimeSlot {
  start_time: string
  end_time: string
  is_available: boolean
  reservation_id: number | null
}

export interface AvailabilityResponse {
  resource_id: number
  date: string
  slots: TimeSlot[]
}

export interface CertificationType {
  id: number
  name: string
  description: string | null
  training_duration_hours: string
  requires_safety_quiz: boolean
  passing_score: number
  validity_months: number
  certification_fee: string
  renewal_fee: string
  training_materials_url: string | null
  safety_video_url: string | null
  is_active: boolean
  created_at: string
}

export interface Certification {
  id: number
  user_id: number
  certification_type_id: number
  status: CertificationStatus
  training_completed_at: string | null
  quiz_score: number | null
  quiz_attempts: number
  certified_at: string | null
  expires_at: string | null
  certified_by_id: number | null
  suspended_at: string | null
  suspended_reason: string | null
  renewal_count: number
  notes: string | null
  created_at: string
  certification_type_name?: string
  user_name?: string
}

export interface Reservation {
  id: number
  user_id: number | null
  resource_id: number
  status: ReservationStatus
  start_time: string
  end_time: string
  checked_in_at: string | null
  checked_out_at: string | null
  project_name: string | null
  project_description: string | null
  estimated_cost: string
  actual_cost: string | null
  consumables_cost: string
  payment_status: PaymentStatus
  notes: string | null
  created_at: string
  user_name?: string
  user_email?: string
  resource_name?: string
  resource_type?: ResourceType
}

export interface ReservationCreate {
  resource_id: number
  start_time: string
  end_time: string
  project_name?: string
  project_description?: string
  notes?: string
}

export interface Job {
  id: number
  job_number: string
  user_id: number | null
  resource_id: number | null
  status: JobStatus
  priority: 'low' | 'normal' | 'high' | 'urgent'
  queue_position: number | null
  project_name: string
  project_description: string | null
  file_name: string | null
  file_size_bytes: number | null
  file_format: string | null
  material_type: string | null
  material_color: string | null
  infill_percentage: number | null
  layer_height: string | null
  supports_needed: boolean
  estimated_print_time_minutes: number | null
  estimated_material_grams: string | null
  actual_print_time_minutes: number | null
  actual_material_grams: string | null
  estimated_cost: string
  actual_cost: string | null
  material_cost: string
  machine_time_cost: string
  payment_status: PaymentStatus
  rejection_reason: string | null
  contact_email: string | null
  contact_phone: string | null
  notes: string | null
  created_at: string
  user_name?: string
  user_email?: string
  resource_name?: string
}

export interface JobCreate {
  resource_id?: number
  project_name: string
  project_description?: string
  material_type?: string
  material_color?: string
  infill_percentage?: number
  layer_height?: string
  supports_needed?: boolean
  contact_email?: string
  contact_phone?: string
  notes?: string
}

export interface CostEstimate {
  machine_time_hours: string
  machine_time_cost: string
  consumables_cost: string
  setup_fee: string
  total_cost: string
  breakdown: Array<{ item: string; cost: string }>
}

export interface QueueItem {
  position: number
  job_number: string
  status: string
  estimated_time_minutes: number | null
  resource_name: string | null
  submitted_at: string | null
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  per_page: number
}

// ==================== Resource Functions ====================

export async function getResources(params?: {
  resource_type?: ResourceType
  status?: ResourceStatus
  page?: number
  per_page?: number
}): Promise<PaginatedResponse<ResourceSummary>> {
  const searchParams = new URLSearchParams()
  if (params?.resource_type) searchParams.set('resource_type', params.resource_type)
  if (params?.status) searchParams.set('status', params.status)
  if (params?.page) searchParams.set('page', String(params.page))
  if (params?.per_page) searchParams.set('per_page', String(params.per_page))

  const query = searchParams.toString()
  return await fetchApi<PaginatedResponse<ResourceSummary>>(
    `/makerspace/resources${query ? `?${query}` : ''}`
  )
}

export async function getResource(resourceId: number): Promise<MakerspaceResource> {
  return await fetchApi<MakerspaceResource>(`/makerspace/resources/${resourceId}`)
}

export async function getResourceAvailability(
  resourceId: number,
  date: string,
  slotDurationMinutes = 60
): Promise<AvailabilityResponse> {
  return await fetchApi<AvailabilityResponse>(
    `/makerspace/resources/${resourceId}/availability?target_date=${date}&slot_duration_minutes=${slotDurationMinutes}`
  )
}

export async function getResourceTypes(): Promise<Array<{ value: string; label: string }>> {
  return await fetchApi<Array<{ value: string; label: string }>>('/makerspace/resource-types')
}

// ==================== Certification Functions ====================

export async function getCertificationTypes(): Promise<CertificationType[]> {
  return await fetchApi<CertificationType[]>('/makerspace/certifications/types')
}

export async function getCertificationType(typeId: number): Promise<CertificationType> {
  return await fetchApi<CertificationType>(`/makerspace/certifications/types/${typeId}`)
}

export async function getMyCertifications(
  token: string,
  status?: CertificationStatus
): Promise<Certification[]> {
  const params = status ? `?status=${status}` : ''
  return await fetchApi<Certification[]>(`/makerspace/my/certifications${params}`, { token })
}

export async function enrollInCertification(
  token: string,
  certificationTypeId: number
): Promise<Certification> {
  return await fetchApi<Certification>(`/makerspace/certifications/enroll/${certificationTypeId}`, {
    method: 'POST',
    token,
  })
}

export async function completeTraining(
  token: string,
  certificationId: number
): Promise<Certification> {
  return await fetchApi<Certification>(
    `/makerspace/certifications/${certificationId}/complete-training`,
    {
      method: 'POST',
      token,
    }
  )
}

export async function submitQuiz(
  token: string,
  certificationId: number,
  answers: Record<string, string | number>
): Promise<{ score: number; passed: boolean; passing_score: number; feedback?: Record<string, string> }> {
  return await fetchApi(`/makerspace/certifications/${certificationId}/submit-quiz`, {
    method: 'POST',
    token,
    body: { answers },
  })
}

// ==================== Reservation Functions ====================

export async function getMyReservations(
  token: string,
  params?: {
    status?: ReservationStatus
    start_date?: string
    end_date?: string
    page?: number
    per_page?: number
  }
): Promise<PaginatedResponse<Reservation>> {
  const searchParams = new URLSearchParams()
  if (params?.status) searchParams.set('status', params.status)
  if (params?.start_date) searchParams.set('start_date', params.start_date)
  if (params?.end_date) searchParams.set('end_date', params.end_date)
  if (params?.page) searchParams.set('page', String(params.page))
  if (params?.per_page) searchParams.set('per_page', String(params.per_page))

  const query = searchParams.toString()
  return await fetchApi<PaginatedResponse<Reservation>>(
    `/makerspace/my/reservations${query ? `?${query}` : ''}`,
    { token }
  )
}

export async function createReservation(
  token: string,
  data: ReservationCreate
): Promise<Reservation> {
  try {
    return await fetchApi<Reservation>('/makerspace/reservations', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to create reservation')
    }
    throw error
  }
}

export async function getReservation(token: string, reservationId: number): Promise<Reservation> {
  return await fetchApi<Reservation>(`/makerspace/reservations/${reservationId}`, { token })
}

export async function cancelReservation(
  token: string,
  reservationId: number,
  reason?: string
): Promise<void> {
  const params = reason ? `?reason=${encodeURIComponent(reason)}` : ''
  await fetchApi(`/makerspace/reservations/${reservationId}${params}`, {
    method: 'DELETE',
    token,
    skipJsonParse: true,
  })
}

// ==================== Job Queue Functions ====================

export async function getMyJobs(
  token: string,
  params?: {
    status?: JobStatus
    page?: number
    per_page?: number
  }
): Promise<PaginatedResponse<Job>> {
  const searchParams = new URLSearchParams()
  if (params?.status) searchParams.set('status', params.status)
  if (params?.page) searchParams.set('page', String(params.page))
  if (params?.per_page) searchParams.set('per_page', String(params.per_page))

  const query = searchParams.toString()
  return await fetchApi<PaginatedResponse<Job>>(
    `/makerspace/my/jobs${query ? `?${query}` : ''}`,
    { token }
  )
}

export async function submitJob(token: string, data: JobCreate): Promise<Job> {
  try {
    return await fetchApi<Job>('/makerspace/jobs', {
      method: 'POST',
      token,
      body: data,
    })
  } catch (error) {
    if (isApiError(error)) {
      throw new Error(error.detail || 'Failed to submit job')
    }
    throw error
  }
}

export async function uploadJobFile(
  token: string,
  jobId: number,
  file: File
): Promise<{ message: string; file_name: string; file_size: number }> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(
    `${import.meta.env.VITE_API_URL || '/api/v1'}/makerspace/jobs/upload?job_id=${jobId}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to upload file')
  }

  return response.json()
}

export async function getJob(token: string, jobId: number): Promise<Job> {
  return await fetchApi<Job>(`/makerspace/jobs/${jobId}`, { token })
}

export async function getJobByNumber(token: string, jobNumber: string): Promise<Job> {
  return await fetchApi<Job>(`/makerspace/jobs/number/${jobNumber}`, { token })
}

export async function cancelJob(token: string, jobId: number, reason?: string): Promise<void> {
  const params = reason ? `?reason=${encodeURIComponent(reason)}` : ''
  await fetchApi(`/makerspace/jobs/${jobId}${params}`, {
    method: 'DELETE',
    token,
    skipJsonParse: true,
  })
}

export async function getQueueStatus(resourceId?: number): Promise<{ queue: QueueItem[]; total_jobs: number }> {
  const params = resourceId ? `?resource_id=${resourceId}` : ''
  return await fetchApi(`/makerspace/queue${params}`)
}

// ==================== Cost Calculation ====================

export async function calculateCost(
  resourceId: number,
  durationHours: number,
  consumables?: Array<{ consumable_id: number; quantity_used: number }>
): Promise<CostEstimate> {
  return await fetchApi<CostEstimate>('/makerspace/calculate-cost', {
    method: 'POST',
    body: {
      resource_id: resourceId,
      duration_hours: durationHours,
      consumables,
    },
  })
}

// ==================== Helper Functions ====================

export function getStatusColor(status: ResourceStatus | ReservationStatus | JobStatus): string {
  const colors: Record<string, string> = {
    available: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    in_use: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    maintenance: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    out_of_order: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    reserved: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    retired: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
    pending: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    confirmed: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    checked_in: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    completed: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    cancelled: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
    no_show: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    expired: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
    submitted: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    pending_review: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    rejected: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    approved: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    queued: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    in_progress: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    paused: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
    failed: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    ready_pickup: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    picked_up: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  }
  return colors[status] || 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400'
}

export function formatResourceType(type: ResourceType): string {
  const labels: Record<ResourceType, string> = {
    '3d_printer': '3D Printer',
    laser_cutter: 'Laser Cutter',
    cnc_router: 'CNC Router',
    vinyl_cutter: 'Vinyl Cutter',
    embroidery_machine: 'Embroidery Machine',
    sewing_machine: 'Sewing Machine',
    soldering_station: 'Soldering Station',
    electronics_workbench: 'Electronics Workbench',
    woodworking_station: 'Woodworking Station',
    recording_studio: 'Recording Studio',
    video_editing_station: 'Video Editing Station',
    vr_station: 'VR Station',
    other: 'Other',
  }
  return labels[type] || type
}

export function formatStatus(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
}
