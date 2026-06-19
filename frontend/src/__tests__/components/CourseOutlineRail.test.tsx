/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/// <reference types="@testing-library/jest-dom/vitest" />
import { render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { describe, it, expect, vi } from 'vitest'
import CourseOutlineRail from '@/components/training/CourseOutlineRail'
import type { Module } from '@/components/training/training-types'

const modules: Module[] = [
  {
    id: 1,
    title: 'Foundations',
    sort_order: 0,
    lessons: [
      {
        id: 7,
        title: 'Intro',
        lesson_type: 'video',
        sort_order: 0,
        content: {},
      },
    ],
  },
]

function setup(extra: Partial<Parameters<typeof CourseOutlineRail>[0]> = {}) {
  return render(
    <CourseOutlineRail
      courseTitle="AI Course"
      modules={modules}
      selectedLessonId={7}
      onSelectCourse={vi.fn()}
      onSelectLesson={vi.fn()}
      onAddModule={vi.fn()}
      onAddLesson={vi.fn()}
      onMoveModule={vi.fn()}
      onMoveLesson={vi.fn()}
      issuesByLesson={{ 7: 2 }}
      {...extra}
    />,
  )
}

describe('CourseOutlineRail', () => {
  it('labels the lesson type glyph (not aria-hidden)', () => {
    setup()
    expect(screen.getByLabelText(/video/i)).toBeInTheDocument()
  })

  it('marks the selected lesson with aria-current', () => {
    setup()
    expect(screen.getByRole('button', { name: /Intro/i })).toHaveAttribute('aria-current', 'true')
  })

  it('shows a text status, not color alone, when a lesson has issues', () => {
    setup()
    expect(screen.getByLabelText(/needs attention/i)).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const { container } = setup()
    expect(await axe(container)).toHaveNoViolations()
  })
})
