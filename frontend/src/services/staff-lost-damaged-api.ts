/**
 * Staff Lost & Damaged Item Management API
 *
 * Comprehensive API for managing:
 * - Lost items (mark lost, process found, write off)
 * - Damaged items (report, assess, mending queue, withdraw)
 * - Claims returned disputes
 * - Financial and inventory reports
 * - Workflow settings
 */

import { fetchApi } from './api';

// ============================================================================
// Type Definitions
// ============================================================================

export interface LostItemRecord {
  id: number;
  item_copy_id: number;
  checkout_id: number;
  catalog_item_id: number;
  patron_id: number;
  status: string;
  lost_type: string;
  item_price: string;
  processing_fee: string;
  replacement_cost: string;
  credit_amount?: string;
  days_overdue_at_loss?: number;
  report_notes?: string;
  resolution_notes?: string;
  reported_at: string;
  confirmed_at?: string;
  charged_at?: string;
  found_at?: string;
  written_off_at?: string;
  last_known_location?: string;
  patron_name?: string;
  item_title?: string;
  fine_amount?: string;
  fine_status?: string;
}

export interface DamagedItemRecord {
  id: number;
  item_copy_id: number;
  checkout_id?: number;
  catalog_item_id: number;
  patron_id?: number;
  status: string;
  severity: string;
  damage_types: string[];
  damage_description: string;
  photo_urls?: string[];
  assessment_notes?: string;
  is_patron_responsible: boolean;
  estimated_repair_cost?: string;
  actual_repair_cost?: string;
  replacement_cost?: string;
  charge_amount?: string;
  repair_priority?: number;
  repair_notes?: string;
  reported_at: string;
  assessed_at?: string;
  resolved_at?: string;
  patron_name?: string;
  item_title?: string;
  fine_status?: string;
}

export interface MendingQueueEntry {
  id: number;
  damaged_item_record_id: number;
  item_copy_id: number;
  priority: number;
  queue_position?: number;
  repair_type?: string;
  repair_instructions?: string;
  materials_needed?: string[];
  estimated_time_hours?: number;
  estimated_cost?: string;
  actual_cost?: string;
  is_in_progress: boolean;
  is_completed: boolean;
  added_at: string;
  started_at?: string;
  completed_at?: string;
  notes?: string;
  completion_notes?: string;
  item_title?: string;
  assigned_to_name?: string;
}

export interface ClaimsReturnedDispute {
  id: number;
  lost_item_record_id?: number;
  item_copy_id: number;
  checkout_id: number;
  patron_id: number;
  status: string;
  patron_statement: string;
  claimed_return_date?: string;
  claimed_return_location?: string;
  investigation_notes?: string;
  search_locations?: string[];
  resolution?: string;
  resolution_reason?: string;
  credit_amount?: string;
  patron_previous_claims_count?: number;
  filed_at: string;
  reviewed_at?: string;
  resolved_at?: string;
  patron_name?: string;
  item_title?: string;
  reviewer_name?: string;
}

// ============================================================================
// Lost Item Endpoints
// ============================================================================

/**
 * Mark an item as lost
 */
export async function markItemLost(data: {
  checkout_id: number;
  lost_type: string;
  report_notes?: string;
  custom_replacement_cost?: string;
  send_notification?: boolean;
}) {
  return fetchApi('/staff/lost-damaged/lost-items/mark', {
    method: 'POST',
    body: data,
  });
}

/**
 * Process a found item that was previously marked lost
 */
export async function processFoundItem(data: {
  lost_record_id: number;
  found_condition: string;
  resolution_notes?: string;
  send_notification?: boolean;
}) {
  return fetchApi('/staff/lost-damaged/lost-items/found', {
    method: 'POST',
    body: data,
  });
}

/**
 * Write off a lost item that will not be recovered
 */
export async function writeOffLostItem(recordId: number, notes?: string) {
  return fetchApi(`/staff/lost-damaged/lost-items/${recordId}/write-off`, {
    method: 'POST',
    body: { notes },
  });
}

/**
 * List lost item records with filtering
 */
export async function listLostItems(params?: {
  status?: string;
  lost_type?: string;
  patron_id?: number;
  days_ago?: number;
  limit?: number;
  offset?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/staff/lost-damaged/lost-items?${queryParams}`);
}

/**
 * Automatically convert overdue items to lost
 */
export async function autoConvertOverdueToLost(data: {
  threshold_days: number;
  dry_run?: boolean;
}) {
  return fetchApi('/staff/lost-damaged/lost-items/auto-convert', {
    method: 'POST',
    body: data,
  });
}

// ============================================================================
// Damaged Item Endpoints
// ============================================================================

/**
 * Report damage to an item
 */
export async function reportDamage(data: {
  item_copy_id: number;
  damage_types: string[];
  damage_description: string;
  severity: string;
  checkout_id?: number;
  patron_id?: number;
  is_patron_responsible?: boolean;
  photo_urls?: string[];
  send_notification?: boolean;
}) {
  return fetchApi('/staff/lost-damaged/damaged-items/report', {
    method: 'POST',
    body: data,
  });
}

/**
 * Complete the assessment of a damaged item
 */
export async function completeAssessment(data: {
  damage_record_id: number;
  is_repairable: boolean;
  charge_patron?: boolean;
  charge_amount?: string;
  assessment_notes?: string;
  patron_responsibility_reason?: string;
  send_notification?: boolean;
}) {
  return fetchApi('/staff/lost-damaged/damaged-items/assess', {
    method: 'POST',
    body: data,
  });
}

/**
 * Add a damaged item to the mending queue
 */
export async function sendToMending(data: {
  damage_record_id: number;
  priority?: number;
  repair_type?: string;
  repair_instructions?: string;
  materials_needed?: string[];
  estimated_time_hours?: number;
  estimated_cost?: string;
  assigned_to_id?: number;
}) {
  return fetchApi('/staff/lost-damaged/damaged-items/mending', {
    method: 'POST',
    body: data,
  });
}

/**
 * Complete a repair and return item to circulation
 */
export async function completeRepair(data: {
  mending_entry_id: number;
  actual_cost?: string;
  completion_notes?: string;
  new_condition: string;
}) {
  return fetchApi('/staff/lost-damaged/damaged-items/repair-complete', {
    method: 'POST',
    body: data,
  });
}

/**
 * Withdraw a damaged item that cannot be repaired
 */
export async function withdrawDamagedItem(data: {
  damage_record_id: number;
  withdrawal_reason: string;
  charge_patron?: boolean;
  charge_amount?: string;
  send_notification?: boolean;
}) {
  return fetchApi('/staff/lost-damaged/damaged-items/withdraw', {
    method: 'POST',
    body: data,
  });
}

/**
 * List damaged item records with filtering
 */
export async function listDamagedItems(params?: {
  status?: string;
  severity?: string;
  patron_id?: number;
  is_patron_responsible?: boolean;
  days_ago?: number;
  limit?: number;
  offset?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/staff/lost-damaged/damaged-items?${queryParams}`);
}

/**
 * List mending queue entries
 */
export async function listMendingQueue(params?: {
  include_completed?: boolean;
  assigned_to_id?: number;
  priority?: number;
  limit?: number;
  offset?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/staff/lost-damaged/mending-queue?${queryParams}`);
}

// ============================================================================
// Claims Returned Endpoints
// ============================================================================

/**
 * File a claims returned dispute on behalf of a patron
 */
export async function fileClaim(data: {
  checkout_id: number;
  patron_statement: string;
  claimed_return_date?: string;
  claimed_return_location?: string;
  send_notification?: boolean;
}) {
  return fetchApi('/staff/lost-damaged/claims-returned/file', {
    method: 'POST',
    body: data,
  });
}

/**
 * Start reviewing a claims returned dispute
 */
export async function startReview(data: {
  dispute_id: number;
  initial_notes?: string;
}) {
  return fetchApi('/staff/lost-damaged/claims-returned/start-review', {
    method: 'POST',
    body: data,
  });
}

/**
 * Start searching for a claimed returned item
 */
export async function startSearch(data: {
  dispute_id: number;
  search_locations?: string[];
  search_notes?: string;
}) {
  return fetchApi('/staff/lost-damaged/claims-returned/start-search', {
    method: 'POST',
    body: data,
  });
}

/**
 * Resolve a claims returned dispute
 */
export async function resolveClaim(data: {
  dispute_id: number;
  approved: boolean;
  resolution_reason: string;
  item_found?: boolean;
  credit_amount?: string;
  send_notification?: boolean;
}) {
  return fetchApi('/staff/lost-damaged/claims-returned/resolve', {
    method: 'POST',
    body: data,
  });
}

/**
 * List claims returned disputes with filtering
 */
export async function listClaims(params?: {
  status?: string;
  patron_id?: number;
  days_ago?: number;
  unresolved_only?: boolean;
  limit?: number;
  offset?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/staff/lost-damaged/claims-returned?${queryParams}`);
}

/**
 * Get a patron's claims returned history
 */
export async function getPatronClaimsHistory(patronId: number) {
  return fetchApi(`/staff/lost-damaged/claims-returned/patron/${patronId}/history`);
}

/**
 * Get disputes that have exceeded the review period
 */
export async function getOverdueDisputes() {
  return fetchApi('/staff/lost-damaged/claims-returned/overdue');
}

// ============================================================================
// Reports Endpoints
// ============================================================================

/**
 * Get financial summary for lost/damaged items
 */
export async function getFinancialSummary(params?: {
  start_date?: string;
  end_date?: string;
  location?: string;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, value);
    });
  }
  return fetchApi(`/staff/lost-damaged/reports/financial-summary?${queryParams}`);
}

/**
 * Get charges broken down by type (lost vs damaged)
 */
export async function getChargesByType(params?: {
  start_date?: string;
  end_date?: string;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, value);
    });
  }
  return fetchApi(`/staff/lost-damaged/reports/charges-by-type?${queryParams}`);
}

/**
 * Get inventory summary for lost/damaged items
 */
export async function getInventorySummary(params?: {
  start_date?: string;
  end_date?: string;
  location?: string;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, value);
    });
  }
  return fetchApi(`/staff/lost-damaged/reports/inventory-summary?${queryParams}`);
}

/**
 * Get lost items grouped by category
 */
export async function getLostByCategory(params?: {
  start_date?: string;
  end_date?: string;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, value);
    });
  }
  return fetchApi(`/staff/lost-damaged/reports/lost-by-category?${queryParams}`);
}

/**
 * Get lost items grouped by location
 */
export async function getLostByLocation(params?: {
  start_date?: string;
  end_date?: string;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, value);
    });
  }
  return fetchApi(`/staff/lost-damaged/reports/lost-by-location?${queryParams}`);
}

/**
 * Get monthly trend data for lost/damaged items
 */
export async function getMonthlyTrend(months: number = 12) {
  return fetchApi(`/staff/lost-damaged/reports/monthly-trend?months=${months}`);
}

/**
 * Get patron risk report for high lost/damaged item rates
 */
export async function getPatronRiskReport(params?: {
  min_incidents?: number;
  days_back?: number;
  limit?: number;
}) {
  const queryParams = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) queryParams.append(key, String(value));
    });
  }
  return fetchApi(`/staff/lost-damaged/reports/patron-risk?${queryParams}`);
}

// ============================================================================
// Bulk Operations Endpoints
// ============================================================================

/**
 * Bulk write off multiple lost items at once
 */
export async function bulkWriteOffLostItems(data: {
  lost_record_ids: number[];
  notes?: string;
}) {
  return fetchApi('/staff/lost-damaged/bulk/write-off', {
    method: 'POST',
    body: data,
  });
}

/**
 * Bulk assign mending queue items to a staff member
 */
export async function bulkAssignMending(data: {
  mending_entry_ids: number[];
  assigned_to_id: number;
  priority?: number;
}) {
  return fetchApi('/staff/lost-damaged/bulk/mending-assign', {
    method: 'POST',
    body: data,
  });
}

/**
 * Bulk mark multiple checkouts as lost
 */
export async function bulkMarkItemsLost(data: {
  checkout_ids: number[];
  lost_type?: string;
  notes?: string;
  send_notifications?: boolean;
}) {
  return fetchApi('/staff/lost-damaged/bulk/mark-lost', {
    method: 'POST',
    body: data,
  });
}

/**
 * Bulk update priority for mending queue items
 */
export async function bulkUpdateMendingPriority(entryIds: number[], priority: number) {
  const queryParams = new URLSearchParams();
  entryIds.forEach(id => queryParams.append('entry_ids', String(id)));
  queryParams.append('priority', String(priority));
  return fetchApi(`/staff/lost-damaged/bulk/mending-priority?${queryParams}`, {
    method: 'POST',
  });
}
