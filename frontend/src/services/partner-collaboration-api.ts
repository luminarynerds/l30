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

// Shared Event Calendar
export async function createSharedEvent(data: any) {
  return fetchApi('/partner-collaboration/events', { method: 'POST', body: data });
}

export async function getPartnerEvents(partnerId: number, params?: any) {
  const queryParams = new URLSearchParams(params);
  return fetchApi(`/partner-collaboration/events/partner/${partnerId}?${queryParams}`);
}

export async function updateSharedEvent(eventId: number, data: any) {
  return fetchApi(`/partner-collaboration/events/${eventId}`, { method: 'PUT', body: data });
}

// Resource Sharing Requests
export async function createResourceRequest(data: any) {
  return fetchApi('/partner-collaboration/resource-requests', { method: 'POST', body: data });
}

export async function getPartnerResourceRequests(partnerId: number, params?: any) {
  const queryParams = new URLSearchParams(params);
  return fetchApi(`/partner-collaboration/resource-requests/partner/${partnerId}?${queryParams}`);
}

export async function updateResourceRequest(requestId: number, data: any) {
  return fetchApi(`/partner-collaboration/resource-requests/${requestId}`, { method: 'PUT', body: data });
}

export async function approveResourceRequest(requestId: number, approvalNotes?: string) {
  const params = approvalNotes ? `?approval_notes=${encodeURIComponent(approvalNotes)}` : '';
  return fetchApi(`/partner-collaboration/resource-requests/${requestId}/approve${params}`, { method: 'POST' });
}

// Co-Sponsored Programs
export async function createProgram(data: any) {
  return fetchApi('/partner-collaboration/programs', { method: 'POST', body: data });
}

export async function getPartnerPrograms(partnerId: number, status?: string) {
  const params = status ? `?status=${status}` : '';
  return fetchApi(`/partner-collaboration/programs/partner/${partnerId}${params}`);
}

export async function addProgramSession(programId: number, data: any) {
  return fetchApi(`/partner-collaboration/programs/${programId}/sessions`, { method: 'POST', body: data });
}

// Partner Contact Directory
export async function addPartnerContact(partnerId: number, data: any) {
  return fetchApi(`/partner-collaboration/contacts?partner_id=${partnerId}`, { method: 'POST', body: data });
}

export async function getPartnerContacts(partnerId: number, isPrimary?: boolean) {
  const params = isPrimary !== undefined ? `?is_primary=${isPrimary}` : '';
  return fetchApi(`/partner-collaboration/contacts/partner/${partnerId}${params}`);
}

export async function updatePartnerContact(contactId: number, data: any) {
  return fetchApi(`/partner-collaboration/contacts/${contactId}`, { method: 'PUT', body: data });
}

// Partnership Meetings
export async function createMeeting(partnerId: number, data: any) {
  return fetchApi(`/partner-collaboration/meetings?partner_id=${partnerId}`, { method: 'POST', body: data });
}

export async function getPartnerMeetings(partnerId: number, meetingType?: string) {
  const params = meetingType ? `?meeting_type=${meetingType}` : '';
  return fetchApi(`/partner-collaboration/meetings/partner/${partnerId}${params}`);
}

// Partnership Agreements and MOUs
export async function createAgreement(partnerId: number, data: any) {
  return fetchApi(`/partner-collaboration/agreements?partner_id=${partnerId}`, { method: 'POST', body: data });
}

export async function getPartnerAgreements(partnerId: number) {
  return fetchApi(`/partner-collaboration/agreements/partner/${partnerId}`);
}

export async function signAgreement(agreementId: number) {
  return fetchApi(`/partner-collaboration/agreements/${agreementId}/sign`, { method: 'POST' });
}

// Joint Grant Opportunities
export async function createGrantOpportunity(data: any) {
  return fetchApi('/partner-collaboration/grants', { method: 'POST', body: data });
}

export async function listGrantOpportunities() {
  return fetchApi('/partner-collaboration/grants');
}

// Impact Reporting
export async function createImpactReport(partnerId: number, data: any) {
  return fetchApi(`/partner-collaboration/impact-reports?partner_id=${partnerId}`, { method: 'POST', body: data });
}

export async function getPartnerImpactReports(partnerId: number) {
  return fetchApi(`/partner-collaboration/impact-reports/partner/${partnerId}`);
}

// Partner Recognition and Appreciation
export async function createRecognition(partnerId: number, data: any) {
  return fetchApi(`/partner-collaboration/recognition?partner_id=${partnerId}`, { method: 'POST', body: data });
}

export async function getPartnerRecognition(partnerId: number) {
  return fetchApi(`/partner-collaboration/recognition/partner/${partnerId}`);
}

export async function sendThankYou(partnerId: number, data: any) {
  return fetchApi(`/partner-collaboration/thank-you?partner_id=${partnerId}`, { method: 'POST', body: data });
}

export async function getThankYouMessages(partnerId: number) {
  return fetchApi(`/partner-collaboration/thank-you/partner/${partnerId}`);
}
