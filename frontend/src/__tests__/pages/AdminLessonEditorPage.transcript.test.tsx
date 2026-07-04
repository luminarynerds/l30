/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/// <reference types="vitest/globals" />
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { BrandingProvider } from '@/contexts/BrandingContext'
// Real I18nProvider (not the '@/i18n' barrel mocked below) — useI18nSync
// (invoked internally by UnifiedAccessibilityProvider) imports useTranslation
// from '@/i18n/I18nContext' directly, a different module than the '@/i18n'
// barrel AdminLessonEditorPage itself uses, so it needs the real provider.
import { I18nProvider } from '@/i18n/I18nContext'
import { UnifiedAccessibilityProvider } from '@/features/accessibility/context/UnifiedAccessibilityContext'

// AdminShell pulls in AuthContext + Preferences + sidebar config -- stub.
vi.mock('@/components/shells', () => ({
  AdminShell: ({
    title,
    actions,
    loading,
    children,
  }: {
    title?: string
    actions?: React.ReactNode
    loading?: boolean
    children: React.ReactNode
  }) => (
    <div data-testid="admin-shell">
      {title ? <h1>{title}</h1> : null}
      {actions}
      {loading ? <div data-testid="admin-shell-loading">Loading...</div> : children}
    </div>
  ),
}))

vi.mock('@/lib/sentry-lazy', () => ({
  init: vi.fn(),
  captureException: vi.fn(),
  captureMessage: vi.fn(),
  addBreadcrumb: vi.fn(),
}))

// `t` must return stable refs -- useEffect deps that include it loop otherwise.
const { stableI18n } = vi.hoisted(() => {
  const t = (key: string, fallback?: string | Record<string, unknown>) =>
    typeof fallback === 'string' ? fallback : key
  return {
    stableI18n: { t, language: 'en', setLanguage: () => {}, isRTL: false },
  }
})
vi.mock('@/i18n', () => ({
  useTranslation: () => stableI18n,
  t: stableI18n.t,
}))

// MediaUploadField is not the SUT; stub it.
vi.mock('../../components/training/MediaUploadField', () => ({
  default: () => <div data-testid="media-upload-stub" />,
}))
vi.mock('@/components/training/MediaUploadField', () => ({
  default: () => <div data-testid="media-upload-stub" />,
}))

// AutoSaveIndicator pulls in time-tick logic; stub.
vi.mock('../../components/AutoSaveIndicator', () => ({
  default: () => <div data-testid="auto-save-indicator-stub" />,
}))
vi.mock('@/components/AutoSaveIndicator', () => ({
  default: () => <div data-testid="auto-save-indicator-stub" />,
}))

// Mock api with overridable get/put/post.
const { apiMock } = vi.hoisted(() => ({
  apiMock: {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))
vi.mock('@/api/api', () => ({
  default: apiMock,
  api: apiMock,
}))
vi.mock('../../api/api', () => ({
  default: apiMock,
  api: apiMock,
}))

vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
  toast: { success: vi.fn(), error: vi.fn() },
}))

import AdminLessonEditorPage from '@/pages/AdminLessonEditorPage'

const VIDEO_LESSON_FIXTURE = {
  id: 7,
  module_id: 1,
  title: 'Video',
  lesson_type: 'video',
  content: {
    video_url: 'https://example.com/v.mp4',
    transcript: 'Initial transcript text.',
  },
  estimated_minutes: 5,
  sensory_notes: '',
  facilitator_notes: '',
  xp_reward: 10,
  summary: '',
  visual_aid_url: '',
  audio_narration_url: '',
}

function renderEditor() {
  return render(
    <MemoryRouter initialEntries={['/staff/admin/courses/42/lessons/7']}>
      <BrandingProvider>
        <I18nProvider>
          <UnifiedAccessibilityProvider>
            <Routes>
              <Route
                path="/staff/admin/courses/:courseId/lessons/:lessonId"
                element={<AdminLessonEditorPage />}
              />
            </Routes>
          </UnifiedAccessibilityProvider>
        </I18nProvider>
      </BrandingProvider>
    </MemoryRouter>,
  )
}

describe('AdminLessonEditorPage transcript regression-lock (Wave 3 / Task 3)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.get.mockReset()
    apiMock.put.mockReset()
    apiMock.get.mockImplementation((url: string) => {
      if (url.includes('/learning/lessons/7')) return Promise.resolve(VIDEO_LESSON_FIXTURE)
      return Promise.resolve({})
    })
    apiMock.put.mockResolvedValue({})
  })

  it('renders a transcript textarea for video lessons', async () => {
    renderEditor()
    // findByDisplayValue locates the textarea by its bound value -- this
    // proves both that the textarea exists AND that it is wired to
    // lesson.content.transcript on initial render.
    const ta = await screen.findByDisplayValue('Initial transcript text.')
    expect(ta.tagName.toLowerCase()).toBe('textarea')
    // A "Transcript" label MUST be present somewhere in the editor surface
    // so admins can find the field. (Label is not htmlFor-associated to the
    // textarea, so we assert its text directly rather than via findByLabelText.)
    expect(screen.getByText(/^transcript$/i)).toBeInTheDocument()
  })

  it('transcript binds to lesson.content.transcript on input', async () => {
    renderEditor()
    const ta = await screen.findByDisplayValue('Initial transcript text.')
    fireEvent.change(ta, { target: { value: 'New transcript.' } })
    expect((ta as HTMLTextAreaElement).value).toBe('New transcript.')
  })
})
