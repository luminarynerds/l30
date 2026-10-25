/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Staff "Get help" chat. Backend: backend/app/api/v1/help_agent.py.
 */
import { fetchApi } from '@/lib/api-client'

export type HelpAgentStateName = 'off_no_hub' | 'off_by_admin' | 'needs_notice' | 'on'

export interface HelpAgentState {
  state: HelpAgentStateName
  is_admin: boolean
  support_email: string
}

export interface HelpProposal {
  proposal_id: string
  policy_id: number
  field: string
  old_value: number
  new_value: number
  reason: string
}

export interface PendingProposal extends HelpProposal {
  created_at: string
  conversation_id: string
}

export type TurnStatus = 'reply' | 'ticket_opened' | 'cap_reached' | 'blocked' | 'hub_unavailable'

export interface TurnOutcome {
  conversation_id: string | null
  status: TurnStatus
  text: string | null
  proposals: HelpProposal[]
  ticket_public_id: string | null
  blocked_reason: string | null
}

const BASE = '/help-agent'

function post<T>(path: string, body?: unknown): Promise<T> {
  return fetchApi<T>(`${BASE}${path}`, { method: 'POST', ...(body !== undefined ? { body } : {}) })
}

export const getHelpAgentState = () => fetchApi<HelpAgentState>(`${BASE}/state`)

export const acknowledgeHelpNotice = () => post<{ state: HelpAgentStateName }>('/acknowledge')

export const sendHelpTurn = (conversationId: string | null, message: string) =>
  post<TurnOutcome>('/turn', { conversation_id: conversationId, message })

export const markHelpResolved = (conversationId: string) =>
  post<TurnOutcome>('/resolved', { conversation_id: conversationId })

export const createPatronRef = (conversationId: string, patronUserId: number) =>
  post<{ patron_ref: string }>('/patron-ref', {
    conversation_id: conversationId,
    patron_user_id: patronUserId,
  })

export const listPendingProposals = () =>
  fetchApi<PendingProposal[]>(`${BASE}/proposals?status=awaiting_staff`)

export const decideHelpProposal = (proposalId: string, approve: boolean) =>
  post<TurnOutcome>(`/proposals/${encodeURIComponent(proposalId)}/decide`, { approve })

export const talkToHuman = (conversationId: string | null, summary: string, description: string) =>
  post<{ public_id: string }>('/human', {
    conversation_id: conversationId,
    summary,
    description,
  })
