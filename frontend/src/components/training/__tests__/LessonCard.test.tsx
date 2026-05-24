/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { render, screen, fireEvent } from '@testing-library/react'
import LessonCard from '../LessonCard'

const baseLesson = {
  id: 7,
  title: 'Intro',
  lesson_type: 'article' as const,
  content: { body: 'Hello world' },
  sort_order: 0,
}

const noop = () => {}

describe('LessonCard (W2-B)', () => {
  it('renders title + type pill + data-lesson-id (for W2-A scroll-restore)', () => {
    render(<LessonCard lesson={baseLesson} onEdit={noop} onDelete={noop} onMoveUp={noop} onMoveDown={noop} canMoveUp canMoveDown />)
    expect(screen.getByText('Intro')).toBeInTheDocument()
    expect(screen.getByText(/article/i)).toBeInTheDocument()
    expect(screen.getByTestId('lesson-card-7')).toHaveAttribute('data-lesson-id', '7')
  })

  it('shows "what is missing" pill when article lesson has empty body', () => {
    const empty = { ...baseLesson, content: { body: '' } }
    render(<LessonCard lesson={empty} onEdit={noop} onDelete={noop} onMoveUp={noop} onMoveDown={noop} canMoveUp canMoveDown />)
    expect(screen.getByText(/empty body/i)).toBeInTheDocument()
  })

  it('shows "what is missing" pill when video lesson has no URL in content', () => {
    const empty = { ...baseLesson, lesson_type: 'video' as const, content: {} }
    render(<LessonCard lesson={empty} onEdit={noop} onDelete={noop} onMoveUp={noop} onMoveDown={noop} canMoveUp canMoveDown />)
    expect(screen.getByText(/missing video URL/i)).toBeInTheDocument()
  })

  it('hides "what is missing" pill when content is populated', () => {
    render(<LessonCard lesson={baseLesson} onEdit={noop} onDelete={noop} onMoveUp={noop} onMoveDown={noop} canMoveUp canMoveDown />)
    expect(screen.queryByText(/empty body|missing/i)).toBeNull()
  })

  it('move-up button is clickable and does not announce an unwired aria-keyshortcuts', () => {
    const onMoveUp = vi.fn()
    render(<LessonCard lesson={baseLesson} onEdit={noop} onDelete={noop} onMoveUp={onMoveUp} onMoveDown={noop} canMoveUp canMoveDown />)
    const upBtn = screen.getByRole('button', { name: /move lesson up/i })
    fireEvent.click(upBtn)
    expect(onMoveUp).toHaveBeenCalled()
    // aria-keyshortcuts removed: no keydown handler implements ArrowUp/Down (W3 polish)
    expect(upBtn).not.toHaveAttribute('aria-keyshortcuts')
  })

  it('disables move-up button when canMoveUp=false', () => {
    render(<LessonCard lesson={baseLesson} onEdit={noop} onDelete={noop} onMoveUp={noop} onMoveDown={noop} canMoveUp={false} canMoveDown />)
    expect(screen.getByRole('button', { name: /move lesson up/i })).toBeDisabled()
  })

  it('Edit button calls onEdit with the lesson', () => {
    const onEdit = vi.fn()
    render(<LessonCard lesson={baseLesson} onEdit={onEdit} onDelete={noop} onMoveUp={noop} onMoveDown={noop} canMoveUp canMoveDown />)
    fireEvent.click(screen.getByRole('button', { name: /edit lesson/i }))
    expect(onEdit).toHaveBeenCalledWith(baseLesson)
  })
})
