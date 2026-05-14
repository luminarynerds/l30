/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'

// i18n mock: return the key (or interpolate {{title}} naively) so we can assert on strings.
vi.mock('../../i18n/I18nContext', () => ({
  useTranslation: () => ({
    t: (key: string, vars?: Record<string, unknown>) => {
      if (!vars) return key
      return Object.entries(vars).reduce<string>(
        (acc, [k, v]) => acc.replace(`{{${k}}}`, String(v)),
        key,
      )
    },
  }),
}))

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('@sentry/browser', () => ({
  captureException: vi.fn(),
}))

// sentry-lazy is a dynamic wrapper around @sentry/browser; the wrapper file
// is referenced by 192 imports but isn't checked in (see commit c0407f808).
// Stub it so test transforms can resolve the import.
vi.mock('@/lib/sentry-lazy', () => ({
  captureException: vi.fn(),
}))

vi.mock('@/components/ui/ModalBackdrop', () => ({
  ModalBackdrop: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

import ProfessionalDevelopmentPage from '../ProfessionalDevelopmentPage'

const SCHOOL = { id: '1', name: 'Maple Elementary' }
const MODULE = {
  id: 'mod-1',
  title: 'Phonics Foundations',
  category: 'reading-strategies',
  level: 'beginner',
  duration: 30,
  description: 'Intro phonics module',
  objectives: ['know letter sounds'],
  content: 'content here',
}

// Backend actually returns a bare List[dict] for /schools (see
// backend/app/api/v1/school_reading_partnerships.py response_model=List[dict]).
// Frontend should tolerate both shapes so a future contract tweak doesn't break us.
function mockFetchByUrl(schoolsBody: unknown) {
  return vi.spyOn(global, 'fetch').mockImplementation(async (input: RequestInfo | URL) => {
    const url = typeof input === 'string' ? input : (input as URL).toString()
    if (url.endsWith('/school-partnerships/schools')) {
      return new Response(JSON.stringify(schoolsBody), { status: 200 })
    }
    if (url.endsWith(`/school-partnerships/training-modules/${SCHOOL.id}`)) {
      return new Response(JSON.stringify({ modules: [MODULE] }), { status: 200 })
    }
    if (url.endsWith(`/school-partnerships/training-modules/${SCHOOL.id}/completions`)) {
      return new Response(JSON.stringify({ completions: [] }), { status: 200 })
    }
    if (url.endsWith(`/school-partnerships/training-modules/${SCHOOL.id}/certificates`)) {
      return new Response(JSON.stringify({ certificates: [] }), { status: 200 })
    }
    return new Response(JSON.stringify({}), { status: 404 })
  })
}

describe('ProfessionalDevelopmentPage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('loads schools + modules + completions + certificates and renders the module with an enabled Start button (wrapped shape)', async () => {
    mockFetchByUrl({ schools: [SCHOOL] })
    render(<ProfessionalDevelopmentPage />)

    // Module title eventually shows up after schools -> modules fetch chain
    await waitFor(() => {
      expect(screen.getByText('Phonics Foundations')).toBeInTheDocument()
    })

    // Start Module button rendered and enabled (no completion, so not "Completed")
    const startBtn = screen.getByRole('button', { name: /start module/i })
    expect(startBtn).toBeInTheDocument()
    expect(startBtn).not.toBeDisabled()

    // The four expected backend calls were issued
    const calls = (global.fetch as unknown as { mock: { calls: unknown[][] } }).mock.calls.map(
      (c) => (typeof c[0] === 'string' ? c[0] : String(c[0])),
    )
    expect(calls.some((u) => u.endsWith('/school-partnerships/schools'))).toBe(true)
    expect(calls.some((u) => u.endsWith(`/training-modules/${SCHOOL.id}`))).toBe(true)
    expect(calls.some((u) => u.endsWith(`/training-modules/${SCHOOL.id}/completions`))).toBe(true)
    expect(calls.some((u) => u.endsWith(`/training-modules/${SCHOOL.id}/certificates`))).toBe(true)
  })

  it('renders modules when /schools returns a bare list (backend actual shape)', async () => {
    mockFetchByUrl([SCHOOL])
    render(<ProfessionalDevelopmentPage />)

    // If the page failed to pick a school out of the bare list, modules
    // would never be fetched and "Phonics Foundations" would never render.
    await waitFor(() => {
      expect(screen.getByText('Phonics Foundations')).toBeInTheDocument()
    })

    const calls = (global.fetch as unknown as { mock: { calls: unknown[][] } }).mock.calls.map(
      (c) => (typeof c[0] === 'string' ? c[0] : String(c[0])),
    )
    expect(calls.some((u) => u.endsWith(`/training-modules/${SCHOOL.id}`))).toBe(true)
  })
})
