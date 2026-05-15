/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

// vi.mock factory hoists above imports. Use vi.hoisted for shared refs.
const mocks = vi.hoisted(() => ({
  chatWithAgent: vi.fn(),
  submitAgentFeedback: vi.fn(),
  getMyChatSessions: vi.fn(),
  getChatSessionMessages: vi.fn(),
}))

// SUT imports via '../../api/library-agents-api'; test path is
// '../../../api/library-agents-api'. Mock both specifiers and the alias.
vi.mock('../../../api/library-agents-api', () => ({
  chatWithAgent: mocks.chatWithAgent,
  submitAgentFeedback: mocks.submitAgentFeedback,
  getMyChatSessions: mocks.getMyChatSessions,
  getChatSessionMessages: mocks.getChatSessionMessages,
}))
vi.mock('../../api/library-agents-api', () => ({
  chatWithAgent: mocks.chatWithAgent,
  submitAgentFeedback: mocks.submitAgentFeedback,
  getMyChatSessions: mocks.getMyChatSessions,
  getChatSessionMessages: mocks.getChatSessionMessages,
}))
vi.mock('@/api/library-agents-api', () => ({
  chatWithAgent: mocks.chatWithAgent,
  submitAgentFeedback: mocks.submitAgentFeedback,
  getMyChatSessions: mocks.getMyChatSessions,
  getChatSessionMessages: mocks.getChatSessionMessages,
}))

// i18n: return the key (matches AddUserModal test convention)
vi.mock('@/i18n', () => ({
  t: (k: string) => k,
  useTranslation: () => ({ t: (k: string) => k }),
}))

// Accessibility hook is used to choose scroll behavior — stub with defaults.
vi.mock('@/features/accessibility/hooks/useAccessibility', () => ({
  useAccessibility: () => ({ settings: { reduceMotion: false } }),
}))

import ChatModal from '../ChatModal'
import type { LibraryAgent } from '../../../api/library-agents-api'

const agent: LibraryAgent = {
  id: 1,
  name: 'Marlene',
  nickname: null,
  role: 'Director',
  department: 'admin',
  bio: 'Friendly librarian.',
  personality: 'warm',
  tone: null,
  specialties: [],
  can_help_with: [],
  avatar_color: null,
  initials: null,
  emoji: null,
  greeting_message: 'Hi! How can I help?',
  is_active: true,
  email: null,
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.chatWithAgent.mockResolvedValue({
    session_id: 'new-session',
    response: 'Auto reply',
    suggested_followups: [],
  })
  mocks.getMyChatSessions.mockResolvedValue([])
  mocks.getChatSessionMessages.mockResolvedValue({
    session_id: '',
    agent_id: 1,
    agent_name: 'Marlene',
    messages: [],
  })
})

describe('ChatModal', () => {
  it('renders fresh greeting when patron has no prior session', async () => {
    mocks.getMyChatSessions.mockResolvedValue([])
    render(<ChatModal agent={agent} token="tok" onClose={() => {}} />)
    await waitFor(() =>
      expect(screen.getByText('Hi! How can I help?')).toBeInTheDocument()
    )
    expect(mocks.getMyChatSessions).toHaveBeenCalledWith('tok')
    expect(mocks.getChatSessionMessages).not.toHaveBeenCalled()
  })

  it('hydrates prior session and shows staff-reply label', async () => {
    mocks.getMyChatSessions.mockResolvedValue([
      {
        session_id: 's1',
        agent_id: 1,
        agent_name: 'Marlene',
        last_message: 'open sunday?',
        last_message_at: '2026-05-15T10:00:00Z',
        message_count: 2,
        has_staff_reply: true,
        unread_staff_reply_count: 1,
      },
    ])
    mocks.getChatSessionMessages.mockResolvedValue({
      session_id: 's1',
      agent_id: 1,
      agent_name: 'Marlene',
      messages: [
        {
          conversation_id: 1,
          user_message: 'open sunday?',
          agent_response: 'Auto reply',
          is_staff_reply: false,
          created_at: '2026-05-15T09:00:00Z',
        },
        {
          conversation_id: 2,
          user_message: '[Staff reply]',
          agent_response: 'We are open 1-5pm.',
          is_staff_reply: true,
          staff_name: 'Sam',
          created_at: '2026-05-15T10:00:00Z',
        },
      ],
    })
    render(<ChatModal agent={agent} token="tok" onClose={() => {}} />)
    await waitFor(() =>
      expect(screen.getByText('We are open 1-5pm.')).toBeInTheDocument()
    )
    // Staff label paragraph renders staff_name when present.
    expect(screen.getByText('Sam')).toBeInTheDocument()
    // Patron's original question is restored too.
    expect(screen.getByText('open sunday?')).toBeInTheDocument()
  })

  it('shows optional email prompt for anonymous patrons after first message', async () => {
    render(<ChatModal agent={agent} token={null} onClose={() => {}} />)
    const input = await screen.findByLabelText(/Message to Marlene/i)
    const user = userEvent.setup()
    await user.type(input, 'hello')
    await user.keyboard('{Enter}')
    await waitFor(() => expect(mocks.chatWithAgent).toHaveBeenCalled())
    // The email field is labelled by the optional_email_prompt key (mocked to return the key).
    await waitFor(() =>
      expect(
        screen.getByLabelText('patron_agents.chat.optional_email_prompt'),
      ).toBeInTheDocument(),
    )
  })

  it('does not show email prompt for logged-in patrons after first message', async () => {
    mocks.getMyChatSessions.mockResolvedValue([])
    render(<ChatModal agent={agent} token="tok" onClose={() => {}} />)
    const input = await screen.findByLabelText(/Message to Marlene/i)
    const user = userEvent.setup()
    await user.type(input, 'hello')
    await user.keyboard('{Enter}')
    await waitFor(() => expect(mocks.chatWithAgent).toHaveBeenCalled())
    expect(
      screen.queryByLabelText('patron_agents.chat.optional_email_prompt'),
    ).not.toBeInTheDocument()
  })
})
