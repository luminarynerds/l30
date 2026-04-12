/**
 * Type-safe circulation API powered by the OpenAPI-generated client.
 *
 * This file demonstrates the migration pattern: each function wraps the
 * generated client with the same signature as the hand-written version,
 * preserving error messages and API contract while gaining compile-time
 * type safety from the backend spec.
 *
 * Migration guide:
 *   1. Import from this file instead of circulation-api.ts
 *   2. Types like Checkout/Hold/Fine are now derived from the spec
 *   3. Auth is handled automatically by the client middleware (no token param needed)
 *
 * Once all consumers are migrated, circulation-api.ts can be deleted.
 */

import { api } from '@/api/generated/client'
import type { components } from '@/api/generated/schema'

// Use the literal path prefix for type-safe route matching with openapi-fetch
const BASE = '/api/v1' as const

// ---------------------------------------------------------------------------
// Types — derived from the OpenAPI spec (single source of truth)
// ---------------------------------------------------------------------------

/** Checkout record (spec: CheckoutResponse) */
export type Checkout = components['schemas']['CheckoutResponse']

/** Hold record (spec: HoldResponse) */
export type Hold = components['schemas']['HoldResponse']

/** Fine record (spec: FineResponse) */
export type Fine = components['schemas']['FineResponse']

/** Fines summary (spec: FineSummary) */
export type FinesSummary = components['schemas']['FineSummary']

/** Job response (spec: JobResponse) */
export type JobResponse = components['schemas']['app__schemas__common__JobResponse']

/** Pagination metadata returned by paginated endpoints */
export interface PaginationInfo {
  page: number
  per_page: number
  total: number
  total_pages: number
  has_next: boolean
  has_previous: boolean
}

/** Paginated response wrapper */
export interface PaginatedResponse<T> {
  data: T[]
  pagination: PaginationInfo
}

// ---------------------------------------------------------------------------
// Error helpers
// ---------------------------------------------------------------------------

/** Shape expected by unwrap -- openapi-fetch returns a superset of this. */
type ApiResult<T> = { data?: T | undefined; error?: unknown | undefined; response: Response }

/**
 * Unwrap an openapi-fetch result — throw if an error occurred.
 * openapi-fetch returns { data, error, response } where error is the parsed
 * error body and response is the raw Response. When the spec doesn't define
 * error responses, error is typed as `never`, so we check response.ok instead.
 */
function unwrap<T>(
  result: ApiResult<T>,
  fallbackMessage: string,
  statusMessages?: Record<number, string>,
): T {
  if (result.response.ok && result.data !== undefined) return result.data as T
  if (statusMessages) {
    const msg = statusMessages[result.response.status]
    if (msg) throw new Error(msg)
  }
  const err = new Error(fallbackMessage)
  ;(err as Error & { status: number }).status = result.response.status
  throw err
}

// ---------------------------------------------------------------------------
// Checkout operations
// ---------------------------------------------------------------------------

export async function getMyCheckouts(): Promise<Checkout[]> {
  const response = unwrap<PaginatedResponse<Checkout>>(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await api.GET(`${BASE}/circulation/checkouts`) as unknown as ApiResult<PaginatedResponse<Checkout>>,
    'Failed to fetch checkouts',
  )
  return response.data
}

export async function renewCheckout(checkoutId: number): Promise<Checkout> {
  return unwrap<Checkout>(
    await api.POST(`${BASE}/circulation/renew/{checkout_id}`, {
      params: { path: { checkout_id: checkoutId } },
    }),
    'Renewal failed',
  )
}

export async function selfCheckoutItem(itemId: number): Promise<Checkout> {
  return unwrap(
    await api.POST(`${BASE}/circulation/checkout`, {
      body: { item_id: itemId },
    }),
    'Checkout failed',
  )
}

export async function getMyHistory(): Promise<Checkout[]> {
  const response = unwrap<PaginatedResponse<Checkout>>(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await api.GET(`${BASE}/circulation/history`) as unknown as ApiResult<PaginatedResponse<Checkout>>,
    'Failed to fetch history',
  )
  return response.data
}

// ---------------------------------------------------------------------------
// Hold operations
// ---------------------------------------------------------------------------

export async function getMyHolds(): Promise<Hold[]> {
  const response = unwrap<PaginatedResponse<Hold>>(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await api.GET(`${BASE}/circulation/holds`) as unknown as ApiResult<PaginatedResponse<Hold>>,
    'Failed to fetch your holds',
    { 401: 'Please sign in to view your holds.' },
  )
  return response.data
}

export async function placeHold(itemId: number): Promise<Hold> {
  return unwrap(
    await api.POST(`${BASE}/circulation/holds`, {
      body: { item_id: itemId },
    }),
    'Failed to place hold. Please try again.',
    {
      401: 'Please sign in to place a hold. Please log in and try again.',
      403: 'You do not have permission to place holds. Please contact the library.',
      409: 'You already have a hold on this item.',
    },
  )
}

export async function processExpiredHolds(): Promise<JobResponse> {
  return unwrap(
    await api.POST(`${BASE}/circulation/holds/process-expired`),
    'Failed to process expired holds',
    {
      401: 'Please sign in to perform this action.',
      403: 'You do not have permission to process expired holds.',
    },
  )
}

// ---------------------------------------------------------------------------
// Fine operations
// ---------------------------------------------------------------------------

export async function getMyFines(): Promise<Fine[]> {
  const response = unwrap<PaginatedResponse<Fine>>(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await api.GET(`${BASE}/circulation/fines`) as unknown as ApiResult<PaginatedResponse<Fine>>,
    'Failed to fetch fines',
  )
  return response.data
}

export async function getMyFinesSummary(): Promise<FinesSummary> {
  return unwrap<FinesSummary>(
    await api.GET(`${BASE}/circulation/fines/summary`),
    'Failed to fetch fines summary',
  )
}

// ---------------------------------------------------------------------------
// Checkin / Return
// ---------------------------------------------------------------------------

export async function checkinItem(checkoutId: number): Promise<Checkout> {
  return unwrap(
    await api.POST(`${BASE}/circulation/checkin`, {
      params: { query: { checkout_id: checkoutId } },
    }),
    'Checkin failed',
    {
      401: 'Please sign in to check in items.',
      404: 'Item or checkout not found.',
    },
  )
}

export async function returnItem(checkoutId: number): Promise<Checkout> {
  return unwrap(
    await api.POST(`${BASE}/circulation/return/{checkout_id}`, {
      params: { path: { checkout_id: checkoutId } },
    }),
    'Return failed',
    {
      401: 'Please sign in to return items.',
      404: 'Checkout not found.',
    },
  )
}

// ---------------------------------------------------------------------------
// Admin jobs
// ---------------------------------------------------------------------------

export async function jobProcessExpiredHolds(): Promise<unknown> {
  return unwrap(
    await api.POST(`${BASE}/circulation/jobs/process-expired-holds`),
    'Failed to run expired holds job',
    {
      401: 'Please sign in to run this job.',
      403: 'You do not have admin permission to run this job.',
    },
  )
}

export async function jobProcessOverdueFines(): Promise<unknown> {
  return unwrap(
    await api.POST(`${BASE}/circulation/jobs/process-overdue-fines`),
    'Failed to run overdue fines job',
    {
      401: 'Please sign in to run this job.',
      403: 'You do not have admin permission to run this job.',
    },
  )
}