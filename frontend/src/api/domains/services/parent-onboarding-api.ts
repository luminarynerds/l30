/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Parent Onboarding Service API Client
 */
import api from '@/lib/api-client';
import { API_BASE } from '@/api/types'

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Builds a query string from an object of parameters
 */
function buildQueryString(params?: Record<string, unknown>): string {
  if (!params) return '';
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      searchParams.append(key, String(value));
    }
  });
  const queryString = searchParams.toString();
  return queryString ? `?${queryString}` : '';
}

// ============================================================================
// Types
// ============================================================================

export type ParentOnboardingStatus =
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show';

export type CareAssignmentStatus =
  | 'active'
  | 'paused'
  | 'completed'
  | 'transferred';

export type CheckInFrequency =
  | 'weekly'
  | 'biweekly'
  | 'monthly';

export type RiskLevel =
  | 'low'
  | 'medium'
  | 'high';

export type ChildcareSessionStatus =
  | 'available'
  | 'full'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type ChildcareRegistrationStatus =
  | 'registered'
  | 'checked_in'
  | 'checked_out'
  | 'no_show'
  | 'cancelled';

export type ConnectionGroupType =
  | 'first_time_parents'
  | 'teen_parents'
  | 'single_parents'
  | 'postpartum_support'
  | 'general';

export type EnrollmentFacilitationStatus =
  | 'identified'
  | 'contacted'
  | 'application_started'
  | 'application_submitted'
  | 'enrolled'
  | 'denied'
  | 'withdrawn';

export type HomeVisitPurpose =
  | 'intake'
  | 'resource_delivery'
  | 'check_in'
  | 'service_enrollment'
  | 'follow_up';

export type HomeVisitStatus =
  | 'scheduled'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'rescheduled';

export interface ParentOnboardingSession {
  id: number;
  patron_id: number;
  patron_name?: string;
  coordinator_id?: number;
  coordinator_name?: string;
  status: ParentOnboardingStatus;
  session_type: string;
  scheduled_date: string;
  scheduled_time?: string;
  duration_minutes?: number;
  location?: string;
  notes?: string;
  outcomes?: string;
  resources_provided?: string[];
  referrals_made?: string[];
  follow_up_date?: string;
  created_at: string;
  updated_at?: string;
}

export interface CareCoordinatorAssignment {
  id: number;
  patron_id: number;
  patron_name?: string;
  coordinator_id: number;
  coordinator_name?: string;
  status: CareAssignmentStatus;
  risk_level: RiskLevel;
  check_in_frequency: CheckInFrequency;
  assigned_at: string;
  last_check_in?: string;
  next_check_in_due?: string;
  total_check_ins: number;
  notes?: string;
  goals?: string[];
  transferred_from_id?: number;
  transferred_reason?: string;
}

export interface CareCheckIn {
  id: number;
  assignment_id: number;
  coordinator_id: number;
  coordinator_name?: string;
  check_in_date: string;
  method: string;
  risk_level: RiskLevel;
  mood_assessment?: string;
  needs_identified?: string[];
  actions_taken?: string[];
  referrals_made?: string[];
  follow_up_needed: boolean;
  follow_up_notes?: string;
  notes?: string;
  created_at: string;
}

// Matches backend `ChildcareSessionResponse` in
// app/schemas/parent_onboarding.py. The PREVIOUS shape of this interface
// (name / location / capacity / description / age_range_min / age_range_max
// / staff_assigned / notes) did not match the backend response and would
// render `undefined` on every card -- the prod page worked only because
// the childcare_sessions table was empty. Field names + units MUST stay
// aligned with `ChildcareSessionResponse` since the backend uses
// `extra="forbid"` on input schemas (memory:
// `feedback_l30_openapi_handwritten_drift`).
export interface ChildcareSession {
  id: number;
  branch_id: number;
  room_id?: number | null;
  staff_id?: number | null;
  date: string;
  start_time: string;
  end_time: string;
  max_children: number;
  age_range_min_months: number;
  age_range_max_months: number;
  status: ChildcareSessionStatus;
  registered_count: number;
  created_at?: string | null;
}

export interface AuthorizedPickupEntry {
  name: string;
  phone: string;
  relationship: string;
  id_required: boolean;
}

// Matches backend `ChildcareRegistrationResponse` in
// app/schemas/parent_onboarding.py. Field names + units must stay in sync
// with the server contract; the backend uses `extra="forbid"` on input
// schemas so any drift on the create path is a 422, not a silent drop.
export interface ChildcareRegistration {
  id: number;
  session_id: number;
  patron_id: number;
  patron_name?: string;
  child_name: string;
  // Age in MONTHS, 0-60 (capped at 5 years to match the session age band).
  child_age_months: number;
  status: ChildcareRegistrationStatus;
  special_needs_notes?: string | null;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  checked_in_at?: string | null;
  checked_out_at?: string | null;
  created_at?: string | null;
  authorized_pickup?: AuthorizedPickupEntry[];
  checked_out_by_name?: string | null;
  checked_out_by_phone?: string | null;
  pickup_override_reason?: string | null;
  // Staff-side audit fields populated by the roster check-in flow.
  // Distinct from checked_out_by_name (the *adult* picking up).
  checked_in_by_staff_id?: number | null;
  checked_out_by_staff_id?: number | null;
  no_show_flagged_by_staff_id?: number | null;
  no_show_flagged_at?: string | null;
  no_show_reason?: string | null;
}

export interface ChildcareRosterEntry {
  registration: ChildcareRegistration;
  parent_name: string;
  parent_email?: string | null;
  // Pre-resolved staff display names; null when the FK is NULL or the
  // staff account was deleted (FK is ON DELETE SET NULL).
  checked_in_by_name?: string | null;
  checked_out_by_staff_name?: string | null;
  no_show_flagged_by_name?: string | null;
}

export interface ChildcareRosterCounts {
  registered: number;
  checked_in: number;
  checked_out: number;
  no_show: number;
  cancelled: number;
}

export interface ChildcareRosterResponse {
  session_id: number;
  entries: ChildcareRosterEntry[];
  // Optional only for backward-compat with the original #1037 shape; the
  // server now always populates it.
  counts?: ChildcareRosterCounts;
}

export type MeetingFrequency = 'weekly' | 'biweekly' | 'monthly';

export interface ParentConnectionGroup {
  id: number;
  name: string;
  description?: string;
  group_type: ConnectionGroupType;
  // Confidentiality-stripped: facilitator + member-count keys MAY be absent
  // on confidential groups when caller is non-staff. Treat undefined as
  // "do not render" rather than 0/null.
  facilitator_id?: number;
  facilitator_name?: string;
  branch_id?: number;
  meeting_schedule?: string;
  meeting_location?: string;
  meeting_frequency?: MeetingFrequency;
  meeting_day_of_week?: string | null;
  meeting_time?: string | null;
  location?: string | null;
  languages?: string[];
  max_members: number;
  current_members?: number;
  member_count?: number;
  is_active: boolean;
  next_meeting_date?: string;
  topics?: string[];
  created_at: string;
  // Confidentiality config (always present; may be false).
  confidential?: boolean;
  confidential_card_description?: string | null;
  confidential_approval_message?: string | null;
  estimated_response_window_hours?: number;
  // Lifecycle (cg_lifecycle_001).
  cohort_start_date?: string | null;
  cohort_end_date?: string | null;
  archived_at?: string | null;
  archived_by_id?: number | null;
  archive_reason?: string | null;
  archive_notes?: string | null;
}

export interface ConfidentialJoinRequestResult {
  id: number;
  group_id: number;
  patron_id: number;
  status: 'pending_approval' | 'active' | 'waitlisted' | 'denied';
  requested_at: string;
  requested_by_id: number;
  estimated_response_window_hours: number;
  email_partial?: boolean;
}

export interface ApprovalQueueEntry {
  id: number;
  group_id: number;
  group_name: string;
  patron_id: number;
  patron_name?: string | null;
  patron_contact_visible: boolean;
  patron_email?: string | null;
  patron_phone?: string | null;
  request_message?: string | null;
  requested_at: string;
  days_pending: number;
}

export interface ApprovalDecisionLogEntry {
  id: number;
  patron_name?: string | null;
  decision: 'active' | 'waitlisted' | 'denied';
  decided_at: string;
  decided_by_id?: number | null;
  decided_by_name?: string | null;
}

export interface ApprovalQueueResult {
  pending: ApprovalQueueEntry[];
  approval_decision_log: ApprovalDecisionLogEntry[];
}

export interface DecideRequestResult {
  id: number;
  group_id: number;
  patron_id: number;
  status: 'active' | 'waitlisted' | 'denied' | 'pending_approval';
  decided_at: string;
  decided_by_id: number;
  email_partial?: boolean;
}

export interface ServiceEnrollment {
  id: number;
  patron_id: number;
  patron_name?: string;
  service_name: string;
  service_provider?: string;
  status: EnrollmentFacilitationStatus;
  coordinator_id?: number;
  coordinator_name?: string;
  identified_date: string;
  contacted_date?: string;
  application_date?: string;
  enrollment_date?: string;
  denial_reason?: string;
  withdrawal_reason?: string;
  notes?: string;
  follow_up_date?: string;
  created_at: string;
  updated_at?: string;
}

export interface ParentHomeVisit {
  id: number;
  patron_id: number;
  patron_name?: string;
  visitor_id: number;
  visitor_name?: string;
  purpose: HomeVisitPurpose;
  status: HomeVisitStatus;
  scheduled_date: string;
  scheduled_time?: string;
  address?: string;
  duration_minutes?: number;
  notes?: string;
  outcomes?: string;
  resources_delivered?: string[];
  follow_up_needed: boolean;
  follow_up_date?: string;
  completed_at?: string;
  cancelled_reason?: string;
  // Reschedule back-link id added by home_visit_mutations_001. The
  // older `rescheduled_to` string field is kept for back-compat (it was
  // a date) but new code should reach for `rescheduled_to_id` and look
  // up the replacement visit in the list.
  rescheduled_to?: string;
  rescheduled_to_id?: number | null;
  created_at: string;
  // Lone-worker safety check-in fields (feature flag: home_visit_safety_enabled).
  // All five are optional/nullable so old visits load without changes.
  safety_checkin_at?: string | null;
  safety_checkout_at?: string | null;
  safety_checkout_due_at?: string | null;
  safety_buddy_user_id?: number | null;
  safety_overdue_flagged_at?: string | null;
}

// ---- Status-mutation request/response types (home_visit_mutations_001) ----

export interface HomeVisitConfirmRequest {
  reason?: string;
}

export interface HomeVisitCompleteRequest {
  outcomes: string;
  resources_delivered: string[];
  follow_up_needed?: boolean;
  follow_up_date?: string;
  follow_up_notes?: string;
  referrals?: string[];
}

export interface HomeVisitCancelRequest {
  cancelled_reason: string;
  notify_acknowledged?: boolean;
}

export interface HomeVisitRescheduleRequest {
  new_scheduled_date: string;
  new_scheduled_time?: string;
  duration_minutes?: number;
  reason: string;
}

export interface HomeVisitRescheduleResult {
  visit: ParentHomeVisit;
  replacement_visit: ParentHomeVisit;
}

export interface HomeVisitConflictItem {
  id: number;
  scheduled_date: string;
  scheduled_time?: string;
  patron_id: number;
  patron_name?: string;
  status: HomeVisitStatus;
}

export interface HomeVisitConflictCheck {
  has_conflict: boolean;
  conflicting_visits: HomeVisitConflictItem[];
}

export interface HomeVisitStatusHistoryItem {
  id: number;
  visit_id: number;
  from_status?: HomeVisitStatus;
  to_status: HomeVisitStatus;
  changed_by_id?: number;
  changed_by_name?: string;
  changed_at: string;
  reason?: string;
  metadata_json?: Record<string, unknown> | null;
}

export interface HomeVisitStatusHistoryResult {
  history: HomeVisitStatusHistoryItem[];
  total: number;
}

export interface HomeVisitSafetyResponse {
  visit_id: number;
  safety_checkin_at?: string | null;
  safety_checkout_at?: string | null;
  safety_checkout_due_at?: string | null;
  safety_buddy_user_id?: number | null;
  buddy_warning?: string | null;
}

export interface OverdueHomeVisitSummary {
  visit_id: number;
  visitor_id?: number | null;
  visitor_name?: string | null;
  safety_buddy_user_id?: number | null;
  safety_buddy_name?: string | null;
  safety_checkin_at: string;
  safety_checkout_due_at: string;
  safety_overdue_flagged_at?: string | null;
  address?: string | null;
  scheduled_date: string;
  minutes_overdue: number;
}

export interface ParentOnboardingDashboard {
  active_families: number;
  upcoming_sessions: number;
  overdue_check_ins: number;
  active_childcare_sessions: number;
  active_connection_groups: number;
  pending_enrollments: number;
  upcoming_home_visits: number;
  recent_sessions: ParentOnboardingSession[];
  overdue_assignments: CareCoordinatorAssignment[];
  upcoming_visits: ParentHomeVisit[];
}

/** Per-language override of an item's user-facing copy. Mirrors the
 * backend `ResourceGuideItemTranslation` schema. `eligibility` is
 * intentionally absent: the source-of-truth backend schema has no
 * `eligibility` column today.
 *
 * Spec: docs/superpowers/specs/2026-05-18-l30-parent-onboarding-resources-multilingual.md
 */
export interface ResourceGuideItemTranslation {
  title?: string;
  description?: string;
}

export interface ResourceGuideItem {
  id: number;
  section_id: number;
  title: string;
  description?: string;
  url?: string;
  phone?: string;
  address?: string;
  eligibility?: string;
  notes?: string;
  sort_order: number;
  /** Languages this resource is available in for real-world use. ISO
   * 639-1 lowercase codes. Surfaced here for the first time as of
   * 2026-05-25 (latent bug: backend column existed but the TS type
   * never exposed it). */
  languages?: string[];
  /** Library-curated per-language copy. Map keyed by ISO 639-1 code. */
  translations?: Record<string, ResourceGuideItemTranslation>;
  // Verification trail fields. NOTE: handwritten TS clients drift silently
  // from OpenAPI schema (feedback_l30_openapi_handwritten_drift); when
  // codegen is enabled for this surface, regenerate to refresh these.
  last_verified_at?: string | null;
  verified_by_id?: number | null;
  verified_by_name?: string | null;
  stale?: boolean;
  open_flag_count?: number;
}

export type ResourceGuideFlagReason =
  | 'disconnected_phone'
  | 'wrong_address'
  | 'eligibility_changed'
  | 'closed_permanently'
  | 'other';

export type ResourceGuideFlagStatus = 'open' | 'resolved' | 'dismissed';

export type ResourceGuideFlagResolution =
  | 'verified_current'
  | 'retired'
  | 'edited'
  | 'duplicate'
  | 'invalid';

export interface ResourceGuideFlagItemSnapshot {
  id: number;
  section_id: number;
  title: string;
  contact_info?: string | null;
  url?: string | null;
}

export interface ResourceGuideFlag {
  id: number;
  item_id: number;
  flagged_by_id?: number | null;
  flagged_by_name?: string | null;
  reason_code: ResourceGuideFlagReason;
  comment?: string | null;
  status: ResourceGuideFlagStatus;
  resolution?: ResourceGuideFlagResolution | null;
  resolution_notes?: string | null;
  resolved_by_id?: number | null;
  resolved_by_name?: string | null;
  resolved_at?: string | null;
  created_at: string;
  updated_at: string;
  item?: ResourceGuideFlagItemSnapshot | null;
}

export interface ResourceGuideSection {
  id: number;
  title: string;
  description?: string;
  icon?: string;
  sort_order: number;
  items: ResourceGuideItem[];
}

// ============================================================================
// Sessions API
// ============================================================================

export async function createSession(data: {
  patron_id: number;
  session_type: string;
  scheduled_date: string;
  scheduled_time?: string;
  duration_minutes?: number;
  location?: string;
  notes?: string;
}): Promise<ParentOnboardingSession> {
  return api.post<ParentOnboardingSession>(`${API_BASE}/parent-onboarding/sessions`, data);
}

export async function listSessions(params?: {
  status?: ParentOnboardingStatus;
  patron_id?: number;
  coordinator_id?: number;
  date_from?: string;
  date_to?: string;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{ sessions: ParentOnboardingSession[]; total: number }> {
  return api.get(`${API_BASE}/parent-onboarding/sessions${buildQueryString(params)}`);
}

export async function getSession(id: number): Promise<ParentOnboardingSession> {
  return api.get(`${API_BASE}/parent-onboarding/sessions/${id}`);
}

export async function updateSession(id: number, data: Partial<ParentOnboardingSession>): Promise<ParentOnboardingSession> {
  return api.patch<ParentOnboardingSession>(`${API_BASE}/parent-onboarding/sessions/${id}`, data);
}

export async function completeSession(id: number, data: {
  outcomes?: string;
  resources_provided?: string[];
  referrals_made?: string[];
  follow_up_date?: string;
  notes?: string;
}): Promise<ParentOnboardingSession> {
  return api.post<ParentOnboardingSession>(`${API_BASE}/parent-onboarding/sessions/${id}/complete`, data);
}

// ============================================================================
// Care Assignments API
// ============================================================================

export async function createCareAssignment(data: {
  patron_id: number;
  coordinator_id: number;
  risk_level?: RiskLevel;
  check_in_frequency?: CheckInFrequency;
  notes?: string;
  goals?: string[];
}): Promise<CareCoordinatorAssignment> {
  return api.post<CareCoordinatorAssignment>(`${API_BASE}/parent-onboarding/care-assignments`, data);
}

export async function listCareAssignments(params?: {
  status?: CareAssignmentStatus;
  coordinator_id?: number;
  risk_level?: RiskLevel;
  overdue_check_in?: boolean;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{ assignments: CareCoordinatorAssignment[]; total: number }> {
  return api.get(`${API_BASE}/parent-onboarding/care-assignments${buildQueryString(params)}`);
}

export async function getCareAssignment(id: number): Promise<CareCoordinatorAssignment> {
  return api.get(`${API_BASE}/parent-onboarding/care-assignments/${id}`);
}

export async function updateCareAssignment(id: number, data: Partial<CareCoordinatorAssignment>): Promise<CareCoordinatorAssignment> {
  return api.patch<CareCoordinatorAssignment>(`${API_BASE}/parent-onboarding/care-assignments/${id}`, data);
}

export async function createCheckIn(assignmentId: number, data: {
  method: string;
  risk_level?: RiskLevel;
  mood_assessment?: string;
  needs_identified?: string[];
  actions_taken?: string[];
  referrals_made?: string[];
  follow_up_needed?: boolean;
  follow_up_notes?: string;
  notes?: string;
}): Promise<CareCheckIn> {
  return api.post<CareCheckIn>(`${API_BASE}/parent-onboarding/care-assignments/${assignmentId}/check-ins`, data);
}

export async function listCheckIns(assignmentId: number, params?: {
  limit?: number;
  offset?: number;
}): Promise<{ check_ins: CareCheckIn[]; total: number }> {
  return api.get(`${API_BASE}/parent-onboarding/care-assignments/${assignmentId}/check-ins${buildQueryString(params)}`);
}

// ============================================================================
// Childcare API
// ============================================================================

// Request payload mirrors backend `ChildcareSessionCreate`
// (StrictInputSchema, extra="forbid"). DO NOT add fields here that the
// backend schema does not accept -- doing so will 422 every submission
// (memory: `feedback_l30_openapi_handwritten_drift`).
//
// Time fields are HH:MM strings (regex-validated server-side). Age fields
// are MONTHS (0-60 is the practical band). `max_children` is bounded
// 1..20 by the backend; surface inline validation rather than relying on
// the 422 to bubble up.
export async function createChildcareSession(data: {
  branch_id: number;
  room_id?: number | null;
  staff_id?: number | null;
  date: string;
  start_time: string;
  end_time: string;
  max_children?: number;
  age_range_min_months?: number;
  age_range_max_months?: number;
}): Promise<ChildcareSession> {
  return api.post<ChildcareSession>(`${API_BASE}/parent-onboarding/childcare/sessions`, data);
}

export async function listChildcareSessions(params?: {
  status?: ChildcareSessionStatus;
  branch_id?: number;
  from_date?: string;
  to_date?: string;
  limit?: number;
  offset?: number;
}): Promise<{ sessions: ChildcareSession[]; total: number }> {
  return api.get(`${API_BASE}/parent-onboarding/childcare/sessions${buildQueryString(params)}`);
}

// PATCH on the session itself. Backend wires this to the previously
// orphaned `ChildcareSessionUpdate` schema and gates on `require_library_admin`
// (STRICT -- only LIBRARY_ADMIN passes; ADMIN / SUPER_ADMIN / DIRECTOR do
// NOT, by design; see app/api/v1/dependencies.py). `branch_id` and `date`
// are immutable post-create and the schema doesn't expose them.
export async function updateChildcareSession(sessionId: number, data: {
  room_id?: number | null;
  staff_id?: number | null;
  start_time?: string;
  end_time?: string;
  max_children?: number;
  status?: ChildcareSessionStatus;
}): Promise<ChildcareSession> {
  return api.patch<ChildcareSession>(
    `${API_BASE}/parent-onboarding/childcare/sessions/${sessionId}`,
    data,
  );
}

// Request payload mirrors backend `ChildcareRegistrationCreate`
// (StrictInputSchema, extra="forbid"). DO NOT add fields here that the
// backend schema does not accept -- doing so will 422 every submission.
// Age is MONTHS (0-60); callers should convert from a years-facing input.
export async function registerForChildcare(sessionId: number, data: {
  child_name: string;
  child_age_months: number;
  special_needs_notes?: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  authorized_pickup?: AuthorizedPickupEntry[];
}): Promise<ChildcareRegistration> {
  return api.post<ChildcareRegistration>(`${API_BASE}/parent-onboarding/childcare/sessions/${sessionId}/register`, data);
}

export async function updateChildcareRegistration(registrationId: number, data: {
  status?: ChildcareRegistrationStatus;
  special_needs_notes?: string;
  authorized_pickup?: AuthorizedPickupEntry[];
  // no_show_reason is only meaningful when status === "no_show"; the
  // backend silently drops it for any other transition.
  no_show_reason?: string;
}): Promise<ChildcareRegistration> {
  return api.patch<ChildcareRegistration>(`${API_BASE}/parent-onboarding/childcare/registrations/${registrationId}`, data);
}

export async function getChildcareRoster(sessionId: number): Promise<ChildcareRosterResponse> {
  return api.get<ChildcareRosterResponse>(`${API_BASE}/parent-onboarding/childcare/sessions/${sessionId}/roster`);
}

export async function checkoutChildcareRegistration(
  registrationId: number,
  data: {
    picked_up_by_name: string;
    picked_up_by_phone: string;
    staff_override_reason?: string;
  },
): Promise<ChildcareRegistration> {
  return api.post<ChildcareRegistration>(
    `${API_BASE}/parent-onboarding/childcare/registrations/${registrationId}/checkout`,
    data,
  );
}

// ============================================================================
// Connection Groups API
// ============================================================================

export interface ConnectionGroupCreatePayload {
  name: string;
  description?: string;
  group_type: ConnectionGroupType;
  facilitator_id?: number;
  branch_id: number;
  meeting_frequency?: MeetingFrequency;
  meeting_day_of_week?: string | null;
  meeting_time?: string | null;
  location?: string | null;
  languages?: string[];
  max_members?: number;
  confidential?: boolean;
  confidential_card_description?: string | null;
  confidential_approval_message?: string | null;
  estimated_response_window_hours?: number;
  cohort_start_date?: string | null;
  cohort_end_date?: string | null;
}

export interface ConnectionGroupUpdatePayload extends Partial<Omit<ConnectionGroupCreatePayload, 'branch_id'>> {
  is_active?: boolean;
}

export async function createConnectionGroup(
  data: ConnectionGroupCreatePayload,
): Promise<ParentConnectionGroup> {
  return api.post<ParentConnectionGroup>(`${API_BASE}/parent-onboarding/connection-groups`, data);
}

export async function updateConnectionGroup(
  groupId: number,
  data: ConnectionGroupUpdatePayload,
): Promise<ParentConnectionGroup> {
  return api.patch<ParentConnectionGroup>(
    `${API_BASE}/parent-onboarding/connection-groups/${groupId}`,
    data,
  );
}

export type ArchiveReason =
  | 'cohort_complete'
  | 'low_attendance'
  | 'facilitator_departed'
  | 'other';

export interface ArchiveGroupRequest {
  archive_reason: ArchiveReason;
  archive_notes?: string;
  notify_members?: boolean;
  patron_message?: string;
}

export interface ArchiveGroupResponse {
  id: number;
  is_active: boolean;
  archived_at?: string | null;
  archived_by_id?: number | null;
  archive_reason?: string | null;
  archive_notes?: string | null;
  notified_member_count?: number;
  email_dispatched?: boolean;
  email_partial?: boolean;
}

export async function archiveConnectionGroup(
  groupId: number,
  payload: ArchiveGroupRequest,
): Promise<ArchiveGroupResponse> {
  return api.post<ArchiveGroupResponse>(
    `${API_BASE}/parent-onboarding/connection-groups/${groupId}/archive`,
    payload,
  );
}

export async function unarchiveConnectionGroup(
  groupId: number,
): Promise<ArchiveGroupResponse> {
  return api.post<ArchiveGroupResponse>(
    `${API_BASE}/parent-onboarding/connection-groups/${groupId}/unarchive`,
    {},
  );
}

export type CancelMeetingReason =
  | 'facilitator_sick'
  | 'venue_unavailable'
  | 'weather'
  | 'low_rsvp'
  | 'other';

export type MeetingStatus = 'scheduled' | 'cancelled' | 'rescheduled' | 'completed';

export interface GroupMeeting {
  id: number;
  group_id: number;
  meeting_date: string;
  scheduled_time?: string | null;
  location?: string | null;
  status: MeetingStatus;
  cancelled_reason?: string | null;
  cancelled_at?: string | null;
  cancelled_by_id?: number | null;
  rescheduled_to_meeting_id?: number | null;
  staff_notes?: string | null;
  patron_message?: string | null;
  email_dispatched_at?: string | null;
  email_dispatched_count?: number;
}

export interface GroupMeetingsListResponse {
  meetings: GroupMeeting[];
  total: number;
}

export interface CancelMeetingRequest {
  reason: CancelMeetingReason;
  notes?: string;
  patron_message?: string;
}

export interface RescheduleMeetingRequest {
  new_date: string;
  new_time?: string | null;
  new_location?: string | null;
  notes?: string;
  patron_message?: string;
}

export interface MeetingDispatchResponse {
  meeting: GroupMeeting;
  new_meeting?: GroupMeeting | null;
  notified_member_count: number;
  email_dispatched: boolean;
  email_partial: boolean;
}

export async function listConnectionGroupMeetings(
  groupId: number,
): Promise<GroupMeetingsListResponse> {
  return api.get<GroupMeetingsListResponse>(
    `${API_BASE}/parent-onboarding/connection-groups/${groupId}/meetings`,
  );
}

export async function cancelConnectionGroupMeeting(
  groupId: number,
  meetingId: number,
  payload: CancelMeetingRequest,
): Promise<MeetingDispatchResponse> {
  return api.post<MeetingDispatchResponse>(
    `${API_BASE}/parent-onboarding/connection-groups/${groupId}/meetings/${meetingId}/cancel`,
    payload,
  );
}

export async function rescheduleConnectionGroupMeeting(
  groupId: number,
  meetingId: number,
  payload: RescheduleMeetingRequest,
): Promise<MeetingDispatchResponse> {
  return api.post<MeetingDispatchResponse>(
    `${API_BASE}/parent-onboarding/connection-groups/${groupId}/meetings/${meetingId}/reschedule`,
    payload,
  );
}

export async function listConnectionGroups(params?: {
  group_type?: ConnectionGroupType;
  is_active?: boolean;
  has_availability?: boolean;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{ groups: ParentConnectionGroup[]; total: number }> {
  return api.get(`${API_BASE}/parent-onboarding/connection-groups${buildQueryString(params)}`);
}

export async function getConnectionGroup(id: number): Promise<ParentConnectionGroup> {
  return api.get(`${API_BASE}/parent-onboarding/connection-groups/${id}`);
}

export interface GroupMemberDetail {
  id: number;
  group_id: number;
  patron_id: number;
  patron_name?: string | null;
  status: 'active' | 'waitlisted' | 'inactive';
  joined_date: string;
  left_date?: string | null;
  attendance_count: number;
  enrolled_by_id?: number | null;
  enrolled_by_name?: string | null;
  capacity_override?: boolean;
}

export interface EnrollMemberResponse {
  id: number;
  group_id: number;
  patron_id: number;
  patron_name?: string | null;
  status: 'active' | 'waitlisted' | 'inactive';
  joined_date: string;
  enrolled_by_id?: number | null;
  enrolled_by_name?: string | null;
  consent_note_recorded: boolean;
  capacity_overridden: boolean;
}

export type RemovalReason =
  | 'patron_request'
  | 'attendance_lapse'
  | 'safety'
  | 'program_ended'
  | 'other';

export async function enrollPatronInGroup(
  groupId: number,
  payload: {
    patron_id: number;
    consent_note?: string;
    override_capacity?: boolean;
    override_justification?: string;
  },
): Promise<EnrollMemberResponse> {
  return api.post<EnrollMemberResponse>(
    `${API_BASE}/parent-onboarding/connection-groups/${groupId}/enroll`,
    payload,
  );
}

export async function listConnectionGroupMembers(
  groupId: number,
): Promise<{ members: GroupMemberDetail[]; active_count: number; waitlisted_count: number }> {
  return api.get(`${API_BASE}/parent-onboarding/connection-groups/${groupId}/members`);
}

export async function removeConnectionGroupMember(
  groupId: number,
  patronId: number,
  reason: RemovalReason,
): Promise<void> {
  // DELETE with reason= query param. The wrapper api client doesn'''t expose
  // delete-with-querystring sugar; build the URL inline.
  await api.delete(
    `${API_BASE}/parent-onboarding/connection-groups/${groupId}/members/${patronId}?reason=${encodeURIComponent(reason)}`,
  );
}

// ---------------------------------------------------------------------------
// Confidentiality + approval-gated waitlist
// ---------------------------------------------------------------------------

export async function requestToJoinConfidentialGroup(
  groupId: number,
  payload: {
    patron_id: number;
    request_message?: string;
    consent_to_share_contact?: boolean;
  },
): Promise<ConfidentialJoinRequestResult> {
  return api.post<ConfidentialJoinRequestResult>(
    `${API_BASE}/parent-onboarding/connection-groups/${groupId}/request`,
    payload,
  );
}

export async function getApprovalQueue(
  groupId: number,
): Promise<ApprovalQueueResult> {
  return api.get(
    `${API_BASE}/parent-onboarding/connection-groups/${groupId}/approval-queue`,
  );
}

export async function decideApprovalRequest(
  groupId: number,
  memberId: number,
  payload: {
    decision: 'approve' | 'deny';
    decision_note?: string;
    patron_message?: string;
  },
): Promise<DecideRequestResult> {
  return api.post<DecideRequestResult>(
    `${API_BASE}/parent-onboarding/connection-groups/${groupId}/approval-queue/${memberId}/decide`,
    payload,
  );
}

// Issues DELETE /api/v1/parent-onboarding/connection-groups/{group_id}/members/{user_id} —
// the only self-leave route the backend exposes (see PR #825). The 2-arg shape
// the vitest already asserts was dropped from #825's squash-merge; this restores it.
export async function leaveConnectionGroup(groupId: number, userId: number): Promise<void> {
  return api.delete<void>(`${API_BASE}/parent-onboarding/connection-groups/${groupId}/members/${userId}`);
}

// ============================================================================
// Service Enrollments API
// ============================================================================

export async function createServiceEnrollment(data: {
  patron_id: number;
  service_name: string;
  service_provider?: string;
  coordinator_id?: number;
  notes?: string;
}): Promise<ServiceEnrollment> {
  return api.post<ServiceEnrollment>(`${API_BASE}/parent-onboarding/service-enrollments`, data);
}

export async function listServiceEnrollments(params?: {
  status?: EnrollmentFacilitationStatus;
  patron_id?: number;
  coordinator_id?: number;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{ enrollments: ServiceEnrollment[]; total: number }> {
  return api.get(`${API_BASE}/parent-onboarding/service-enrollments${buildQueryString(params)}`);
}

export async function getServiceEnrollment(id: number): Promise<ServiceEnrollment> {
  return api.get(`${API_BASE}/parent-onboarding/service-enrollments/${id}`);
}

export async function updateServiceEnrollmentStatus(id: number, data: {
  status: EnrollmentFacilitationStatus;
  denial_reason?: string;
  withdrawal_reason?: string;
  notes?: string;
}): Promise<ServiceEnrollment> {
  return api.post<ServiceEnrollment>(`${API_BASE}/parent-onboarding/service-enrollments/${id}/status`, data);
}

// ============================================================================
// Home Visits API
// ============================================================================

export async function createHomeVisit(data: {
  patron_id: number;
  visitor_id: number;
  purpose: HomeVisitPurpose;
  scheduled_date: string;
  scheduled_time?: string;
  address?: string;
  duration_minutes?: number;
  notes?: string;
}): Promise<ParentHomeVisit> {
  return api.post<ParentHomeVisit>(`${API_BASE}/parent-onboarding/home-visits`, data);
}

export async function listHomeVisits(params?: {
  status?: HomeVisitStatus;
  patron_id?: number;
  visitor_id?: number;
  purpose?: HomeVisitPurpose;
  date_from?: string;
  date_to?: string;
  search?: string;
  limit?: number;
  offset?: number;
}): Promise<{ visits: ParentHomeVisit[]; total: number }> {
  return api.get(`${API_BASE}/parent-onboarding/home-visits${buildQueryString(params)}`);
}

export async function getHomeVisit(id: number): Promise<ParentHomeVisit> {
  return api.get(`${API_BASE}/parent-onboarding/home-visits/${id}`);
}

export async function updateHomeVisit(id: number, data: Partial<ParentHomeVisit>): Promise<ParentHomeVisit> {
  return api.patch<ParentHomeVisit>(`${API_BASE}/parent-onboarding/home-visits/${id}`, data);
}

// ----------------------------------------------------------------------------
// Status-mutation client functions (home_visit_mutations_001).
//
// These replace the dead `updateHomeVisitStatus` (POST .../status, which the
// backend never had a route for -- every call would 404). Each function maps
// 1:1 to a backend route that validates the transition, writes a history row,
// and emits a pii_access_log entry.
// ----------------------------------------------------------------------------

export async function confirmHomeVisit(
  visitId: number,
  data: HomeVisitConfirmRequest = {},
): Promise<ParentHomeVisit> {
  return api.post<ParentHomeVisit>(
    `${API_BASE}/parent-onboarding/home-visits/${visitId}/confirm`,
    data,
  );
}

export async function completeHomeVisitWithOutcomes(
  visitId: number,
  data: HomeVisitCompleteRequest,
): Promise<ParentHomeVisit> {
  return api.post<ParentHomeVisit>(
    `${API_BASE}/parent-onboarding/home-visits/${visitId}/complete-with-outcomes`,
    data,
  );
}

export async function cancelHomeVisit(
  visitId: number,
  data: HomeVisitCancelRequest,
): Promise<ParentHomeVisit> {
  return api.post<ParentHomeVisit>(
    `${API_BASE}/parent-onboarding/home-visits/${visitId}/cancel`,
    data,
  );
}

export async function rescheduleHomeVisit(
  visitId: number,
  data: HomeVisitRescheduleRequest,
): Promise<HomeVisitRescheduleResult> {
  return api.post<HomeVisitRescheduleResult>(
    `${API_BASE}/parent-onboarding/home-visits/${visitId}/reschedule`,
    data,
  );
}

export async function checkHomeVisitConflicts(params: {
  visitor_id: number;
  date: string;
  exclude_visit_id?: number;
}): Promise<HomeVisitConflictCheck> {
  return api.get<HomeVisitConflictCheck>(
    `${API_BASE}/parent-onboarding/home-visits/conflicts${buildQueryString(params)}`,
  );
}

export async function getHomeVisitStatusHistory(
  visitId: number,
  limit = 50,
): Promise<HomeVisitStatusHistoryResult> {
  return api.get<HomeVisitStatusHistoryResult>(
    `${API_BASE}/parent-onboarding/home-visits/${visitId}/history?limit=${limit}`,
  );
}

export async function getMyHomeVisits(params?: {
  status?: HomeVisitStatus;
  limit?: number;
  offset?: number;
}): Promise<{ visits: ParentHomeVisit[]; total: number }> {
  return api.get(`${API_BASE}/parent-onboarding/home-visits/my${buildQueryString(params)}`);
}

// ============================================================================
// Lone-worker safety check-in (feature flag: home_visit_safety_enabled)
// ============================================================================

export async function homeVisitSafetyCheckin(
  visitId: number,
  visitDurationMinutes: number,
): Promise<HomeVisitSafetyResponse> {
  return api.post<HomeVisitSafetyResponse>(
    `${API_BASE}/parent-onboarding/home-visits/${visitId}/safety-checkin`,
    { visit_duration_minutes: visitDurationMinutes },
  );
}

export async function homeVisitSafetyCheckout(
  visitId: number,
): Promise<HomeVisitSafetyResponse> {
  return api.post<HomeVisitSafetyResponse>(
    `${API_BASE}/parent-onboarding/home-visits/${visitId}/safety-checkout`,
    {},
  );
}

export async function listOverdueHomeVisits(): Promise<{
  visits: OverdueHomeVisitSummary[];
  total: number;
}> {
  return api.get(`${API_BASE}/parent-onboarding/home-visits/overdue`);
}

export interface EligibleSafetyBuddy {
  id: number;
  full_name: string;
}

export async function listEligibleSafetyBuddies(): Promise<EligibleSafetyBuddy[]> {
  return api.get(`${API_BASE}/parent-onboarding/home-visits/eligible-buddies`);
}

// ============================================================================
// Resource Guide API
// ============================================================================

/** Fetch the resource guide. Pass `lang` (ISO 639-1, lowercase) to have
 * the backend substitute each item's title/description with the
 * matching translation when present. Untranslated items still come
 * back; the source-language copy is preserved so the UI can mark them
 * with a fallback indicator.
 *
 * Spec: docs/superpowers/specs/2026-05-18-l30-parent-onboarding-resources-multilingual.md
 */
export async function getResourceGuide(
  opts: { lang?: string } = {},
): Promise<ResourceGuideSection[]> {
  const qs = opts.lang ? `?lang=${encodeURIComponent(opts.lang)}` : '';
  return api.get(`${API_BASE}/parent-onboarding/resource-guide/sections${qs}`);
}

export async function getResourceGuideSection(id: number): Promise<ResourceGuideSection> {
  return api.get(`${API_BASE}/parent-onboarding/resource-guide/${id}`);
}

/**
 * Mark a resource guide item as freshly verified (staff-only).
 *
 * Sets last_verified_at = now() and verified_by_id = current user, and
 * auto-resolves any open flags on the item with resolution = verified_current.
 * Idempotent: re-verifying just advances the timestamp.
 */
export async function verifyResourceGuideItem(
  itemId: number,
): Promise<ResourceGuideItem> {
  return api.post(
    `${API_BASE}/parent-onboarding/resource-guide/items/${itemId}/verify`,
    {},
  );
}

/**
 * File a flag against a resource guide item ("flag as out of date").
 *
 * Any authenticated user may flag. Backend sends a best-effort email to
 * the last verifier; failures there are not surfaced to the caller.
 */
export async function flagResourceGuideItem(
  itemId: number,
  payload: { reason_code: ResourceGuideFlagReason; comment?: string },
): Promise<ResourceGuideFlag> {
  return api.post(
    `${API_BASE}/parent-onboarding/resource-guide/items/${itemId}/flags`,
    payload,
  );
}

/**
 * Staff queue: list resource guide flags ordered oldest first.
 */
export async function listResourceGuideFlags(
  status?: ResourceGuideFlagStatus,
): Promise<ResourceGuideFlag[]> {
  const query = status ? `?status=${status}` : '';
  return api.get(
    `${API_BASE}/parent-onboarding/resource-guide/flags${query}`,
  );
}

/**
 * Patch a flag's status (resolve / dismiss / reopen). Staff-only.
 */
export async function patchResourceGuideFlag(
  flagId: number,
  payload: {
    status: ResourceGuideFlagStatus;
    resolution?: ResourceGuideFlagResolution;
    resolution_notes?: string;
  },
): Promise<ResourceGuideFlag> {
  return api.patch(
    `${API_BASE}/parent-onboarding/resource-guide/flags/${flagId}`,
    payload,
  );
}

// ============================================================================
// Dashboard API
// ============================================================================

export async function getDashboard(): Promise<ParentOnboardingDashboard> {
  return api.get(`${API_BASE}/parent-onboarding/dashboard`);
}

// ----------------------------------------------------------------------------
// Weekly Summary Export
// ----------------------------------------------------------------------------

export type WeeklySummaryExportFormat = 'csv' | 'pdf'

export interface WeeklySummaryExportOptions {
  /** 'csv' is supported today; 'pdf' returns 422 from the backend (deferred). */
  format: WeeklySummaryExportFormat
  /** Optional ISO YYYY-MM-DD; defaults to today (library timezone, server-resolved). */
  endDate?: string
  /** Pass `"me"` to scope to the requester, an integer id for a specific coordinator, or undefined for whole team. */
  coordinatorId?: number | 'me'
}

export interface WeeklySummaryDownload {
  blob: Blob
  filename: string
}

/**
 * Download the anonymized weekly-summary report.
 *
 * The backend returns a streaming CSV with a Content-Disposition header
 * carrying the filename. This helper resolves to the blob plus that
 * filename so the caller can decide how to surface the download (typically
 * a hidden `<a download>` click).
 *
 * The fetch is performed with `fetch` directly (not the shared api-client)
 * because the api-client always parses the response as JSON; the report
 * body is CSV bytes.
 */
export async function downloadWeeklySummary(
  options: WeeklySummaryExportOptions,
): Promise<WeeklySummaryDownload> {
  const params = new URLSearchParams()
  params.set('format', options.format)
  if (options.endDate) params.set('end_date', options.endDate)
  if (options.coordinatorId !== undefined && options.coordinatorId !== null) {
    params.set('coordinator_id', String(options.coordinatorId))
  }

  const { getAccessToken } = await import('@/utils/tokenStore')
  const token = getAccessToken()
  const response = await fetch(
    `${API_BASE}/parent-onboarding/reports/weekly-summary?${params.toString()}`,
    {
      method: 'GET',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    },
  )
  if (!response.ok) {
    let detail = `Report download failed (${response.status})`
    try {
      const body = await response.json()
      if (body?.detail && typeof body.detail === 'string') detail = body.detail
    } catch {
      // Body wasn't JSON; keep the default detail.
    }
    throw new Error(detail)
  }

  const blob = await response.blob()
  const dispo = response.headers.get('Content-Disposition') || ''
  // RFC 6266 filename extraction. The backend writes `attachment; filename="..."`.
  const match = dispo.match(/filename="?([^";]+)"?/i)
  const filename = (match?.[1] || `parent-onboarding-weekly.${options.format}`).trim()

  return { blob, filename }
}

/**
 * Convenience: download + click. Side-effecting; resolves once the
 * download has been triggered in the browser.
 */
export async function triggerWeeklySummaryDownload(
  options: WeeklySummaryExportOptions,
): Promise<{ filename: string }> {
  const { blob, filename } = await downloadWeeklySummary(options)
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  window.URL.revokeObjectURL(url)
  a.remove()
  return { filename }
}

// ============================================================================
// Home Visit Day Plan (feature flag: home_visit_day_plan_enabled)
// ============================================================================

export interface HomeVisitAccessNotes {
  has_steps: boolean;
  has_elevator: boolean;
  multi_floor: boolean;
  dog_on_premises: boolean;
  dog_safety_note?: string | null;
  primary_language?: string | null;
  needs_interpreter: boolean;
  buzzer_or_intercom?: string | null;
  parking_notes?: string | null;
  other_notes?: string | null;
  updated_at?: string | null;
  updated_by_id?: number | null;
}

export type HomeVisitAccessNotesUpsert = Partial<
  Omit<HomeVisitAccessNotes, 'updated_at' | 'updated_by_id'>
>;

export interface DayPlanLeg {
  drive_minutes: number;
  walk_minutes: number;
  distance_km: number;
  // 'osrm' = real routing; 'haversine' = great-circle fallback when OSRM
  // is unreachable. The UI surfaces this so staff know whether the ETA
  // is from a router or a guess.
  provider: 'osrm' | 'haversine';
}

export interface DayPlanStop {
  visit_id: number;
  sort_index: number;
  scheduled_time?: string | null;
  patron_id: number;
  patron_name?: string | null;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  purpose: HomeVisitPurpose;
  status: HomeVisitStatus;
  access_notes?: HomeVisitAccessNotes | null;
  leg_from_previous?: DayPlanLeg | null;
  manual_order: boolean;
}

export interface DayPlanResponse {
  date: string; // YYYY-MM-DD
  visitor_id: number;
  stops: DayPlanStop[];
  total_drive_minutes: number;
  total_distance_km: number;
  // e.g. ['no_geocode_for_visit_42'] -- UI maps these to per-stop badges.
  warnings: string[];
}

export async function getHomeVisitDayPlan(date: string): Promise<DayPlanResponse> {
  return api.get(
    `${API_BASE}/parent-onboarding/home-visits/day-plan${buildQueryString({ date })}`,
  );
}

export async function setHomeVisitDayPlanSort(
  visitId: number,
  sortIndex: number | null,
): Promise<DayPlanResponse> {
  return api.patch<DayPlanResponse>(
    `${API_BASE}/parent-onboarding/home-visits/${visitId}/day-plan-sort`,
    { sort_index: sortIndex },
  );
}

export async function geocodeHomeVisit(
  visitId: number,
  manual?: { lat: number; lng: number },
): Promise<ParentHomeVisit> {
  return api.post<ParentHomeVisit>(
    `${API_BASE}/parent-onboarding/home-visits/${visitId}/geocode`,
    manual ?? null,
  );
}

export async function getHomeVisitAccessNotes(
  patronId: number,
): Promise<HomeVisitAccessNotes> {
  return api.get(`${API_BASE}/parent-onboarding/home-visit-access-notes/${patronId}`);
}

export async function setHomeVisitAccessNotes(
  patronId: number,
  notes: HomeVisitAccessNotesUpsert,
): Promise<HomeVisitAccessNotes> {
  return api.put<HomeVisitAccessNotes>(
    `${API_BASE}/parent-onboarding/home-visit-access-notes/${patronId}`,
    notes,
  );
}

// ============================================================================
// Family Snapshot pane (read-only, consent-gated)
//
// Spec: docs/superpowers/specs/2026-05-18-l30-parent-onboarding-session-family-snapshot.md
// Every backend GET/POST here writes a pii_access_log row server-side.
// ============================================================================

export type FamilySnapshotConsentStatus = 'granted' | 'revoked' | 'not_requested';

export interface FamilySnapshotMember {
  first_name_revealed: string;
  age_range: string;
  is_parent: boolean;
}

export interface FamilySnapshot {
  patron_id: number;
  consent_status: FamilySnapshotConsentStatus;
  consent_recorded_at?: string | null;
  language_preference?: string | null;
  language_preference_label?: string | null;
  household_size?: number | null;
  household_members: FamilySnapshotMember[];
  household_notes_summary?: string | null;
  baby_age_months?: number | null;
  sensitive_fields_hidden: boolean;
}

export interface PatronFamilySnapshotConsentStatus {
  patron_id: number;
  consent_status: FamilySnapshotConsentStatus;
  consent_recorded_at?: string | null;
  recorded_by_staff_id?: number | null;
}

export interface PatronConsentDecision {
  granted: boolean;
  notes?: string | null;
}

export interface PatronConsentRecord {
  id: number;
  patron_id: number;
  consent_type: string;
  granted: boolean;
  recorded_by_staff_id: number | null;
  recorded_at: string;
  revoked_at: string | null;
  notes: string | null;
}

export async function getSessionFamilySnapshot(
  sessionId: number,
): Promise<FamilySnapshot> {
  return api.get(
    `${API_BASE}/parent-onboarding/sessions/${sessionId}/family-snapshot`,
  );
}

export async function revealSessionFamilySnapshot(
  sessionId: number,
): Promise<FamilySnapshot> {
  return api.post(
    `${API_BASE}/parent-onboarding/sessions/${sessionId}/family-snapshot/reveal`,
    null,
  );
}

export async function getPatronFamilySnapshotConsent(
  patronId: number,
): Promise<PatronFamilySnapshotConsentStatus> {
  return api.get(
    `${API_BASE}/parent-onboarding/patrons/${patronId}/consent/family-snapshot`,
  );
}

export async function recordPatronFamilySnapshotConsent(
  patronId: number,
  decision: PatronConsentDecision,
): Promise<PatronConsentRecord> {
  return api.post(
    `${API_BASE}/parent-onboarding/patrons/${patronId}/consent/family-snapshot`,
    decision,
  );
}
