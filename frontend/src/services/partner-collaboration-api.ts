/**
 * Partner Collaboration API
 *
 * Provides endpoints for:
 * - Shared event calendar management
 * - Resource sharing requests
 * - Co-sponsored program tracking
 * - Partner contact directory
 * - Partnership meetings
 * - MOUs and agreements
 * - Joint grant opportunities
 * - Impact reporting
 * - Partner recognition and appreciation
 */

import { fetchApi } from './api';

// TypeScript Interfaces

interface SharedEventData {
  title: string
  description?: string
  event_date: string
  start_time?: string
  end_time?: string
  location?: string
  partner_ids: number[]
  event_type?: string
  is_public?: boolean
}

interface EventQueryParams {
  start_date?: string
  end_date?: string
  event_type?: string
}

interface ResourceRequestData {
  resource_type: string
  description: string
  quantity?: number
  needed_by_date?: string
  fulfillment_details?: string
  status?: string
}

interface ResourceRequestQueryParams {
  status?: string
  resource_type?: string
}

interface ProgramData {
  title: string
  description?: string
  start_date: string
  end_date?: string
  partner_ids: number[]
  program_type?: string
  budget_allocation?: number
  status?: string
}

interface ProgramSessionData {
  session_date: string
  start_time?: string
  duration_minutes?: number
  location?: string
  facilitator?: string
  attendance_count?: number
  notes?: string
}

interface PartnerContactData {
  name: string
  title?: string
  email?: string
  phone?: string
  is_primary?: boolean
  notes?: string
}

interface MeetingData {
  meeting_date: string
  meeting_time?: string
  meeting_type: string
  agenda?: string
  attendees?: string[]
  location?: string
  notes?: string
}

interface AgreementData {
  agreement_type: string
  title: string
  description?: string
  effective_date: string
  expiration_date?: string
  renewal_terms?: string
  terms?: string
  responsibilities?: Record<string, string>
}

interface GrantOpportunityData {
  title: string
  funding_organization: string
  application_deadline: string
  award_amount?: number
  description?: string
  eligibility_requirements?: string
  partner_ids?: number[]
  status?: string
}

interface ImpactReportData {
  reporting_period_start: string
  reporting_period_end: string
  program_participants?: number
  services_provided?: number
  community_impact_summary?: string
  challenges_encountered?: string
  successes?: string
  metrics?: Record<string, unknown>
}

interface RecognitionData {
  recognition_type: string
  description?: string
  date?: string
  public_acknowledgment?: boolean
}

interface ThankYouMessageData {
  message: string
  occasion?: string
  sent_by_id?: number
  is_formal?: boolean
}

// Shared Event Calendar
export async function createSharedEvent(data: SharedEventData) {
  return fetchApi('/partner-collaboration/events', { method: 'POST', body: data });
}

export async function getPartnerEvents(partnerId: number, params?: EventQueryParams) {
  const queryParams = new URLSearchParams(params as Record<string, string>);
  return fetchApi(`/partner-collaboration/events/partner/${partnerId}?${queryParams}`);
}

export async function updateSharedEvent(eventId: number, data: Partial<SharedEventData>) {
  return fetchApi(`/partner-collaboration/events/${eventId}`, { method: 'PUT', body: data });
}

// Resource Sharing Requests
export async function createResourceRequest(data: ResourceRequestData) {
  return fetchApi('/partner-collaboration/resource-requests', { method: 'POST', body: data });
}

export async function getPartnerResourceRequests(partnerId: number, params?: ResourceRequestQueryParams) {
  const queryParams = new URLSearchParams(params as Record<string, string>);
  return fetchApi(`/partner-collaboration/resource-requests/partner/${partnerId}?${queryParams}`);
}

export async function updateResourceRequest(requestId: number, data: Partial<ResourceRequestData>) {
  return fetchApi(`/partner-collaboration/resource-requests/${requestId}`, { method: 'PUT', body: data });
}

export async function approveResourceRequest(requestId: number, approvalNotes?: string) {
  const params = approvalNotes ? `?approval_notes=${encodeURIComponent(approvalNotes)}` : '';
  return fetchApi(`/partner-collaboration/resource-requests/${requestId}/approve${params}`, { method: 'POST' });
}

// Co-Sponsored Programs
export async function createProgram(data: ProgramData) {
  return fetchApi('/partner-collaboration/programs', { method: 'POST', body: data });
}

export async function getPartnerPrograms(partnerId: number, status?: string) {
  const params = status ? `?status=${status}` : '';
  return fetchApi(`/partner-collaboration/programs/partner/${partnerId}${params}`);
}

export async function addProgramSession(programId: number, data: ProgramSessionData) {
  return fetchApi(`/partner-collaboration/programs/${programId}/sessions`, { method: 'POST', body: data });
}

// Partner Contact Directory
export async function addPartnerContact(partnerId: number, data: PartnerContactData) {
  return fetchApi(`/partner-collaboration/contacts?partner_id=${partnerId}`, { method: 'POST', body: data });
}

export async function getPartnerContacts(partnerId: number, isPrimary?: boolean) {
  const params = isPrimary !== undefined ? `?is_primary=${isPrimary}` : '';
  return fetchApi(`/partner-collaboration/contacts/partner/${partnerId}${params}`);
}

export async function updatePartnerContact(contactId: number, data: Partial<PartnerContactData>) {
  return fetchApi(`/partner-collaboration/contacts/${contactId}`, { method: 'PUT', body: data });
}

// Partnership Meetings
export async function createMeeting(partnerId: number, data: MeetingData) {
  return fetchApi(`/partner-collaboration/meetings?partner_id=${partnerId}`, { method: 'POST', body: data });
}

export async function getPartnerMeetings(partnerId: number, meetingType?: string) {
  const params = meetingType ? `?meeting_type=${meetingType}` : '';
  return fetchApi(`/partner-collaboration/meetings/partner/${partnerId}${params}`);
}

// Partnership Agreements and MOUs
export async function createAgreement(partnerId: number, data: AgreementData) {
  return fetchApi(`/partner-collaboration/agreements?partner_id=${partnerId}`, { method: 'POST', body: data });
}

export async function getPartnerAgreements(partnerId: number) {
  return fetchApi(`/partner-collaboration/agreements/partner/${partnerId}`);
}

export async function signAgreement(agreementId: number) {
  return fetchApi(`/partner-collaboration/agreements/${agreementId}/sign`, { method: 'POST' });
}

// Joint Grant Opportunities
export async function createGrantOpportunity(data: GrantOpportunityData) {
  return fetchApi('/partner-collaboration/grants', { method: 'POST', body: data });
}

export async function listGrantOpportunities() {
  return fetchApi('/partner-collaboration/grants');
}

// Impact Reporting
export async function createImpactReport(partnerId: number, data: ImpactReportData) {
  return fetchApi(`/partner-collaboration/impact-reports?partner_id=${partnerId}`, { method: 'POST', body: data });
}

export async function getPartnerImpactReports(partnerId: number) {
  return fetchApi(`/partner-collaboration/impact-reports/partner/${partnerId}`);
}

// Partner Recognition and Appreciation
export async function createRecognition(partnerId: number, data: RecognitionData) {
  return fetchApi(`/partner-collaboration/recognition?partner_id=${partnerId}`, { method: 'POST', body: data });
}

export async function getPartnerRecognition(partnerId: number) {
  return fetchApi(`/partner-collaboration/recognition/partner/${partnerId}`);
}

export async function sendThankYou(partnerId: number, data: ThankYouMessageData) {
  return fetchApi(`/partner-collaboration/thank-you?partner_id=${partnerId}`, { method: 'POST', body: data });
}

export async function getThankYouMessages(partnerId: number) {
  return fetchApi(`/partner-collaboration/thank-you/partner/${partnerId}`);
}
