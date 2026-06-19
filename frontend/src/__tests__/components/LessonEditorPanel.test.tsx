/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom/vitest" />
import type { ForwardedRef } from 'react'
import { render, screen } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/lib/sentry-lazy', () => ({
  init: vi.fn(),
  captureException: vi.fn(),
  captureMessage: vi.fn(),
  addBreadcrumb: vi.fn(),
}))

const { stableI18n } = vi.hoisted(() => {
  const t = (key: string, fallback?: string | Record<string, unknown>) =>
    typeof fallback === 'string' ? fallback : key
  return {
    stableI18n: { t, language: 'en', setLanguage: () => {}, isRTL: false },
  }
})
vi.mock('@/i18n', () => ({
  useTranslation: () => stableI18n,
}))

vi.mock('@/components/training/MediaUploadField', () => ({
  default: () => <div data-testid="media-upload-stub" />,
}))
vi.mock('../../components/training/MediaUploadField', () => ({
  default: () => <div data-testid="media-upload-stub" />,
}))

vi.mock('@/components/AutoSaveIndicator', () => ({
  default: () => <div data-testid="auto-save-indicator-stub" />,
}))
vi.mock('../../components/AutoSaveIndicator', () => ({
  default: () => <div data-testid="auto-save-indicator-stub" />,
}))

// Mock RichTextEditor (imperative ref, jsdom won't render TipTap)
// RichTextEditor uses forwardRef; mock must too so imperative setContent calls
// don't crash. Factory is self-contained (vi.mock hoists, no outer var refs).
vi.mock('@/components/editor/RichTextEditor', async () => {
  const { forwardRef, useImperativeHandle } = await import('react')
  const { vi: _vi } = await import('vitest')
  const Mock = forwardRef((_props: unknown, ref: ForwardedRef<{ setContent: () => void }>) => {
    useImperativeHandle(ref, () => ({ setContent: _vi.fn() }))
    return <div data-testid="rich-text-editor" />
  })
  return { default: Mock }
})
vi.mock('../../components/editor/RichTextEditor', async () => {
  const { forwardRef, useImperativeHandle } = await import('react')
  const { vi: _vi } = await import('vitest')
  const Mock = forwardRef((_props: unknown, ref: ForwardedRef<{ setContent: () => void }>) => {
    useImperativeHandle(ref, () => ({ setContent: _vi.fn() }))
    return <div data-testid="rich-text-editor" />
  })
  return { default: Mock }
})

vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
  toast: { success: vi.fn(), error: vi.fn() },
}))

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
vi.mock('../api/api', () => ({
  default: apiMock,
  api: apiMock,
}))

import LessonEditorPanel from '@/components/LessonEditorPanel'

describe('LessonEditorPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiMock.get.mockResolvedValue({
      id: 7,
      module_id: 1,
      title: 'Intro',
      lesson_type: 'article',
      content: { body: '<p>Body text</p>' },
      quiz_questions: [],
      estimated_minutes: 10,
      sensory_notes: '',
      facilitator_notes: '',
      xp_reward: 10,
      summary: '',
      visual_aid_url: '',
      audio_narration_url: '',
    })
    apiMock.put.mockResolvedValue({})
  })

  it('loads lesson and shows title', async () => {
    render(<LessonEditorPanel lessonId={7} onClose={vi.fn()} />)
    const titleInput = await screen.findByDisplayValue('Intro')
    expect(titleInput).toBeDefined()
    expect(screen.getByTestId('rich-text-editor')).toBeDefined()
  })

  it('renders facilitator notes only once', async () => {
    render(<LessonEditorPanel lessonId={7} onClose={vi.fn()} />)
    await screen.findByDisplayValue('Intro')
    const labels = screen.getAllByText(/facilitator notes/i)
    expect(labels).toHaveLength(1)
  })
})
