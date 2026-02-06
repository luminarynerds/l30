/**
 * Staff Patron Account Management API
 *
 * Comprehensive staff interface for:
 * - Patron listing and search
 * - Patron details view
 * - Patron profile updates
 * - Patron blocking/unblocking/suspension
 * - Bulk operations
 * - Activity tracking
 * - Quick circulation actions
 */

import { fetchApi } from './api';

// Patron Statistics
export async function getPatronStatistics() {
  return fetchApi('/staff/patrons/statistics');
}

// Patron Management
export async function listPatrons(params?: any) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/staff/patrons?${queryParams}`);
}

export async function getPatronDetail(patronId: number) {
  return fetchApi(`/staff/patrons/${patronId}`);
}

export async function updatePatron(patronId: number, data: any) {
  return fetchApi(`/staff/patrons/${patronId}`, { method: 'PUT', body: data });
}

export async function blockUnblockPatron(patronId: number, data: { blocked: boolean; reason?: string }) {
  return fetchApi(`/staff/patrons/${patronId}/block`, { method: 'POST', body: data });
}

export async function updatePatronStatus(patronId: number, data: {
  action: 'block' | 'unblock' | 'suspend' | 'unsuspend';
  reason?: string;
  suspended_until?: string;
}) {
  return fetchApi(`/staff/patrons/${patronId}/status`, { method: 'POST', body: data });
}

// Staff Management
export async function listStaff(params?: any) {
  const queryParams = new URLSearchParams(params);
  return fetchApi(`/staff?${queryParams}`);
}

export async function getStaffMember(staffId: number) {
  return fetchApi(`/staff/${staffId}`);
}

// Bulk Operations
export async function bulkBlockPatrons(data: {
  patron_ids: number[];
  blocked: boolean;
  reason?: string;
}) {
  return fetchApi('/staff/patrons/bulk-block', { method: 'POST', body: data });
}

export async function bulkWaiveFines(data: {
  patron_ids: number[];
  reason?: string;
}) {
  return fetchApi('/staff/patrons/bulk-waive-fines', { method: 'POST', body: data });
}

export async function bulkSendNotification(data: {
  patron_ids: number[];
  subject: string;
  message: string;
  notification_type?: string;
}) {
  return fetchApi('/staff/patrons/bulk-notify', { method: 'POST', body: data });
}

export async function exportPatrons(params?: any) {
  const queryParams = new URLSearchParams(params);
  return fetchApi(`/staff/patrons/export?${queryParams}`);
}

// Patron Activity Timeline
export async function getPatronActivity(patronId: number, params?: any) {
  const queryParams = new URLSearchParams(params);
  return fetchApi(`/staff/patrons/${patronId}/activity?${queryParams}`);
}

// Patron Photo Management
export async function uploadPatronPhoto(patronId: number, data: {
  photo_data: string;
  content_type?: string;
}) {
  return fetchApi(`/staff/patrons/${patronId}/photo`, { method: 'POST', body: data });
}

export async function deletePatronPhoto(patronId: number) {
  return fetchApi(`/staff/patrons/${patronId}/photo`, { method: 'DELETE' });
}

// Quick Circulation
export async function quickCheckoutForPatron(patronId: number, data: { barcode: string }) {
  return fetchApi(`/staff/patrons/${patronId}/quick-checkout`, { method: 'POST', body: data });
}

export async function renewAllEligibleForPatron(patronId: number) {
  return fetchApi(`/staff/patrons/${patronId}/renew-all`, { method: 'POST' });
}

export async function returnAllForPatron(patronId: number) {
  return fetchApi(`/staff/patrons/${patronId}/return-all`, { method: 'POST' });
}

export async function placeHoldForPatron(patronId: number, data: { item_id: number }) {
  return fetchApi(`/staff/patrons/${patronId}/place-hold`, { method: 'POST', body: data });
}

// Family/Linked Accounts
export async function getPatronFamily(patronId: number) {
  return fetchApi(`/staff/patrons/${patronId}/family`);
}
