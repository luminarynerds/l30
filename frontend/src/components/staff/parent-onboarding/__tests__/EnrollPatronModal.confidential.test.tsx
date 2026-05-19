/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Confidential-group variant of EnrollPatronModal.
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { EnrollPatronModal } from '../EnrollPatronModal'

vi.mock('@/i18n', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock('@/lib/sentry-lazy', () => ({ captureException: vi.fn() }))
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'tok', user: { id: 1, role: 'staff' } }),
}))
vi.mock('@/api/staff-api/patrons', () => ({
  searchPatronsSuggestions: vi.fn().mockResolvedValue([]),
}))
vi.mock('@/api/parent-onboarding-api', () => ({
  enrollPatronInGroup: vi.fn(),
  requestToJoinConfidentialGroup: vi.fn(),
}))
vi.mock('@/components/ui/Modal', () => ({
  Modal: ({ children, isOpen }: { children: ReactNode; isOpen: boolean }) =>
    isOpen ? <div>{children}</div> : null,
}))

function wrap(ui: ReactNode): JSX.Element {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={client}>{ui}</QueryClientProvider>
}

const confidentialGroup = {
  id: 2,
  name: 'Teen Parents',
  group_type: 'teen_parents' as const,
  max_members: 8,
  is_active: true,
  topics: [],
  confidential: true,
  confidential_approval_message: 'Staff will reply soon',
  estimated_response_window_hours: 48,
  created_at: '2026-01-01',
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('EnrollPatronModal confidential variant', () => {
  it('mounts the confidential section with the approval message', () => {
    render(
      wrap(
        <EnrollPatronModal
          group={confidentialGroup}
          isOpen={true}
          onClose={() => undefined}
        />,
      ),
    )
    const section = screen.getByTestId('enroll-confidential-section')
    expect(section.textContent || '').toContain('Staff will reply soon')
  })

  it('defaults consent_to_share_contact checkbox to OFF', () => {
    render(
      wrap(
        <EnrollPatronModal
          group={confidentialGroup}
          isOpen={true}
          onClose={() => undefined}
        />,
      ),
    )
    const toggle = screen.getByTestId('enroll-consent-share-toggle') as HTMLInputElement
    expect(toggle.checked).toBe(false)
  })
})
