/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/// <reference types="vitest/globals" />
import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { loadLanguage } from '@/i18n/translations'

// Stub the Sentry lazy wrapper so we can introspect captureException args.
const captureExceptionMock = vi.fn()
vi.mock('@/lib/sentry-lazy', () => ({
  init: vi.fn(),
  captureException: (...args: unknown[]) => captureExceptionMock(...args),
  captureMessage: vi.fn(),
  addBreadcrumb: vi.fn(),
}))

// StaffLayout requires AuthContext + Preferences + sidebar config to render.
// Replace it with a pass-through so this test focuses on the page-level
// behavior (shell wrapping, labels, scrubbed Sentry calls) rather than the
// full staff chrome.
vi.mock('@/components/staff/StaffLayout', () => ({
  StaffLayout: ({
    title,
    children,
  }: {
    title?: string
    children: React.ReactNode
  }) => (
    <div data-testid="staff-layout">
      {title ? <div data-testid="staff-layout-title">{title}</div> : null}
      {children}
    </div>
  ),
}))

// Use the real i18n module but in English.
vi.mock('@/i18n', async () => {
  const actual = await vi.importActual<typeof import('@/i18n')>('@/i18n')
  return {
    ...actual,
    useTranslation: () => ({
      t: (key: string, params?: Record<string, unknown>) =>
        actual.getTranslation(key, 'en', params),
      language: 'en',
      isRTL: false,
    }),
  }
})

// Mock the API surface so the page never hits the network.
const getSessionMock = vi.fn()
vi.mock('@/api/parent-onboarding-api', () => ({
  getSession: (id: number) => getSessionMock(id),
  updateSession: vi.fn(),
  completeSession: vi.fn(),
}))

import ParentOnboardingSessionPage, {
  scrubPatronError,
} from '@/pages/ParentOnboardingSessionPage'

beforeAll(async () => {
  await loadLanguage('en')
})

beforeEach(() => {
  captureExceptionMock.mockReset()
  getSessionMock.mockReset()
})

function renderPage(id = '42') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter
        initialEntries={[`/staff/parent-onboarding/sessions/${id}`]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Routes>
          <Route
            path="/staff/parent-onboarding/sessions/:id"
            element={<ParentOnboardingSessionPage />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('scrubPatronError', () => {
  it('drops response.data (patron PII) but keeps status, message, endpoint', () => {
    const raw = {
      message: 'Request failed with status code 500',
      response: {
        status: 500,
        config: { url: '/api/v1/parent-onboarding/sessions/42' },
        // Patron PII that MUST NOT reach Sentry
        data: {
          patron_name: 'Joan Q. Patron',
          patron_id: 9001,
          notes: 'Family in crisis, see follow-up',
        },
      },
    }
    const scrubbed = scrubPatronError(raw)
    expect(scrubbed.message).toBe('Request failed with status code 500')
    expect(scrubbed.status).toBe(500)
    expect(scrubbed.endpoint).toBe('/api/v1/parent-onboarding/sessions/42')
    // The scrubbed shape MUST NOT mention patron data.
    const serialized = JSON.stringify(scrubbed)
    expect(serialized).not.toMatch(/patron_name/i)
    expect(serialized).not.toMatch(/Joan/)
    expect(serialized).not.toMatch(/follow-up/i)
  })

  it('returns a safe message for non-object input', () => {
    expect(scrubPatronError(null)).toEqual({ message: 'Unknown error' })
    expect(scrubPatronError('boom').message).toBe('boom')
  })
})

describe('ParentOnboardingSessionPage shell + a11y', () => {
  it('renders inside AdminShell while loading (StaffLayout title visible)', () => {
    // Never-resolving promise to keep the query in loading state.
    getSessionMock.mockReturnValue(new Promise(() => {}))
    renderPage()
    // AdminShell delegates to StaffLayout(title=...). With the StaffLayout
    // passthrough mock the title shows up in [data-testid="staff-layout-title"].
    // The bug was: the loading branch returned a raw <div> with no shell, so
    // staff lost the nav. Assert the title rendered = shell wrapped loading.
    expect(screen.getByTestId('staff-layout-title')).toHaveTextContent(
      /Onboarding Session/i,
    )
  })

  it('renders AdminShell error state when the query fails', async () => {
    getSessionMock.mockRejectedValue(new Error('nope'))
    renderPage()
    await waitFor(() =>
      expect(screen.getByText(/Failed to load session/i)).toBeInTheDocument(),
    )
  })

  it('wires location/notes/status labels to their inputs via htmlFor', async () => {
    getSessionMock.mockResolvedValue({
      id: 42,
      patron_id: 7,
      patron_name: 'Patron Seven',
      coordinator_id: null,
      coordinator_name: null,
      session_type: 'initial_visit',
      scheduled_date: '2026-06-01',
      scheduled_time: null,
      duration_minutes: 45,
      location: 'Branch Room A',
      notes: 'existing notes',
      status: 'scheduled',
      outcomes: null,
      resources_provided: null,
      referrals_made: null,
      follow_up_date: null,
    })
    const { default: userEvent } = await import('@testing-library/user-event')
    const user = userEvent.setup()
    renderPage()

    // Click Edit to expose the location/notes/status inputs.
    const editBtn = await screen.findByRole('button', { name: /^edit$/i })
    await user.click(editBtn)

    const locationInput = screen.getByLabelText(/Location/i) as HTMLInputElement
    const notesTextarea = screen.getByLabelText(/^Notes$/i) as HTMLTextAreaElement
    const statusSelect = screen.getByLabelText(/^Status$/i) as HTMLSelectElement

    expect(locationInput.id).toBe('session-location')
    expect(notesTextarea.id).toBe('session-notes')
    expect(statusSelect.id).toBe('session-status')
  })

  it('captureException receives a scrubbed payload (no response body) on query error', async () => {
    const piiError = {
      message: 'boom',
      response: {
        status: 500,
        config: { url: '/api/v1/parent-onboarding/sessions/42' },
        data: { patron_name: 'Joan Q. Patron' },
      },
    }
    getSessionMock.mockRejectedValue(piiError)
    renderPage()
    await waitFor(() => expect(captureExceptionMock).toHaveBeenCalled())
    const firstArg = captureExceptionMock.mock.calls[0]?.[0]
    expect(JSON.stringify(firstArg)).not.toMatch(/Joan|patron_name/)
    expect(firstArg).toMatchObject({ status: 500 })
  })
})
