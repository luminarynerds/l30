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

export * from './parent-onboarding-connection-groups-api';
export * from './parent-onboarding-home-visits-api';
export * from './parent-onboarding-resource-guide-api';
export * from './parent-onboarding-service-enrollments-api';
export * from './parent-onboarding-childcare-api';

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
