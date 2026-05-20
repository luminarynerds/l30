/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

import AdminImpactPage from '@/pages/AdminImpactPage'
import type { OutcomeIndicator } from '@/api/domains/admin/impact-api'

vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
}))

vi.mock('@/api/domains/admin/impact-api', () => ({
  listIndicators: vi.fn(),
  createIndicator: vi.fn(),
  approveIndicator: vi.fn(),
}))

vi.mock('@/components/shells/AdminShell', () => ({
  AdminShell: ({
    children,
    title,
  }: {
    children: React.ReactNode
    title: string
  }) => (
    <div>
      <h1>{title}</h1>
      {children}
    </div>
  ),
}))

function indicator(over: Partial<OutcomeIndicator> = {}): OutcomeIndicator {
  return {
    id: 1,
    slug: 'adult_literacy_county',
    name: 'Adult literacy rate (county)',
    description: 'Share of adults with basic prose literacy.',
    unit: '%',
    direction_better: 'up',
    cadence: 'annual',
    geographic_scope_type: 'county',
    primary_source: 'ACS 5yr S1501',
    source_url: null,
    is_active: true,
    requires_board_approval: false,
    approved_at: null,
    approved_by_user_id: null,
    board_decision_link_id: null,
    created_by_user_id: 5,
    created_at: '2026-05-19T12:00:00Z',
    updated_at: '2026-05-19T12:00:00Z',
    ...over,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
})

async function importApi() {
  return import('@/api/domains/admin/impact-api')
}

describe('AdminImpactPage', () => {
  it('lists indicators returned by the API', async () => {
    const mod = await importApi()
    ;(mod.listIndicators as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      indicator({ id: 1, slug: 'a', name: 'First' }),
      indicator({ id: 2, slug: 'b', name: 'Second', approved_at: '2026-01-01T00:00:00Z' }),
    ])
    render(
      <MemoryRouter>
        <AdminImpactPage />
      </MemoryRouter>,
    )
    await waitFor(() => {
      expect(screen.getByText('First')).toBeInTheDocument()
      expect(screen.getByText('Second')).toBeInTheDocument()
    })
    expect(screen.getByText('Draft')).toBeInTheDocument()
    expect(screen.getByText('Approved')).toBeInTheDocument()
  })

  it('shows error banner when list fails', async () => {
    const mod = await importApi()
    ;(mod.listIndicators as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('boom'),
    )
    render(
      <MemoryRouter>
        <AdminImpactPage />
      </MemoryRouter>,
    )
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('boom')
    })
  })

  it('approve action is disabled for already-approved indicators', async () => {
    const mod = await importApi()
    ;(mod.listIndicators as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      indicator({
        id: 7,
        slug: 'already',
        approved_at: '2026-01-01T00:00:00Z',
      }),
    ])
    render(
      <MemoryRouter>
        <AdminImpactPage />
      </MemoryRouter>,
    )
    await waitFor(() => {
      expect(screen.getByText('already')).toBeInTheDocument()
    })
    const button = screen.getByRole('button', {
      name: /already approved/i,
    })
    expect(button).toBeDisabled()
  })

  it('creates a draft via the modal and prepends to the list', async () => {
    const user = userEvent.setup()
    const mod = await importApi()
    ;(mod.listIndicators as ReturnType<typeof vi.fn>).mockResolvedValueOnce([])
    ;(mod.createIndicator as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
      indicator({ id: 99, slug: 'new_indicator', name: 'New one' }),
    )

    render(
      <MemoryRouter>
        <AdminImpactPage />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(
        screen.getByText(/No outcome indicators yet/),
      ).toBeInTheDocument()
    })

    await user.click(screen.getByRole('button', { name: /new indicator/i }))

    const dialog = await screen.findByRole('dialog')
    await user.type(
      within(dialog).getByLabelText(/^slug$/i),
      'new_indicator',
    )
    await user.type(within(dialog).getByLabelText(/^name$/i), 'New one')
    await user.type(
      within(dialog).getByLabelText(/^description$/i),
      'Anything',
    )

    await user.click(within(dialog).getByRole('button', { name: /save draft/i }))

    await waitFor(() => {
      expect(mod.createIndicator as ReturnType<typeof vi.fn>).toHaveBeenCalledTimes(1)
    })
    const calls = (mod.createIndicator as ReturnType<typeof vi.fn>).mock.calls
    expect(calls.length).toBeGreaterThan(0)
    const callArg = calls[0]?.[0]
    expect(callArg?.slug).toBe('new_indicator')
    expect(callArg?.name).toBe('New one')
    expect(callArg?.requires_board_approval).toBe(false)

    await waitFor(() => {
      expect(screen.getByText('New one')).toBeInTheDocument()
    })
  })

  it('approve modal demands board link when requires_board_approval is set', async () => {
    const user = userEvent.setup()
    const mod = await importApi()
    ;(mod.listIndicators as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      indicator({
        id: 12,
        slug: 'needs_board',
        name: 'Needs board',
        requires_board_approval: true,
      }),
    ])
    ;(mod.approveIndicator as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
      indicator({
        id: 12,
        slug: 'needs_board',
        name: 'Needs board',
        requires_board_approval: true,
        approved_at: '2026-05-20T00:00:00Z',
        board_decision_link_id: 42,
      }),
    )

    render(
      <MemoryRouter>
        <AdminImpactPage />
      </MemoryRouter>,
    )
    await waitFor(() => {
      expect(screen.getByText('Needs board')).toBeInTheDocument()
    })

    await user.click(
      screen.getByRole('button', { name: /approve indicator needs_board/i }),
    )

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('note')).toHaveTextContent(/required/)
    const saveBtn = within(dialog).getByRole('button', { name: /^approve$/i })
    expect(saveBtn).toBeDisabled()

    await user.type(
      within(dialog).getByLabelText(/board decision link id/i),
      '42',
    )
    expect(saveBtn).not.toBeDisabled()

    await user.click(saveBtn)

    await waitFor(() => {
      expect(mod.approveIndicator as ReturnType<typeof vi.fn>).toHaveBeenCalledWith(
        12,
        { board_decision_link_id: 42 },
      )
    })
  })
})
