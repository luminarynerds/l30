/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'tok', user: { id: 1, role: 'admin' } }),
}))

const listStaff = vi.fn()
vi.mock('@/api/staff-api/staff-management', () => ({
  listStaff: (...a: unknown[]) => listStaff(...a),
}))

const adminListEntries = vi.fn()
vi.mock('@/api/domains/staff/staff-presence-api', () => ({
  adminListEntries: (...a: unknown[]) => adminListEntries(...a),
  adminUpdateEntry: vi.fn(),
  adminCreateEntry: vi.fn(),
  adminDeleteEntry: vi.fn(),
}))

import StaffTimesheetEditorPage from './StaffTimesheetEditorPage'

const STAFF = { id: 5, email: 'a@b.c', first_name: 'Ada', last_name: 'Lovelace', role: 'staff', is_active: true }
const ENTRY = { id: 99, entry_type: 'clock_in', recorded_at: '2026-05-01T09:00:00Z', notes: null }

describe('StaffTimesheetEditorPage unsaved-changes guard', () => {
  let addSpy: ReturnType<typeof vi.spyOn>
  let removeSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    vi.clearAllMocks()
    listStaff.mockResolvedValue({ staff: [STAFF], total: 1, page: 1, per_page: 100 })
    adminListEntries.mockResolvedValue([ENTRY])
    addSpy = vi.spyOn(window, 'addEventListener')
    removeSpy = vi.spyOn(window, 'removeEventListener')
  })
  afterEach(() => {
    addSpy.mockRestore()
    removeSpy.mockRestore()
  })

  it('registers a beforeunload guard only after a row becomes dirty', async () => {
    render(<StaffTimesheetEditorPage />)
    // pick the staff member
    const staffSelect = await screen.findByRole('combobox', { name: /Staff member/i })
    fireEvent.change(staffSelect, { target: { value: '5' } })
    // entry row datetime input appears
    const inputs = await screen.findAllByDisplayValue(/2026-05-01T/)
    expect(addSpy).not.toHaveBeenCalledWith('beforeunload', expect.any(Function))

    // edit the row -> dirty
    const firstInput = inputs[0]!
    fireEvent.change(firstInput, { target: { value: '2026-05-01T10:30' } })
    await waitFor(() =>
      expect(addSpy).toHaveBeenCalledWith('beforeunload', expect.any(Function)),
    )
  })
})
