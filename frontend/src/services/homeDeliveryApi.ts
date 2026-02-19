/**
 * HomeDelivery Delivery Service API Client
 */
import { api as baseApi } from './api';

// ============================================================================
// API Client Wrapper (axios-like interface for compatibility)
// ============================================================================

interface RequestConfig {
  params?: Record<string, unknown> | undefined;
  responseType?: 'blob' | undefined;
}

interface AxiosResponse<T> {
  data: T;
}

function buildQueryString(params: Record<string, unknown>): string {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      searchParams.set(key, String(value));
    }
  }
  return searchParams.toString();
}

const api = {
  async get<T = unknown>(url: string, config?: RequestConfig): Promise<AxiosResponse<T>> {
    let fullUrl = url;
    if (config?.params) {
      const qs = buildQueryString(config.params);
      fullUrl = qs ? `${url}?${qs}` : url;
    }

    if (config?.responseType === 'blob') {
      const response = await fetch(fullUrl);
      if (!response.ok) throw new Error('Request failed');
      const blob = await response.blob();
      return { data: blob as unknown as T };
    }

    const data = await baseApi.get(fullUrl) as T;
    return { data };
  },

  async post<T = unknown>(url: string, body?: unknown, config?: RequestConfig): Promise<AxiosResponse<T>> {
    let fullUrl = url;
    if (config?.params) {
      const qs = buildQueryString(config.params);
      fullUrl = qs ? `${url}?${qs}` : url;
    }
    const data = await baseApi.post<T>(fullUrl, body) as T;
    return { data };
  },

  async patch<T = unknown>(url: string, body?: unknown, config?: RequestConfig): Promise<AxiosResponse<T>> {
    let fullUrl = url;
    if (config?.params) {
      const qs = buildQueryString(config.params);
      fullUrl = qs ? `${url}?${qs}` : url;
    }
    const data = await baseApi.patch<T>(fullUrl, body) as T;
    return { data };
  },

  async delete(url: string): Promise<void> {
    await baseApi.delete(url);
  },
};

// ============================================================================
// Types
// ============================================================================

export type HomeDeliveryApplicationStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'denied'
  | 'waitlisted'
  | 'withdrawn';

export type HomeDeliveryEnrollmentStatus =
  | 'active'
  | 'paused'
  | 'suspended'
  | 'terminated';

export type DeliveryFrequency =
  | 'weekly'
  | 'biweekly'
  | 'monthly'
  | 'on_demand';

export type VolunteerStatus =
  | 'active'
  | 'inactive'
  | 'on_leave'
  | 'pending_approval'
  | 'terminated';

export type DeliveryStatus =
  | 'scheduled'
  | 'items_selected'
  | 'packed'
  | 'out_for_delivery'
  | 'delivered'
  | 'delivery_failed'
  | 'picked_up'
  | 'cancelled';

export type RouteStatus =
  | 'draft'
  | 'planned'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface HomeDeliveryApplication {
  id: number;
  patron_id: number;
  patron_name?: string;
  patron_library_card?: string;
  status: HomeDeliveryApplicationStatus;
  reason: string;
  medical_documentation: boolean;
  delivery_address: string;
  delivery_instructions?: string;
  contact_phone: string;
  alternate_contact_name?: string;
  alternate_contact_phone?: string;
  preferred_frequency: DeliveryFrequency;
  preferred_day?: string;
  preferred_time_start?: string;
  preferred_time_end?: string;
  submitted_at: string;
  reviewed_by_id?: number;
  reviewed_by_name?: string;
  reviewed_at?: string;
  review_notes?: string;
  denial_reason?: string;
}

export interface HomeDeliveryEnrollment {
  id: number;
  patron_id: number;
  patron_name?: string;
  patron_library_card?: string;
  application_id?: number;
  status: HomeDeliveryEnrollmentStatus;
  delivery_address: string;
  delivery_instructions?: string;
  contact_phone: string;
  alternate_contact_name?: string;
  alternate_contact_phone?: string;
  delivery_frequency: DeliveryFrequency;
  preferred_day?: string;
  preferred_time_start?: string;
  preferred_time_end?: string;
  next_scheduled_delivery?: string;
  assigned_volunteer_id?: number;
  assigned_volunteer_name?: string;
  enrolled_at: string;
  paused_at?: string;
  pause_reason?: string;
  pause_until?: string;
  total_deliveries: number;
  last_delivery_date?: string;
  reading_preferences?: ReadingPreferenceProfile;
}

export interface ReadingPreferenceProfile {
  id: number;
  enrollment_id: number;
  format_preferences: string[];
  preferred_genres: string[];
  excluded_genres: string[];
  favorite_authors: string[];
  excluded_authors: string[];
  fiction_preference: number;
  content_rating: string;
  language_preference: string;
  interests: string[];
  prefers_large_print: boolean;
  prefers_audiobooks: boolean;
  prefers_short_books: boolean;
  max_pages_preference?: number;
  notes?: string;
  current_series: { series_name: string; last_read_book?: string; next_book?: string }[];
}

export interface DeliveryVolunteer {
  id: number;
  user_id: number;
  user_name?: string;
  user_email?: string;
  status: VolunteerStatus;
  phone: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  has_vehicle: boolean;
  vehicle_type?: string;
  can_transport_large_items: boolean;
  background_check_completed: boolean;
  background_check_date?: string;
  background_check_expiry?: string;
  training_completed: boolean;
  training_date?: string;
  available_days: string[];
  available_time_start?: string;
  available_time_end?: string;
  max_deliveries_per_day: number;
  max_deliveries_per_week: number;
  preferred_areas: string[];
  max_driving_distance?: number;
  total_deliveries: number;
  total_volunteer_hours: number;
  recognition_level: string;
  achievements: { name: string; date: string }[];
  approved_at?: string;
  last_active_at?: string;
  assigned_patrons_count?: number;
}

export interface Delivery {
  id: number;
  enrollment_id: number;
  patron_id?: number;
  patron_name?: string;
  patron_library_card?: string;
  route_id?: number;
  route_name?: string;
  route_order?: number;
  status: DeliveryStatus;
  scheduled_date: string;
  scheduled_time_start?: string;
  scheduled_time_end?: string;
  delivery_address: string;
  delivery_instructions?: string;
  packed_at?: string;
  out_for_delivery_at?: string;
  delivered_at?: string;
  delivery_failed_at?: string;
  failure_reason?: string;
  reschedule_date?: string;
  pickup_requested: boolean;
  picked_up_at?: string;
  items_count: number;
  items_delivered: number;
  items_picked_up: number;
  staff_notes?: string;
  patron_notes?: string;
  volunteer_notes?: string;
  has_feedback?: boolean;
  created_at: string;
  items?: DeliveryItem[];
  feedback?: DeliveryFeedback;
}

export interface DeliveryItem {
  id: number;
  delivery_id: number;
  item_id?: number;
  item_copy_id?: number;
  item_title: string;
  item_author?: string;
  item_format?: string;
  item_barcode?: string;
  status: string;
  checkout_id?: number;
  checked_out_at?: string;
  due_date?: string;
  returned_at?: string;
  return_condition?: string;
  selection_reason?: string;
  patron_requested: boolean;
}

export interface DeliveryRoute {
  id: number;
  name: string;
  date: string;
  status: RouteStatus;
  volunteer_id?: number;
  volunteer_name?: string;
  estimated_duration_minutes?: number;
  estimated_distance_miles?: number;
  optimized_order: number[];
  planned_start_time?: string;
  planned_end_time?: string;
  actual_start_time?: string;
  actual_end_time?: string;
  total_stops: number;
  completed_stops: number;
  total_items: number;
  notes?: string;
  created_by_id?: number;
  created_at: string;
  deliveries?: Delivery[];
}

export interface DeliveryFeedback {
  id: number;
  delivery_id: number;
  overall_rating: number;
  item_satisfaction?: number;
  volunteer_rating?: number;
  timeliness_rating?: number;
  comments?: string;
  item_feedback?: string;
  suggestions_for_next_delivery?: string;
  would_recommend?: boolean;
  requires_follow_up: boolean;
  follow_up_completed: boolean;
  follow_up_notes?: string;
  follow_up_by_name?: string;
  follow_up_at?: string;
  submitted_at: string;
}

export interface VolunteerHourLog {
  id: number;
  volunteer_id: number;
  volunteer_name?: string;
  date: string;
  hours: number;
  activity_type: string;
  delivery_route_id?: number;
  notes?: string;
  verified: boolean;
  verified_by_id?: number;
  verified_by_name?: string;
  verified_at?: string;
}

export interface HomeDeliveryReportSummary {
  total_enrolled_patrons: number;
  active_enrolled_patrons: number;
  pending_applications: number;
  active_volunteers: number;
  total_deliveries_this_month: number;
  total_items_delivered_this_month: number;
  average_delivery_rating?: number;
  total_volunteer_hours_this_month: number;
}

// ============================================================================
// Applications API
// ============================================================================

export async function createHomeDeliveryApplication(data: {
  reason: string;
  medical_documentation?: boolean;
  delivery_address: string;
  delivery_instructions?: string;
  contact_phone: string;
  alternate_contact_name?: string;
  alternate_contact_phone?: string;
  preferred_frequency?: DeliveryFrequency;
  preferred_day?: string;
  preferred_time_start?: string;
  preferred_time_end?: string;
}): Promise<HomeDeliveryApplication> {
  const response = await api.post<HomeDeliveryApplication>('/api/v1/home-delivery/applications', data);
  return response.data;
}

export async function getMyApplications(): Promise<HomeDeliveryApplication[]> {
  const response = await api.get<HomeDeliveryApplication[]>('/api/v1/home-delivery/applications/my');
  return response.data;
}

export async function getMyEnrollment(): Promise<HomeDeliveryEnrollment | null> {
  const response = await api.get<HomeDeliveryEnrollment | null>('/api/v1/home-delivery/enrollment/my');
  return response.data;
}

export async function listApplications(params?: {
  status?: HomeDeliveryApplicationStatus;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{ applications: HomeDeliveryApplication[]; total: number }> {
  const response = await api.get<{ applications: HomeDeliveryApplication[]; total: number }>('/api/v1/home-delivery/staff/applications', { params });
  return response.data;
}

export async function getApplication(id: number): Promise<HomeDeliveryApplication> {
  const response = await api.get<HomeDeliveryApplication>(`/api/v1/home-delivery/staff/applications/${id}`);
  return response.data;
}

export async function reviewApplication(id: number, data: {
  status: HomeDeliveryApplicationStatus;
  review_notes?: string;
  denial_reason?: string;
}): Promise<HomeDeliveryApplication> {
  const response = await api.post<HomeDeliveryApplication>(`/api/v1/home-delivery/staff/applications/${id}/review`, data);
  return response.data;
}

// ============================================================================
// Enrollments API
// ============================================================================

export async function createEnrollment(data: {
  application_id: number;
  delivery_address?: string;
  delivery_instructions?: string;
  contact_phone?: string;
  delivery_frequency?: DeliveryFrequency;
  preferred_day?: string;
  assigned_volunteer_id?: number;
  next_scheduled_delivery?: string;
}): Promise<HomeDeliveryEnrollment> {
  const response = await api.post<HomeDeliveryEnrollment>('/api/v1/home-delivery/staff/enrollments', data);
  return response.data;
}

export async function listEnrollments(params?: {
  status?: HomeDeliveryEnrollmentStatus;
  search?: string;
  volunteer_id?: number;
  upcoming_delivery?: boolean;
  limit?: number;
  offset?: number;
}): Promise<{ enrollments: HomeDeliveryEnrollment[]; total: number }> {
  const response = await api.get<{ enrollments: HomeDeliveryEnrollment[]; total: number }>('/api/v1/home-delivery/staff/enrollments', { params });
  return response.data;
}

export async function getEnrollment(id: number): Promise<HomeDeliveryEnrollment> {
  const response = await api.get<HomeDeliveryEnrollment>(`/api/v1/home-delivery/staff/enrollments/${id}`);
  return response.data;
}

export async function updateEnrollment(id: number, data: Partial<HomeDeliveryEnrollment>): Promise<HomeDeliveryEnrollment> {
  const response = await api.patch<HomeDeliveryEnrollment>(`/api/v1/home-delivery/staff/enrollments/${id}`, data);
  return response.data;
}

export async function updateEnrollmentStatus(id: number, data: {
  status: HomeDeliveryEnrollmentStatus;
  pause_reason?: string;
  pause_until?: string;
  termination_reason?: string;
}): Promise<HomeDeliveryEnrollment> {
  const response = await api.post<HomeDeliveryEnrollment>(`/api/v1/home-delivery/staff/enrollments/${id}/status`, data);
  return response.data;
}

export async function updateReadingPreferences(
  enrollmentId: number,
  data: Partial<ReadingPreferenceProfile>
): Promise<ReadingPreferenceProfile> {
  const response = await api.patch<ReadingPreferenceProfile>(`/api/v1/home-delivery/staff/enrollments/${enrollmentId}/preferences`, data);
  return response.data;
}

// ============================================================================
// Volunteers API
// ============================================================================

export async function registerAsVolunteer(data: {
  user_id: number;
  phone: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  has_vehicle?: boolean;
  vehicle_type?: string;
  can_transport_large_items?: boolean;
  available_days?: string[];
  available_time_start?: string;
  available_time_end?: string;
  max_deliveries_per_day?: number;
  max_deliveries_per_week?: number;
  preferred_areas?: string[];
  max_driving_distance?: number;
}): Promise<DeliveryVolunteer> {
  const response = await api.post<DeliveryVolunteer>('/api/v1/home-delivery/volunteers/register', data);
  return response.data;
}

export async function getMyVolunteerProfile(): Promise<DeliveryVolunteer | null> {
  const response = await api.get<DeliveryVolunteer | null>('/api/v1/home-delivery/volunteers/my-profile');
  return response.data;
}

export async function listVolunteers(params?: {
  status?: VolunteerStatus;
  search?: string;
  available_on?: string;
  limit?: number;
  offset?: number;
}): Promise<{ volunteers: DeliveryVolunteer[]; total: number }> {
  const response = await api.get<{ volunteers: DeliveryVolunteer[]; total: number }>('/api/v1/home-delivery/volunteers', { params });
  return response.data;
}

export async function getVolunteer(id: number): Promise<DeliveryVolunteer> {
  const response = await api.get<DeliveryVolunteer>(`/api/v1/home-delivery/volunteers/${id}`);
  return response.data;
}

export async function updateVolunteerStatus(id: number, data: {
  status: VolunteerStatus;
  background_check_completed?: boolean;
  background_check_date?: string;
  background_check_expiry?: string;
  training_completed?: boolean;
  training_date?: string;
}): Promise<DeliveryVolunteer> {
  const response = await api.post<DeliveryVolunteer>(`/api/v1/home-delivery/volunteers/${id}/status`, data);
  return response.data;
}

export async function getVolunteerHours(
  volunteerId: number,
  params?: { start_date?: string; end_date?: string; verified_only?: boolean }
): Promise<{ logs: VolunteerHourLog[]; total: number; total_hours: number }> {
  const response = await api.get<{ logs: VolunteerHourLog[]; total: number; total_hours: number }>(`/api/v1/home-delivery/volunteers/${volunteerId}/hours`, { params });
  return response.data;
}

export async function logVolunteerHours(volunteerId: number, data: {
  date: string;
  hours: number;
  activity_type: string;
  delivery_route_id?: number;
  notes?: string;
}): Promise<VolunteerHourLog> {
  const response = await api.post<VolunteerHourLog>(`/api/v1/home-delivery/volunteers/${volunteerId}/hours`, data);
  return response.data;
}

export async function verifyVolunteerHours(logId: number): Promise<VolunteerHourLog> {
  const response = await api.post<VolunteerHourLog>(`/api/v1/home-delivery/volunteers/hours/${logId}/verify`);
  return response.data;
}

// ============================================================================
// Deliveries API
// ============================================================================

export async function createDelivery(data: {
  enrollment_id: number;
  scheduled_date: string;
  scheduled_time_start?: string;
  scheduled_time_end?: string;
  route_id?: number;
  staff_notes?: string;
}): Promise<Delivery> {
  const response = await api.post<Delivery>('/api/v1/home-delivery/staff/deliveries', data);
  return response.data;
}

export async function listDeliveries(params?: {
  status?: DeliveryStatus;
  enrollment_id?: number;
  route_id?: number;
  scheduled_from?: string;
  scheduled_to?: string;
  needs_items?: boolean;
  needs_packing?: boolean;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{ deliveries: Delivery[]; total: number }> {
  const response = await api.get<{ deliveries: Delivery[]; total: number }>('/api/v1/home-delivery/staff/deliveries', { params });
  return response.data;
}

export async function getDelivery(id: number): Promise<Delivery> {
  const response = await api.get<Delivery>(`/api/v1/home-delivery/staff/deliveries/${id}`);
  return response.data;
}

export async function updateDeliveryStatus(id: number, data: {
  status: DeliveryStatus;
  volunteer_notes?: string;
  delivery_signature?: string;
  delivery_photo?: string;
  failure_reason?: string;
  reschedule_date?: string;
}): Promise<Delivery> {
  const response = await api.post<Delivery>(`/api/v1/home-delivery/staff/deliveries/${id}/status`, data);
  return response.data;
}

export async function addItemToDelivery(deliveryId: number, data: {
  item_id: number;
  item_copy_id?: number;
  selection_reason?: string;
  patron_requested?: boolean;
}): Promise<DeliveryItem> {
  const response = await api.post<DeliveryItem>(`/api/v1/home-delivery/staff/deliveries/${deliveryId}/items`, data);
  return response.data;
}

export async function removeItemFromDelivery(deliveryId: number, itemId: number): Promise<void> {
  await api.delete(`/api/v1/home-delivery/staff/deliveries/${deliveryId}/items/${itemId}`);
}

export async function updateDelivery(id: number, data: {
  scheduled_date?: string;
  scheduled_time_start?: string;
  scheduled_time_end?: string;
  route_id?: number | null;
  staff_notes?: string;
  patron_notes?: string;
}): Promise<Delivery> {
  const response = await api.patch<Delivery>(`/api/v1/home-delivery/staff/deliveries/${id}`, data);
  return response.data;
}

export async function getDeliveryItems(deliveryId: number): Promise<DeliveryItem[]> {
  const response = await api.get<DeliveryItem[]>(`/api/v1/home-delivery/staff/deliveries/${deliveryId}/items`);
  return response.data;
}

export async function updateDeliveryItem(deliveryId: number, itemId: number, data: {
  status?: string;
  return_condition?: string;
}): Promise<DeliveryItem> {
  const response = await api.patch<DeliveryItem>(`/api/v1/home-delivery/staff/deliveries/${deliveryId}/items/${itemId}`, data);
  return response.data;
}

export async function getMyDeliveries(params?: {
  status?: DeliveryStatus;
  limit?: number;
  offset?: number;
}): Promise<{ deliveries: Delivery[]; total: number }> {
  const response = await api.get<{ deliveries: Delivery[]; total: number }>('/api/v1/home-delivery/deliveries/my', { params });
  return response.data;
}

export async function submitDeliveryFeedback(deliveryId: number, data: {
  overall_rating: number;
  item_satisfaction?: number;
  volunteer_rating?: number;
  timeliness_rating?: number;
  comments?: string;
  item_feedback?: string;
  suggestions_for_next_delivery?: string;
  would_recommend?: boolean;
}): Promise<DeliveryFeedback> {
  const response = await api.post<DeliveryFeedback>(`/api/v1/home-delivery/deliveries/${deliveryId}/feedback`, data);
  return response.data;
}

// ============================================================================
// Routes API
// ============================================================================

export async function createRoute(data: {
  name: string;
  date: string;
  volunteer_id?: number;
  planned_start_time?: string;
  planned_end_time?: string;
  notes?: string;
}): Promise<DeliveryRoute> {
  const response = await api.post<DeliveryRoute>('/api/v1/home-delivery/staff/routes', data);
  return response.data;
}

export async function listRoutes(params?: {
  status?: RouteStatus;
  volunteer_id?: number;
  date_from?: string;
  date_to?: string;
  limit?: number;
  offset?: number;
}): Promise<{ routes: DeliveryRoute[]; total: number }> {
  const response = await api.get<{ routes: DeliveryRoute[]; total: number }>('/api/v1/home-delivery/staff/routes', { params });
  return response.data;
}

export async function getRoute(id: number): Promise<DeliveryRoute> {
  const response = await api.get<DeliveryRoute>(`/api/v1/home-delivery/staff/routes/${id}`);
  return response.data;
}

export async function assignDeliveriesToRoute(routeId: number, deliveryIds: number[]): Promise<DeliveryRoute> {
  const response = await api.post<DeliveryRoute>(`/api/v1/home-delivery/staff/routes/${routeId}/assign-deliveries`, deliveryIds);
  return response.data;
}

export async function optimizeRoute(routeId: number, startLocation?: string): Promise<DeliveryRoute> {
  const response = await api.post<DeliveryRoute>(`/api/v1/home-delivery/staff/routes/${routeId}/optimize`, { start_location: startLocation });
  return response.data;
}

export async function updateRouteStatus(routeId: number, data: {
  status: RouteStatus;
  actual_start_time?: string;
  actual_end_time?: string;
}): Promise<DeliveryRoute> {
  const response = await api.post<DeliveryRoute>(`/api/v1/home-delivery/staff/routes/${routeId}/status`, data);
  return response.data;
}

export async function updateRoute(routeId: number, data: {
  name?: string;
  volunteer_id?: number | null;
  planned_start_time?: string;
  planned_end_time?: string;
  notes?: string;
}): Promise<DeliveryRoute> {
  const response = await api.patch<DeliveryRoute>(`/api/v1/home-delivery/staff/routes/${routeId}`, data);
  return response.data;
}

export async function getReadingPreferences(enrollmentId: number): Promise<ReadingPreferenceProfile> {
  const response = await api.get<ReadingPreferenceProfile>(`/api/v1/home-delivery/staff/enrollments/${enrollmentId}/preferences`);
  return response.data;
}

export interface HomeDeliveryItemRequest {
  id: number;
  enrollment_id: number;
  item_id?: number;
  item_title?: string;
  request_type: 'specific_title' | 'author' | 'subject' | 'genre' | 'surprise_me';
  request_details?: string;
  priority: 'low' | 'medium' | 'high';
  fulfilled: boolean;
  fulfilled_by_delivery_id?: number;
  notes?: string;
  created_at: string;
}

export async function getEnrollmentItemRequests(
  enrollmentId: number,
  params?: { fulfilled?: boolean; limit?: number; offset?: number }
): Promise<{ requests: HomeDeliveryItemRequest[]; total: number }> {
  const response = await api.get<{ requests: HomeDeliveryItemRequest[]; total: number }>(`/api/v1/home-delivery/staff/enrollments/${enrollmentId}/item-requests`, { params });
  return response.data;
}

// ============================================================================
// Reports API
// ============================================================================

export async function getHomeDeliverySummary(): Promise<HomeDeliveryReportSummary> {
  const response = await api.get<HomeDeliveryReportSummary>('/api/v1/home-delivery/reports/summary');
  return response.data;
}

export async function getVolunteerRecognition(): Promise<{
  top_by_hours: { volunteer_id: number; name: string; hours: number; recognition_level: string }[];
  top_by_deliveries: { volunteer_id: number; name: string; deliveries: number; recognition_level: string }[];
  recent_milestones: { volunteer_id: number; volunteer_name: string; milestone: string; total_hours: number }[];
  recognition_levels: Record<string, number>;
}> {
  const response = await api.get<{
    top_by_hours: { volunteer_id: number; name: string; hours: number; recognition_level: string }[];
    top_by_deliveries: { volunteer_id: number; name: string; deliveries: number; recognition_level: string }[];
    recent_milestones: { volunteer_id: number; volunteer_name: string; milestone: string; total_hours: number }[];
    recognition_levels: Record<string, number>;
  }>('/api/v1/home-delivery/reports/volunteer-recognition');
  return response.data;
}

export async function getSatisfactionMetrics(): Promise<{
  overall_ratings: {
    overall?: number;
    item_satisfaction?: number;
    volunteer_rating?: number;
    timeliness_rating?: number;
    total_responses: number;
  };
  would_recommend_rate?: number;
  rating_distribution: Record<number, number>;
  monthly_trend: { period: string; average_rating?: number }[];
  follow_up_stats: { pending_follow_up: number; completed_follow_up: number };
}> {
  const response = await api.get<{
    overall_ratings: {
      overall?: number;
      item_satisfaction?: number;
      volunteer_rating?: number;
      timeliness_rating?: number;
      total_responses: number;
    };
    would_recommend_rate?: number;
    rating_distribution: Record<number, number>;
    monthly_trend: { period: string; average_rating?: number }[];
    follow_up_stats: { pending_follow_up: number; completed_follow_up: number };
  }>('/api/v1/home-delivery/reports/satisfaction-metrics');
  return response.data;
}

export async function getFeedbackRequiringFollowup(): Promise<DeliveryFeedback[]> {
  const response = await api.get<DeliveryFeedback[]>('/api/v1/home-delivery/staff/feedback/requiring-followup');
  return response.data;
}

export async function completeFeedbackFollowup(feedbackId: number, notes: string): Promise<DeliveryFeedback> {
  const response = await api.post<DeliveryFeedback>(`/api/v1/home-delivery/staff/feedback/${feedbackId}/follow-up`, { follow_up_notes: notes });
  return response.data;
}

// ============================================================================
// Patron Self-Service: Item Requests
// ============================================================================

export async function createItemRequest(data: {
  item_id?: number;
  request_type: 'specific_title' | 'author' | 'subject' | 'genre' | 'surprise_me';
  request_details?: string;
  priority?: 'low' | 'medium' | 'high';
  notes?: string;
}): Promise<HomeDeliveryItemRequest> {
  const response = await api.post<HomeDeliveryItemRequest>('/api/v1/home-delivery/item-requests', data);
  return response.data;
}

export async function getMyItemRequests(params?: {
  fulfilled?: boolean;
  limit?: number;
  offset?: number;
}): Promise<{ requests: HomeDeliveryItemRequest[]; total: number }> {
  const response = await api.get<{ requests: HomeDeliveryItemRequest[]; total: number }>('/api/v1/home-delivery/item-requests/my', { params });
  return response.data;
}

// ============================================================================
// Patron Self-Service: Enrollment Management
// ============================================================================

export async function updateMyReadingPreferences(
  data: Partial<ReadingPreferenceProfile>
): Promise<ReadingPreferenceProfile> {
  const response = await api.patch<ReadingPreferenceProfile>('/api/v1/home-delivery/enrollment/my/preferences', data);
  return response.data;
}

export async function pauseMyEnrollment(params?: {
  pause_until?: string;
  reason?: string;
}): Promise<HomeDeliveryEnrollment> {
  const response = await api.post<HomeDeliveryEnrollment>('/api/v1/home-delivery/enrollment/my/pause', null, { params });
  return response.data;
}

export async function resumeMyEnrollment(): Promise<HomeDeliveryEnrollment> {
  const response = await api.post<HomeDeliveryEnrollment>('/api/v1/home-delivery/enrollment/my/resume');
  return response.data;
}

export async function updateMyEnrollment(params: {
  delivery_instructions?: string;
  contact_phone?: string;
  alternate_contact_name?: string;
  alternate_contact_phone?: string;
  preferred_day?: string;
  preferred_time_start?: string;
  preferred_time_end?: string;
}): Promise<HomeDeliveryEnrollment> {
  const response = await api.patch<HomeDeliveryEnrollment>('/api/v1/home-delivery/enrollment/my', null, { params });
  return response.data;
}

// ============================================================================
// Patron Self-Service: Delivery Tracking
// ============================================================================

export async function getMyDelivery(deliveryId: number): Promise<Delivery> {
  const response = await api.get<Delivery>(`/api/v1/home-delivery/deliveries/my/${deliveryId}`);
  return response.data;
}

export async function rescheduleMyDelivery(
  deliveryId: number,
  params: { new_date: string; reason?: string }
): Promise<Delivery> {
  const response = await api.post<Delivery>(`/api/v1/home-delivery/deliveries/my/${deliveryId}/reschedule`, null, { params });
  return response.data;
}

export interface DeliveryTrackingInfo {
  delivery_id: number;
  status: DeliveryStatus;
  status_display: string;
  scheduled_date: string;
  time_window?: string;
  delivery_address: string;
  items_count: number;
  estimated_arrival?: string;
  volunteer_name?: string;
  is_out_for_delivery: boolean;
  can_reschedule: boolean;
  timeline: {
    event: string;
    timestamp?: string;
    description: string;
    completed: boolean;
  }[];
}

export async function trackMyDelivery(deliveryId: number): Promise<DeliveryTrackingInfo> {
  const response = await api.get<DeliveryTrackingInfo>(`/api/v1/home-delivery/deliveries/my/tracking/${deliveryId}`);
  return response.data;
}

export interface UpcomingDeliveriesInfo {
  upcoming: {
    id: number;
    scheduled_date: string;
    time_window?: string;
    status: DeliveryStatus;
    items_count: number;
    is_out_for_delivery: boolean;
  }[];
  next_delivery?: {
    id: number;
    scheduled_date: string;
    time_window?: string;
    status: DeliveryStatus;
    items_count: number;
    is_out_for_delivery: boolean;
  };
  enrollment_status: HomeDeliveryEnrollmentStatus;
  total_deliveries: number;
}

export async function getMyUpcomingDeliveries(): Promise<UpcomingDeliveriesInfo> {
  const response = await api.get<UpcomingDeliveriesInfo>('/api/v1/home-delivery/deliveries/my/upcoming');
  return response.data;
}

// ============================================================================
// Volunteer Self-Service
// ============================================================================

export async function updateMyVolunteerProfile(
  data: Partial<DeliveryVolunteer>
): Promise<DeliveryVolunteer> {
  const response = await api.patch<DeliveryVolunteer>('/api/v1/home-delivery/volunteers/my-profile', data);
  return response.data;
}

export async function getMyVolunteerHours(params?: {
  start_date?: string;
  end_date?: string;
  limit?: number;
  offset?: number;
}): Promise<{ logs: VolunteerHourLog[]; total: number; total_hours: number }> {
  const response = await api.get<{ logs: VolunteerHourLog[]; total: number; total_hours: number }>('/api/v1/home-delivery/volunteers/my-hours', { params });
  return response.data;
}

// ============================================================================
// Staff: Volunteer Management Extensions
// ============================================================================

export async function updateVolunteer(
  id: number,
  data: Partial<DeliveryVolunteer>
): Promise<DeliveryVolunteer> {
  const response = await api.patch<DeliveryVolunteer>(`/api/v1/home-delivery/volunteers/${id}`, data);
  return response.data;
}

export interface VolunteerSchedule {
  id: number;
  volunteer_id: number;
  date: string;
  is_available: boolean;
  start_time?: string;
  end_time?: string;
  max_deliveries?: number;
  notes?: string;
}

export async function getVolunteerSchedule(
  volunteerId: number,
  params?: { start_date?: string; end_date?: string }
): Promise<VolunteerSchedule[]> {
  const response = await api.get<VolunteerSchedule[]>(`/api/v1/home-delivery/volunteers/${volunteerId}/schedule`, { params });
  return response.data;
}

export async function createScheduleEntry(
  volunteerId: number,
  data: {
    date: string;
    is_available?: boolean;
    start_time?: string;
    end_time?: string;
    max_deliveries?: number;
    notes?: string;
  }
): Promise<VolunteerSchedule> {
  const response = await api.post<VolunteerSchedule>(`/api/v1/home-delivery/volunteers/${volunteerId}/schedule`, data);
  return response.data;
}

export async function deleteScheduleEntry(
  volunteerId: number,
  scheduleDate: string
): Promise<void> {
  await api.delete(`/api/v1/home-delivery/volunteers/${volunteerId}/schedule/${scheduleDate}`);
}

// ============================================================================
// Reports: Patron & Volunteer Reports
// ============================================================================

export interface HomeDeliveryPatronReport {
  patron_id: number;
  patron_name: string;
  patron_library_card: string;
  enrollment_id: number;
  enrollment_status: HomeDeliveryEnrollmentStatus;
  enrolled_at: string;
  total_deliveries: number;
  total_items_delivered: number;
  average_items_per_delivery: number;
  last_delivery_date?: string;
  next_scheduled_delivery?: string;
  average_rating?: number;
  assigned_volunteer_name?: string;
}

export async function getPatronReports(params?: {
  limit?: number;
  offset?: number;
}): Promise<HomeDeliveryPatronReport[]> {
  const response = await api.get<HomeDeliveryPatronReport[]>('/api/v1/home-delivery/reports/patrons', { params });
  return response.data;
}

export interface HomeDeliveryVolunteerReport {
  volunteer_id: number;
  volunteer_name: string;
  volunteer_status: VolunteerStatus;
  total_deliveries: number;
  total_hours: number;
  average_rating?: number;
  assigned_patrons_count: number;
  last_active_at?: string;
  recognition_level: string;
}

export async function getVolunteerReports(params?: {
  limit?: number;
  offset?: number;
}): Promise<HomeDeliveryVolunteerReport[]> {
  const response = await api.get<HomeDeliveryVolunteerReport[]>('/api/v1/home-delivery/reports/volunteers', { params });
  return response.data;
}

export interface HomeDeliveryDeliveryReport {
  period: string;
  total_deliveries: number;
  completed_deliveries: number;
  failed_deliveries: number;
  total_items_delivered: number;
  total_items_picked_up: number;
  average_items_per_delivery: number;
  average_rating?: number;
}

export async function getDeliveryReports(params?: {
  period_type?: 'week' | 'month';
  periods?: number;
}): Promise<HomeDeliveryDeliveryReport[]> {
  const response = await api.get<HomeDeliveryDeliveryReport[]>('/api/v1/home-delivery/reports/deliveries', { params });
  return response.data;
}

export interface HomeDeliveryFullReport {
  summary: HomeDeliveryReportSummary;
  patron_reports: HomeDeliveryPatronReport[];
  volunteer_reports: HomeDeliveryVolunteerReport[];
  delivery_reports: HomeDeliveryDeliveryReport[];
  generated_at: string;
}

export async function getFullReport(params?: {
  limit?: number;
}): Promise<HomeDeliveryFullReport> {
  const response = await api.get<HomeDeliveryFullReport>('/api/v1/home-delivery/reports/full', { params });
  return response.data;
}

// ============================================================================
// Reports: Application Pipeline
// ============================================================================

export interface ApplicationPipelineStats {
  by_status: Record<string, number>;
  average_processing_days?: number;
  weekly_trend: {
    week: string;
    submitted: number;
    approved: number;
  }[];
}

export async function getApplicationPipeline(): Promise<ApplicationPipelineStats> {
  const response = await api.get<ApplicationPipelineStats>('/api/v1/home-delivery/reports/application-pipeline');
  return response.data;
}

// ============================================================================
// Reports: Analytics
// ============================================================================

export interface DeliveryAnalytics {
  period_start: string;
  period_end: string;
  total_deliveries: number;
  successful_deliveries: number;
  failed_deliveries: number;
  success_rate: number;
  average_items_per_delivery: number;
  average_rating?: number;
  total_items_delivered: number;
  total_items_picked_up: number;
  unique_patrons_served: number;
  deliveries_by_day: Record<string, number>;
  deliveries_by_status: Record<string, number>;
  ratings_distribution: Record<number, number>;
}

export async function getDeliveryAnalytics(params?: {
  start_date?: string;
  end_date?: string;
}): Promise<DeliveryAnalytics> {
  const response = await api.get<DeliveryAnalytics>('/api/v1/home-delivery/reports/analytics/deliveries', { params });
  return response.data;
}

export interface VolunteerAnalytics {
  period_start: string;
  period_end: string;
  total_active_volunteers: number;
  total_hours_logged: number;
  average_hours_per_volunteer: number;
  total_deliveries_made: number;
  average_deliveries_per_volunteer: number;
  top_volunteers: {
    volunteer_id: number;
    name: string;
    hours: number;
  }[];
  volunteers_by_status: Record<string, number>;
  hours_by_activity_type: Record<string, number>;
}

export async function getVolunteerAnalytics(params?: {
  start_date?: string;
  end_date?: string;
}): Promise<VolunteerAnalytics> {
  const response = await api.get<VolunteerAnalytics>('/api/v1/home-delivery/reports/analytics/volunteers', { params });
  return response.data;
}

export interface ServiceAnalytics {
  period_start: string;
  period_end: string;
  delivery_analytics: DeliveryAnalytics;
  volunteer_analytics: VolunteerAnalytics;
  patron_metrics: {
    active_patrons: number;
    paused_patrons: number;
    new_enrollments_in_period: number;
  };
  trends: {
    delivery_count_change_pct: number;
    period_length_days: number;
    compared_to_previous_period: string;
  };
}

export async function getServiceAnalytics(params?: {
  start_date?: string;
  end_date?: string;
}): Promise<ServiceAnalytics> {
  const response = await api.get<ServiceAnalytics>('/api/v1/home-delivery/reports/analytics/service', { params });
  return response.data;
}

// ============================================================================
// Reports: Route Suggestions
// ============================================================================

export interface RouteSuggestion {
  cluster_id: number;
  delivery_ids: number[];
  estimated_distance_miles: number;
  estimated_duration_minutes: number;
  center_point?: { lat: number; lng: number };
  coverage_area: string;
}

export interface RouteSuggestionsResponse {
  date: string;
  suggestions: RouteSuggestion[];
  unassigned_delivery_count: number;
}

export async function getRouteSuggestions(params: {
  target_date: string;
}): Promise<RouteSuggestionsResponse> {
  const response = await api.get<RouteSuggestionsResponse>('/api/v1/home-delivery/reports/route-suggestions', { params });
  return response.data;
}

// ============================================================================
// Reports: Data Export
// ============================================================================

export interface ExportRequest {
  report_type: 'deliveries' | 'patrons' | 'volunteers' | 'hours' | 'feedback';
  format: 'csv' | 'json' | 'xlsx';
  start_date?: string;
  end_date?: string;
  filters?: Record<string, unknown>;
}

export interface ExportResponse {
  export_id: string;
  status: 'processing' | 'completed' | 'failed';
  download_url?: string;
  file_name: string;
  record_count?: number;
  created_at: string;
  expires_at: string;
}

export async function requestExport(data: ExportRequest): Promise<ExportResponse> {
  const response = await api.post<ExportResponse>('/api/v1/home-delivery/reports/export', data);
  return response.data;
}

export async function getExportStatus(exportId: string): Promise<ExportResponse> {
  const response = await api.get<ExportResponse>(`/api/v1/home-delivery/reports/export/${exportId}`);
  return response.data;
}

export async function downloadExport(exportId: string): Promise<Blob> {
  const response = await api.get<Blob>(`/api/v1/home-delivery/reports/export/${exportId}/download`, {
    responseType: 'blob',
  });
  return response.data;
}
