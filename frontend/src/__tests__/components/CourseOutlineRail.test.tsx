/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
/// <reference types="@testing-library/jest-dom/vitest" />
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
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
      onDeleteModule={vi.fn()}
      onDeleteLesson={vi.fn()}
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
    // The lesson select button's name is composed from children: type glyph + title + status.
    // We match by the full accessible name pattern rather than just the title to avoid
    // ambiguity with the delete button (aria-label="Delete lesson: Intro").
    const buttons = screen.getAllByRole('button', { name: /Intro/i })
    const selectBtn = buttons.find((b) => b.getAttribute('aria-current') === 'true')
    expect(selectBtn).toBeDefined()
    expect(selectBtn).toHaveAttribute('aria-current', 'true')
  })

  it('shows a text status, not color alone, when a lesson has issues', () => {
    setup()
    expect(screen.getByLabelText(/needs attention/i)).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const { container } = setup()
    expect(await axe(container)).toHaveNoViolations()
  })

  it('course-root button has aria-current when no lesson is selected', () => {
    setup({ selectedLessonId: null })
    // The course title button should be aria-current="true"
    expect(screen.getByRole('button', { name: /AI Course/i })).toHaveAttribute('aria-current', 'true')
  })

  it('delete module button calls onDeleteModule with correct module index', async () => {
    const onDeleteModule = vi.fn()
    setup({ onDeleteModule })
    const deleteBtn = screen.getByRole('button', { name: /delete module: foundations/i })
    await userEvent.click(deleteBtn)
    expect(onDeleteModule).toHaveBeenCalledWith(0)
  })

  it('delete lesson button calls onDeleteLesson with correct indices', async () => {
    const onDeleteLesson = vi.fn()
    setup({ onDeleteLesson })
    const deleteBtn = screen.getByRole('button', { name: /delete lesson: intro/i })
    await userEvent.click(deleteBtn)
    expect(onDeleteLesson).toHaveBeenCalledWith(0, 0)
  })

  it('shows draft badge when lesson is not published and has no issues', () => {
    const draftModules: Module[] = [
      {
        id: 2,
        title: 'Draft Module',
        sort_order: 0,
        lessons: [
          {
            id: 8,
            title: 'Draft Lesson',
            lesson_type: 'article',
            sort_order: 0,
            content: {},
            is_published: false,
          },
        ],
      },
    ]
    render(
      <CourseOutlineRail
        courseTitle="Test"
        modules={draftModules}
        selectedLessonId={null}
        onSelectCourse={vi.fn()}
        onSelectLesson={vi.fn()}
        onAddModule={vi.fn()}
        onAddLesson={vi.fn()}
        onMoveModule={vi.fn()}
        onMoveLesson={vi.fn()}
        onDeleteModule={vi.fn()}
        onDeleteLesson={vi.fn()}
        issuesByLesson={{}}
      />,
    )
    expect(screen.getByText('draft')).toBeInTheDocument()
  })
})
