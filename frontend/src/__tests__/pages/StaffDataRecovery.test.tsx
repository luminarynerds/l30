/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '../utils/test-utils'
import { CoursesTab } from '@/components/training/tabs/CoursesTab'
import MarketingRemindersTab from '@/pages/staff/program-planning/components/MarketingRemindersTab'
import SuccessMetricsTab from '@/pages/staff/program-planning/components/SuccessMetricsTab'
import TemplateLibraryTab from '@/pages/staff/program-planning/components/TemplateLibraryTab'

const requests = vi.hoisted(() => ({
  getMarketingReminders: vi.fn(), getSuccessMetrics: vi.fn(), listTemplates: vi.fn(),
  getMyCourses: vi.fn(), getAllCourses: vi.fn(),
}))
vi.mock('@/api/program-planning-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/api/program-planning-api')>()),
  ...requests,
}))
vi.mock('@/components/training/api', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/components/training/api')>()
  return { ...original, learningApi: { ...original.learningApi, ...requests } }
})

describe('Staff data recovery', () => {
  beforeEach(() => {
    for (const request of Object.values(requests)) request.mockReset().mockResolvedValue([])
  })

  it.each([
    ['marketing reminders', MarketingRemindersTab, requests.getMarketingReminders, []],
    ['program metrics', SuccessMetricsTab, requests.getSuccessMetrics, { programs: [] }],
    ['program templates', TemplateLibraryTab, requests.listTemplates, []],
    ['training progress', CoursesTab, requests.getMyCourses, []],
    ['available courses', CoursesTab, requests.getAllCourses, []],
  ] as const)('distinguishes failed %s from an empty list and retries', async (label, Tab, fetchData, empty) => {
    fetchData.mockRejectedValue(new Error('Unavailable'))
    render(<Tab />)
    const error = await screen.findByRole('alert', {}, { timeout: 4000 })
    expect(error).toHaveTextContent(new RegExp(label, 'i'))
    const attempts = fetchData.mock.calls.length
    fetchData.mockResolvedValue(empty)
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    expect(fetchData).toHaveBeenCalledTimes(attempts + 1)
  })
})
