/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { API_BASE as API_ROOT } from '@/api/types'
import type { components } from '@/api/generated/schema';
/**
 * Fine Management API client.
 *
 * Provides access to fine tracking, payments, waivers,
 * payment plans, and check clearance workflows.
 */

const API_BASE = `${API_ROOT}/staff`

// ============ Types ============

export type FineStatus = components['schemas']['FineStatus'];
export type FineType = components['schemas']['FineType'];
export type PaymentMethod = components['schemas']['PaymentMethod'];
export type CheckClearanceStatus = 'pending' | 'cleared' | 'bounced'
export type PaymentPlanStatus = components['schemas']['PaymentPlanStatus'];
export type PaymentPlanFrequency = components['schemas']['PaymentPlanFrequency'];
// The server serializes MoneyDecimal fields as dollar amounts.
export type Fine = components['schemas']['FineResponse'] & {
  item_title?: string
  waive_reason?: string
}
export type FineListResponse = components['schemas']['FineListResponse']
export type FineWaiverResponse = components['schemas']['FineWaiverResponse']

export interface Payment {
  id: number
  fine_id: number
  amount: number
  payment_method: PaymentMethod
  receipt_number: string
  check_clearance_status?: CheckClearanceStatus
  created_at: string
  patron_name?: string
}

export interface PendingCheck {
  payment_id: number
  fine_id: number
  patron_id: number | null
  patron_name: string | null
  amount: string
  receipt_number: string | null
  created_at: string | null
}

export type PaymentPlan = components['schemas']['PaymentPlanResponse']
export type FineAnalytics = components['schemas']['StaffFineOverview']

export interface Receipt {
  receipt_number: string
  fine_id: number
  patron_name: string
  item_title?: string
  fine_type: FineType
  amount_paid: number
  payment_method: PaymentMethod
  paid_at: string
}

// ============ Helpers ============

async function apiFetch<T>(token: string, endpoint: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(API_BASE + endpoint, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token, ...options.headers },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(err.detail || err.error?.message || 'Request failed')
  }
  if (res.status === 204) return undefined as T
  return res.json()
}

// ============ API Functions ============

export function getFines(
  token: string,
  params: { status?: string; fine_type?: string; unpaid_only?: boolean; patron_id?: number; offset?: number; limit?: number } = {}
): Promise<FineListResponse> {
  const sp = new URLSearchParams()
  if (params.status) sp.set('status', params.status)
  if (params.fine_type) sp.set('fine_type', params.fine_type)
  if (params.unpaid_only) sp.set('unpaid_only', 'true')
  if (params.patron_id) sp.set('patron_id', String(params.patron_id))
  if (params.offset) sp.set('offset', String(params.offset))
  if (params.limit) sp.set('limit', String(params.limit))
  const q = sp.toString()
  return apiFetch<FineListResponse>(token, `/fines${q ? `?${q}` : ''}`)
}

export function getFineOverview(token: string): Promise<FineAnalytics> {
  return apiFetch(token, '/fines/overview')
}

export function createFine(
  token: string,
  data: { user_id: number; fine_type: FineType; amount: number; description?: string; checkout_id?: number }
): Promise<Fine> {
  return apiFetch<Fine>(token, '/fines', { method: 'POST', body: JSON.stringify(data) })
}

export function waiveFine(token: string, fineId: number, reason: string): Promise<FineWaiverResponse> {
  return apiFetch<FineWaiverResponse>(token, `/fines/${fineId}/waive`, { method: 'POST', body: JSON.stringify({ reason }) })
}

export function payFine(
  token: string,
  fineId: number,
  data: { amount: number; payment_method: PaymentMethod }
): Promise<Fine> {
  return apiFetch(token, `/fines/${fineId}/pay`, { method: 'POST', body: JSON.stringify(data) })
}

export function partialPayment(
  token: string,
  fineId: number,
  data: { amount: number; payment_method: PaymentMethod }
): Promise<components['schemas']['PartialPaymentResponse']> {
  return apiFetch(token, `/fines/${fineId}/partial-payment`, { method: 'POST', body: JSON.stringify(data) })
}

export function getReceipt(token: string, fineId: number): Promise<Receipt> {
  return apiFetch<Receipt>(token, `/fines/${fineId}/receipt`)
}

export function getPatronFineHistory(token: string, patronId: number): Promise<{ fines: Fine[] }> {
  return apiFetch(token, `/patrons/${patronId}/fines/history`)
}

export function getPatronAnalytics(token: string, patronId: number): Promise<components['schemas']['FineAnalyticsResponse']> {
  return apiFetch(token, `/patrons/${patronId}/fines/analytics`)
}

export function getPatronPayments(token: string, patronId: number): Promise<{ payments: Payment[] }> {
  return apiFetch(token, `/patrons/${patronId}/payments`)
}

export function createPaymentPlan(
  token: string,
  patronId: number,
  data: { installment_amount: number; frequency: PaymentPlanFrequency }
): Promise<PaymentPlan> {
  return apiFetch<PaymentPlan>(token, `/patrons/${patronId}/payment-plan`, {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function getPaymentPlan(token: string, patronId: number): Promise<PaymentPlan | null> {
  return apiFetch<PaymentPlan>(token, `/patrons/${patronId}/payment-plan`)
}

export function getPendingChecks(token: string): Promise<{ pending_checks: PendingCheck[]; total: number }> {
  return apiFetch(token, '/payments/pending-checks')
}

export function markCheckCleared(token: string, paymentId: number): Promise<{ payment_id: number; message: string }> {
  return apiFetch(token, `/payments/${paymentId}/check-cleared`, { method: 'POST', body: '{}' })
}

export function markCheckBounced(token: string, paymentId: number): Promise<{ payment_id: number; message: string }> {
  return apiFetch(token, `/payments/${paymentId}/check-bounced`, { method: 'POST', body: '{}' })
}
