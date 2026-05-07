/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/**
 * Support Tickets API Service
 * Handles creation and management of support tickets and escalations
 */

import { fetchApi } from '@/lib/api-client'
import { getAccessToken } from '../utils/tokenStore'

// ============================================================
// Types
// ============================================================

export interface SupportTicketCreateData {
  name: string
  email: string
  phone?: string
  guide: string
  step: number
  totalSteps: number
  issue: string
  method: 'email' | 'phone' | 'visit'
  timestamp: string
}

export interface SupportTicket extends SupportTicketCreateData {
  id: string
  status: 'open' | 'in_progress' | 'resolved' | 'closed'
  created_at: string
  updated_at: string
}

export interface SupportTicketResponse {
  ticket_id: string
  status: string
  reference_number: string
  message: string
}

// ============================================================
// API Functions
// ============================================================

/**
 * Create a new support ticket/escalation
 * @param data Support ticket data from the escalation modal
 * @returns Support ticket confirmation response
 */
export async function createSupportTicket(
  data: SupportTicketCreateData
): Promise<SupportTicketResponse> {
  const token = getAccessToken()

  const payload = {
    name: data.name,
    email: data.email,
    phone: data.phone || null,
    guide_title: data.guide,
    step_number: data.step,
    total_steps: data.totalSteps,
    issue_description: data.issue,
    contact_method: data.method,
    timestamp: data.timestamp,
  }

  return fetchApi<SupportTicketResponse>('/support/tickets', {
    method: 'POST',
    body: payload,
    ...(token ? { token } : {}),
  })
}

/**
 * Get support ticket details by ID
 * @param ticketId The support ticket ID
 * @returns Support ticket details
 */
export async function getSupportTicket(ticketId: string): Promise<SupportTicket> {
  const token = getAccessToken()

  return fetchApi<SupportTicket>(`/support/tickets/${ticketId}`, {
    method: 'GET',
    ...(token ? { token } : {}),
  })
}

/**
 * Get all support tickets for the current user
 * @returns List of support tickets
 */
export async function listUserSupportTickets(): Promise<SupportTicket[]> {
  const token = getAccessToken()

  const response = await fetchApi<{ tickets: SupportTicket[] }>('/support/tickets/user/me', {
    method: 'GET',
    ...(token ? { token } : {}),
  })

  return response.tickets
}

/**
 * Update support ticket status (staff only)
 * @param ticketId The support ticket ID
 * @param status New status
 * @returns Updated ticket
 */
export async function updateSupportTicketStatus(
  ticketId: string,
  status: string
): Promise<SupportTicket> {
  const token = getAccessToken()

  return fetchApi<SupportTicket>(`/support/tickets/${ticketId}`, {
    method: 'PATCH',
    body: { status },
    ...(token ? { token } : {}),
  })
}

/**
 * Add a note/comment to a support ticket
 * @param ticketId The support ticket ID
 * @param note The note text
 * @returns Updated ticket
 */
export async function addSupportTicketNote(ticketId: string, note: string): Promise<SupportTicket> {
  const token = getAccessToken()

  return fetchApi<SupportTicket>(`/support/tickets/${ticketId}/notes`, {
    method: 'POST',
    body: { note },
    ...(token ? { token } : {}),
  })
}

/**
 * Close a support ticket
 * @param ticketId The support ticket ID
 * @returns Closed ticket
 */
export async function closeSupportTicket(ticketId: string): Promise<SupportTicket> {
  const token = getAccessToken()

  return fetchApi<SupportTicket>(`/support/tickets/${ticketId}/close`, {
    method: 'POST',
    ...(token ? { token } : {}),
  })
}
