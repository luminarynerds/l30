/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { LexileRangeFilter } from './LexileRangeFilter'

vi.mock('@/i18n/I18nContext', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const map: Record<string, string> = {
        lexile_filter_title: 'Reading level (Lexile)',
        lexile_filter_min: 'Minimum',
        lexile_filter_max: 'Maximum',
        lexile_filter_clear: 'Clear',
        lexile_filter_aria_min: 'Minimum Lexile, between -400 and 2000',
        lexile_filter_aria_max: 'Maximum Lexile, between -400 and 2000',
      }
      return map[key] ?? key
    },
  }),
}))

describe('LexileRangeFilter', () => {
  it('calls onChange when min changes', () => {
    const onChange = vi.fn()
    render(<LexileRangeFilter min={null} max={null} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText(/Minimum Lexile/i), { target: { value: '400' } })
    expect(onChange).toHaveBeenCalledWith({ min: 400, max: null })
  })

  it('clamps above 2000', () => {
    const onChange = vi.fn()
    render(<LexileRangeFilter min={null} max={null} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText(/Maximum Lexile/i), { target: { value: '5000' } })
    expect(onChange).toHaveBeenCalledWith({ min: null, max: 2000 })
  })

  it('clear button resets', () => {
    const onChange = vi.fn()
    render(<LexileRangeFilter min={300} max={800} onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: /clear/i }))
    expect(onChange).toHaveBeenCalledWith({ min: null, max: null })
  })
})
