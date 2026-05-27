/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Outreach Operations
 *
 * Partner and outreach program management including:
 * - Partner bulk status updates
 * - Visit management and cancellation
 * - Bulk checkout extensions and deposit forfeiture
 * - Export and reporting functions
 * - Activity and engagement audits
 */

import { fetchApi } from '@/lib/api-client';

// ============================================================================
// Types
// ============================================================================

export interface Partner {
  id: number;
  name: string;
  email?: string;
  phone?: string;
  status: string;
  created_at: string;
}

export interface Visit {
  id: number;
  partner_id: number;
  visit_date: string;
  status: string;
  items_delivered: number;
}

export interface BulkCheckout {
  id: number;
  partner_id: number;
  checkout_date: string;
  due_date: string;
  item_count: number;
}

export interface NotificationTemplate {
  id: number;
  name: string;
  subject: string;
  body: string;
  template_type: string;
}

export interface NotificationLog {
  id: number;
  template_id: number;
  recipient: string;
  sent_at: string;
  status: string;
}

// ============================================================================
// Partner Management
// ============================================================================

export async function bulkUpdatePartnerStatus(
  partnerIds: number[],
  status: string,
  reason?: string
): Promise<{ updated_count: number }> {
  return fetchApi('/staff/outreach/partners/bulk-status', {
    method: 'POST',
    body: { partner_ids: partnerIds, status, reason },
  });
}

export async function getPartnerActivityReport(
  partnerId: number,
  startDate?: string,
  endDate?: string
 
): Promise<unknown> {
  const params = new URLSearchParams();
  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);
  const queryString = params.toString();
  return fetchApi(
    `/staff/outreach/partners/${partnerId}/activity-report${queryString ? `?${queryString}` : ''}`,
    { method: 'GET' }
  );
}

export async function getPartnerEngagementAudit(
  partnerId: number
 
): Promise<unknown> {
  return fetchApi(
    `/staff/outreach/partners/${partnerId}/engagement-audit`,
    { method: 'GET' }
  );
}

// ============================================================================
// Visit Management
// ============================================================================

export async function bulkCancelVisits(
  visitIds: number[],
  reason: string
): Promise<{ cancelled_count: number }> {
  return fetchApi('/staff/outreach/visits/bulk-cancel', {
    method: 'POST',
    body: { visit_ids: visitIds, reason },
  });
}

export async function getVisitCompletionAudit(
  partnerId: number
 
): Promise<unknown> {
  return fetchApi(
    `/staff/outreach/partners/${partnerId}/visit-audit`,
    { method: 'GET' }
  );
}

// ============================================================================
// Bulk Operations
// ============================================================================

export async function bulkExtendDueDates(
  checkoutIds: number[],
  daysToExtend: number,
  reason?: string
): Promise<{ extended_count: number }> {
  return fetchApi('/staff/outreach/checkouts/bulk-extend', {
    method: 'POST',
    body: { checkout_ids: checkoutIds, days_to_extend: daysToExtend, reason },
  });
}

export async function getBulkCheckoutExtendStatus(): Promise<unknown> {
  return fetchApi('/staff/outreach/checkouts/bulk-extend-status', {
    method: 'GET',
  });
}

export async function bulkForfeitDeposits(
  depositIds: number[],
  reason: string
): Promise<{ forfeited_count: number }> {
  return fetchApi('/staff/outreach/deposits/bulk-forfeit', {
    method: 'POST',
    body: { deposit_ids: depositIds, reason },
  });
}

export async function getDepositBulkForfeitStatus(): Promise<unknown> {
  return fetchApi('/staff/outreach/deposits/bulk-forfeit-status', {
    method: 'GET',
  });
}

// ============================================================================
// Reporting & Analytics
// ============================================================================

export async function getOverdueSummary(
  branchId?: number
 
): Promise<unknown> {
  const params = new URLSearchParams();
  if (branchId) params.append('branch_id', String(branchId));
  const queryString = params.toString();
  return fetchApi(
    `/staff/outreach/reports/overdue-summary${queryString ? `?${queryString}` : ''}`,
    { method: 'GET' }
  );
}

export async function getDepositSummary(
  branchId?: number
 
): Promise<unknown> {
  const params = new URLSearchParams();
  if (branchId) params.append('branch_id', String(branchId));
  const queryString = params.toString();
  return fetchApi(
    `/staff/outreach/reports/deposit-summary${queryString ? `?${queryString}` : ''}`,
    { method: 'GET' }
  );
}

export async function regenerateStatistics(
  includePartners?: boolean,
  includeVisits?: boolean,
  includeCheckouts?: boolean
 
): Promise<unknown> {
  return fetchApi('/staff/outreach/statistics/regenerate', {
    method: 'POST',
    body: { include_partners: includePartners, include_visits: includeVisits, include_checkouts: includeCheckouts },
  });
}

// ============================================================================
// Export Functions
// ============================================================================

export async function exportPartnersCsv(
  statusFilter?: string
): Promise<Blob> {
  const params = new URLSearchParams();
  if (statusFilter) params.append('status', statusFilter);
  const queryString = params.toString();
  const response = await fetch(
    `/staff/outreach/partners/export${queryString ? `?${queryString}` : ''}`,
    { headers: { Accept: 'text/csv' } }
  );
  if (!response.ok) throw new Error('Failed to export partners');
  return response.blob();
}

export async function exportVisitsCsv(
  partnerId?: number,
  statusFilter?: string
): Promise<Blob> {
  const params = new URLSearchParams();
  if (partnerId) params.append('partner_id', String(partnerId));
  if (statusFilter) params.append('status', statusFilter);
  const queryString = params.toString();
  const response = await fetch(
    `/staff/outreach/visits/export${queryString ? `?${queryString}` : ''}`,
    { headers: { Accept: 'text/csv' } }
  );
  if (!response.ok) throw new Error('Failed to export visits');
  return response.blob();
}

export async function exportBulkCheckoutsCsv(
  partnerId?: number
): Promise<Blob> {
  const params = new URLSearchParams();
  if (partnerId) params.append('partner_id', String(partnerId));
  const queryString = params.toString();
  const response = await fetch(
    `/staff/outreach/checkouts/export${queryString ? `?${queryString}` : ''}`,
    { headers: { Accept: 'text/csv' } }
  );
  if (!response.ok) throw new Error('Failed to export checkouts');
  return response.blob();
}

export async function exportDepositsCsv(
  partnerId?: number,
  statusFilter?: string
): Promise<Blob> {
  const params = new URLSearchParams();
  if (partnerId) params.append('partner_id', String(partnerId));
  if (statusFilter) params.append('status', statusFilter);
  const queryString = params.toString();
  const response = await fetch(
    `/staff/outreach/deposits/export${queryString ? `?${queryString}` : ''}`,
    { headers: { Accept: 'text/csv' } }
  );
  if (!response.ok) throw new Error('Failed to export deposits');
  return response.blob();
}

export async function exportInstitutionalCardsCsv(
  partnerId?: number
): Promise<Blob> {
  const params = new URLSearchParams();
  if (partnerId) params.append('partner_id', String(partnerId));
  const queryString = params.toString();
  const response = await fetch(
    `/staff/outreach/cards/export${queryString ? `?${queryString}` : ''}`,
    { headers: { Accept: 'text/csv' } }
  );
  if (!response.ok) throw new Error('Failed to export institutional cards');
  return response.blob();
}

// ============================================================================
// Notification Templates & Logs
// ============================================================================

export async function listNotificationTemplates(): Promise<NotificationTemplate[]> {
  return fetchApi('/staff/outreach/notification-templates', {
    method: 'GET',
  });
}

export async function createNotificationTemplate(
  name: string,
  subject: string,
  body: string,
  templateType: string
): Promise<NotificationTemplate> {
  return fetchApi('/staff/outreach/notification-templates', {
    method: 'POST',
    body: { name, subject, body, template_type: templateType },
  });
}

export async function previewNotification(
  templateId: number,
  partnerId: number
 
): Promise<unknown> {
  return fetchApi('/staff/outreach/notification-templates/preview', {
    method: 'POST',
    body: { template_id: templateId, partner_id: partnerId },
  });
}

export async function listNotificationLogs(
  templateId?: number,
  limit?: number,
  offset?: number
 
): Promise<unknown> {
  const params = new URLSearchParams();
  if (templateId) params.append('template_id', String(templateId));
  if (limit) params.append('limit', String(limit));
  if (offset) params.append('offset', String(offset));
  const queryString = params.toString();
  return fetchApi(
    `/staff/outreach/notification-logs${queryString ? `?${queryString}` : ''}`,
    { method: 'GET' }
  );
}

export async function getNotificationStats(): Promise<unknown> {
  return fetchApi('/staff/outreach/notification-logs/stats', {
    method: 'GET',
  });
}
