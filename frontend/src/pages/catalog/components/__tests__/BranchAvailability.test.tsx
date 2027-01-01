/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '../../../../__tests__/utils/test-utils'
import { fetchApi } from '@/lib/api-client'
import { BranchAvailability } from '../BranchAvailability'

vi.mock('@/lib/api-client', () => ({ fetchApi: vi.fn().mockResolvedValue({ setup_complete: true }) }))

const main = {
  branch_id: 1, branch_name: 'Main', call_number: 'P 21',
  total_copies: 2, available: 0,
}

describe('BranchAvailability', () => {
  it('does not promise exact branch counts for a loan without a barcode', async () => {
    vi.mocked(fetchApi).mockResolvedValueOnce([{ ...main, availability_confirmed: false }])
    render(<BranchAvailability itemId={23} />)
    await userEvent.click(screen.getByRole('button', { name: 'Check other locations' }))
    await screen.findByText('Main')
    expect(screen.getByText('Check with library')).toBeInTheDocument()
    expect(screen.queryByText('0 of 2 available')).not.toBeInTheDocument()
    expect(screen.queryByText('0/2')).not.toBeInTheDocument()
  })

  it('does not describe every unavailable item as checked out', async () => {
    vi.mocked(fetchApi).mockResolvedValueOnce([main])
    render(<BranchAvailability itemId={24} />)
    await userEvent.click(screen.getByRole('button', { name: 'Check other locations' }))
    await screen.findByText('Main')
    expect(screen.getByText('Unavailable')).toBeInTheDocument()
    expect(screen.getByText('0/2')).toBeInTheDocument()
  })
})
