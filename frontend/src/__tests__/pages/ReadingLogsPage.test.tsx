/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen } from '@testing-library/react'
import { render } from '@testing-library/react'
import { I18nProvider } from '@/i18n'
import { BrandingProvider } from '@/contexts/BrandingContext'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'
import { createMockAuth } from '../utils/auth-fixtures'
import { getMyRegistrations, getProgramProgress, type ProgramProgress, type ReadingRegistration } from '@/api/api'
import ReadingLogsPage from '@/pages/ReadingLogsPage'

vi.mock('@/contexts/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('@/api/api', async (importOriginal) => ({
  ...await importOriginal<typeof import('@/api/api')>(),
  getMyRegistrations: vi.fn(),
  getProgramProgress: vi.fn(),
}))

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: Error) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

const registrations: ReadingRegistration[] = [1, 2].map(id => ({
  id, user_id: 7, program_id: id, registered_at: '2026-06-01', goal_target: 10,
  total_minutes: 0, total_books: 2, total_pages: 0, progress_percentage: 20,
}))

function progressFor(index: number, name: string, percentage: number): ProgramProgress {
  return {
    registration: registrations[index]!,
    program: {
      id: index + 1, name, description: null, program_type: 'summer', age_group: null,
      target_age_min: null, target_age_max: null, start_date: '2026-06-01', end_date: '2026-09-30',
      reading_goal_type: 'books', reading_goal_value: 10, is_active: true,
      created_at: '2026-05-01', created_by_id: null, registration_count: 1,
      total_minutes_read: 0, total_books_read: 2,
    },
    log_entries: [], achievements: [], total_minutes: 0, total_books: 2,
    total_pages: 0, days_participated: 2, completion_percentage: percentage,
  }
}

describe('ReadingLogsPage progress transitions', () => {
  beforeEach(() => {
    vi.mocked(useAuth).mockReturnValue(createMockAuth({ token: 'test-token', isAuthenticated: true }))
    vi.mocked(getMyRegistrations).mockResolvedValue(registrations)
    vi.mocked(getProgramProgress).mockReset()
  })

  it('retains the last successful progress through selection loading, error, retry, and refetch', async () => {
    const first = deferred<ProgramProgress>()
    const second = deferred<ProgramProgress>()
    const retry = deferred<ProgramProgress>()
    const refresh = deferred<ProgramProgress>()
    vi.mocked(getProgramProgress)
      .mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
      .mockReturnValueOnce(retry.promise).mockReturnValueOnce(refresh.promise)
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { unmount } = render(<BrandingProvider><I18nProvider><QueryClientProvider client={client}><ReadingLogsPage /></QueryClientProvider></I18nProvider></BrandingProvider>)

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: /Program 1/ }))
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    await act(async () => first.resolve(progressFor(0, 'Summer Reading', 20)))
    expect(await screen.findByRole('heading', { name: 'Summer Reading' })).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '20')

    fireEvent.click(screen.getByRole('button', { name: /Program 2/ }))
    expect(screen.getByRole('heading', { name: 'Summer Reading' })).toBeInTheDocument()
    await act(async () => second.reject(new Error('Progress unavailable')))
    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to load program progress')
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '20')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(screen.getByRole('heading', { name: 'Summer Reading' })).toBeInTheDocument()
    await act(async () => retry.resolve(progressFor(1, 'Autumn Reading', 40)))
    expect(await screen.findByRole('heading', { name: 'Autumn Reading' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40')

    act(() => { void client.invalidateQueries({ queryKey: ['program-progress', 2] }) })
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40')
    await act(async () => refresh.resolve(progressFor(1, 'Autumn Reading', 60)))
    await screen.findByRole('progressbar', { name: '60.0% toward goal' })
    expect(getProgramProgress).toHaveBeenNthCalledWith(1, 'test-token', 1)
    expect(getProgramProgress).toHaveBeenNthCalledWith(2, 'test-token', 2)
    unmount()
    client.clear()
  })
})
