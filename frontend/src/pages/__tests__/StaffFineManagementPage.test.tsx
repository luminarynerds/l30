/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import toast from 'react-hot-toast'
import StaffFineManagementPage from '../StaffFineManagementPage'
import en from '@/i18n/translations/en.json'
import { I18nProvider } from '@/i18n'

vi.mock('@/contexts/BrandingContext', () => ({ useBrandingContext: () => ({ branding: { address_line2: 'Orange' } }) }))
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 4, role: 'staff' }, token: 'demo', isLoading: false }),
}))
vi.mock('@/components/shells/AdminShell', () => ({ AdminShell: ({ children }: { children: ReactNode }) => children }))
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }))

const fine = {
  id: 23, user_id: 5, patron_name: 'Test patron', fine_type: 'overdue', status: 'unpaid',
  amount: 10, amount_paid: 0, balance: 10, created_at: '2026-05-01T15:00:00Z',
}
const first = { fines: [fine], total_count: 1, total_unpaid: 10 }
const response = (data: unknown, ok = true) => ({ ok, status: ok ? 200 : 503, json: async () => data })
const request = vi.fn()
const calls = () => request.mock.calls.map(([url, options]) => ({
  path: new URL(url, 'http://localhost').pathname.split('/staff/')[1],
  params: new URL(url, 'http://localhost').searchParams,
  body: options.body ? JSON.parse(options.body) : undefined,
}))

function showPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter><I18nProvider><StaffFineManagementPage /></I18nProvider></MemoryRouter></QueryClientProvider>)
  return userEvent.setup()
}

beforeEach(() => {
  vi.clearAllMocks()
  request.mockReset().mockResolvedValue(response(first))
  vi.stubGlobal('fetch', request)
})
afterEach(() => vi.unstubAllGlobals())

it.each([
  ['10.00', 'pay', 10],
  ['2.35', 'partial-payment', 2.35],
  ['0.01', 'partial-payment', 0.01],
] as const)('displays and records %s in dollars', async (value, route, amount) => {
  const user = showPage()
  const button = await screen.findByTitle('Record Payment')
  expect(screen.getAllByText('$10.00')).toHaveLength(2)
  await user.click(button)
  const field = screen.getByRole('spinbutton')
  expect(field).toHaveValue(10)
  expect(field).toHaveAttribute('max', '10.00')
  expect(screen.queryByRole('option', { name: 'Waiver' })).not.toBeInTheDocument()
  if (amount !== 10) fireEvent.change(field, { target: { value } })
  request.mockResolvedValueOnce(response(route === 'pay' ? { ...fine, status: 'paid', balance: 0 } : { fine: { ...fine, status: 'partial' } }))
  await user.click(screen.getByRole('button', { name: /Record (Full|Partial) Payment/ }))
  await waitFor(() => expect(toast.success).toHaveBeenCalledTimes(1))
  expect(calls()[1]).toMatchObject({ path: `fines/23/${route}`, body: { amount, payment_method: 'cash' } })
})

it('uses the remaining balance of a partially paid fine for a check', async () => {
  request.mockResolvedValueOnce(response({
    ...first, fines: [{ ...fine, amount_paid: 2.35, balance: 7.65, status: 'partial' }],
  }))
  const user = showPage()
  await user.click(await screen.findByTitle('Record Payment'))
  expect(screen.getByRole('spinbutton')).toHaveValue(7.65)
  await user.selectOptions(screen.getByRole('combobox', { name: 'Payment Method' }), 'check')
  request.mockResolvedValueOnce(response({ ...fine, balance: 0, status: 'paid' }))
  await user.click(screen.getByRole('button', { name: 'Record Full Payment' }))
  expect(calls()[1]).toMatchObject({ path: 'fines/23/pay', body: { amount: 7.65, payment_method: 'check' } })
  expect(toast.success).toHaveBeenCalledWith(en.staffFineManagement.checkPending)
})

it('never rounds a fractional cent into a payment or accepts more than the balance', async () => {
  const user = showPage()
  await user.click(await screen.findByTitle('Record Payment'))
  for (const value of ['', '0', '-1', '0.009', '10.01', '2.345']) {
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value } })
    await user.click(screen.getByRole('button', { name: /Record (Full|Partial) Payment/ }))
    expect(request).toHaveBeenCalledTimes(1)
  }
})

it.each(['pending_approval', 'waived'] as const)('reports the returned waiver state %s', async status => {
  const user = showPage()
  await user.click(await screen.findByTitle('Waive Fine'))
  request.mockResolvedValueOnce(response({ fine_id: 23, status, amount_waived: 10 }))
  const dialog = within(screen.getByRole('alertdialog'))
  await user.type(dialog.getByRole('textbox'), 'Correction')
  await user.click(dialog.getByRole('button', { name: 'Waive Fine' }))
  await waitFor(() => expect(toast.success).toHaveBeenCalledWith(
    status === 'waived' ? en.toast.staffFineManagement.fineWaived : 'Waiver pending approval',
  ))
  expect(calls()[1]).toMatchObject({ path: 'fines/23/waive', body: { reason: 'Correction' } })
})

it.each([['Mark Cleared', 'check-cleared'], ['Mark Bounced', 'check-bounced']])('uses the payment ID for %s', async (title, action) => {
  const user = showPage()
  await screen.findByText('Test patron')
  request.mockResolvedValueOnce(response({ pending_checks: [
    { payment_id: 65, fine_id: 23, amount: '2.35', receipt_number: 'R-65', patron_name: 'Test patron', created_at: null },
  ], total: 1 }))
  await user.click(screen.getByRole('button', { name: 'Pending Checks' }))
  expect(await screen.findByText('R-65')).toBeInTheDocument()
  expect(screen.getByText('$2.35')).toBeInTheDocument()
  request.mockResolvedValueOnce(response({ payment_id: 65 })).mockResolvedValueOnce(response({ pending_checks: [], total: 0 }))
  await user.click(screen.getByTitle(title))
  expect(await screen.findByText(en.staffFineManagement.noPendingChecksToProcess)).toBeInTheDocument()
  expect(calls()[2]?.path).toBe(`payments/65/${action}`)
})

it('paginates, then resets the offset and selection when filtering', async () => {
  request.mockResolvedValueOnce(response({ ...first, total_count: 51 }))
    .mockResolvedValueOnce(response({ fines: [{ ...fine, id: 54, patron_name: 'Next patron' }], total_count: 51 }))
  const user = showPage()
  await user.click(await screen.findByRole('button', { name: 'Next' }))
  expect(await screen.findByText('Next patron')).toBeInTheDocument()
  expect(calls()[1]?.params.get('offset')).toBe('50')
  await user.click(screen.getByRole('checkbox', { name: 'Select all fines' }))
  await user.selectOptions(screen.getByRole('combobox', { name: 'Fine type' }), 'damaged_item')
  await screen.findByText('Test patron')
  expect(calls()[2]?.params.get('fine_type')).toBe('damaged_item')
  expect(Number(calls()[2]?.params.get('offset'))).toBe(0)
  expect(screen.getByRole('checkbox', { name: 'Select all fines' })).not.toBeChecked()
})

it('uses the all-record overview for analytics', async () => {
  const user = showPage()
  await screen.findByText('Test patron')
  request.mockResolvedValueOnce(response({
    total_outstanding: 12.25, total_collected: 6, total_waived: 3, collection_rate: 25,
    fines_by_status: { unpaid: 51 }, fines_by_type: { overdue: 50, damaged_item: 1 },
  }))
  await user.click(screen.getByRole('button', { name: 'Analytics' }))
  expect(await screen.findByText('$12.25')).toBeInTheDocument()
  expect(screen.getByText('51')).toBeInTheDocument()
  expect(calls()[1]?.path).toBe('fines/overview')
})

it('offers retry instead of empty results on a failed list or check request', async () => {
  request.mockResolvedValueOnce(response({}, false))
  const user = showPage()
  await user.click(await screen.findByRole('button', { name: 'Retry' }))
  await screen.findByText('Test patron')
  request.mockResolvedValueOnce(response({}, false))
  await user.click(screen.getByRole('button', { name: 'Pending Checks' }))
  expect(await screen.findByRole('button', { name: 'Retry' })).toBeVisible()
  expect(screen.queryByText(en.staffFineManagement.noPendingChecksToProcess)).not.toBeInTheDocument()
})

it('distinguishes a failed plan request from an absent plan and shows plans in dollars', async () => {
  const user = showPage()
  await screen.findByText('Test patron')
  await user.click(screen.getByRole('button', { name: 'Payment Plans' }))
  await user.type(screen.getByRole('spinbutton'), '5')
  request.mockResolvedValueOnce(response({}, false)).mockResolvedValueOnce(response(null))
    .mockResolvedValueOnce(response({ user_id: 5, amount_paid: 10, total_amount: 20, installment_amount: 5,
      frequency: 'weekly', payments_made: 2, start_date: '2026-05-01', status: 'active', progress_percentage: 50 }))
  const search = screen.getByRole('button', { name: 'Search' })
  await user.click(search)
  expect(await screen.findByRole('alert')).toBeInTheDocument()
  expect(screen.queryByText(en.staffFineManagement.noActivePaymentPlanFound)).not.toBeInTheDocument()
  await user.click(search)
  await screen.findByText(en.staffFineManagement.noActivePaymentPlanFound)
  await user.click(search)
  expect(await screen.findByText('$10.00 / $20.00')).toBeInTheDocument()
})
