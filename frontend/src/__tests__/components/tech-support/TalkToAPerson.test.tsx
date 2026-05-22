/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect } from 'vitest'
import { render, screen } from '../../utils/test-utils'
import TalkToAPerson from '@/components/tech-support/TalkToAPerson'
import type { TechHelpOption } from '@/api/tech-support-api'

const options: TechHelpOption[] = [
  {
    title: 'Drop-In Tech Help',
    description: 'Walk in any time during open hours.',
    schedule: 'Mon-Fri 10am-4pm',
    location: 'Main Floor',
  },
  {
    title: 'Tech Appointments',
    description: 'Book a 1-on-1 session.',
    schedule: 'By appointment',
  },
  {
    title: 'Tech Help Hotline',
    description: 'Call us with quick questions.',
    schedule: 'Mon-Fri 9am-5pm',
    phone: '555-123-4567',
  },
]

describe('TalkToAPerson', () => {
  it('renders nothing when options list is empty', () => {
    const { container } = render(<TalkToAPerson options={[]} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders one card per option', () => {
    render(<TalkToAPerson options={options} />)
    expect(screen.getByText('Drop-In Tech Help')).toBeInTheDocument()
    expect(screen.getByText('Tech Appointments')).toBeInTheDocument()
    expect(screen.getByText('Tech Help Hotline')).toBeInTheDocument()
  })

  it('renders a tel: link only on the option with a phone field (stable signal, not title)', () => {
    render(<TalkToAPerson options={options} />)
    const callBtn = screen.getByTestId('tech-help-hotline-call')
    expect(callBtn.tagName).toBe('A')
    expect(callBtn.getAttribute('href')).toBe('tel:5551234567')
  })

  it('renders Book Appointment link for the Appointments option', () => {
    render(<TalkToAPerson options={options} />)
    const link = screen.getByRole('link', { name: /Book Appointment/i })
    expect(link).toHaveAttribute('href', '/events')
  })

  it('renders Learn More link for the Drop-In option', () => {
    render(<TalkToAPerson options={options} />)
    const link = screen.getByRole('link', { name: /Learn more about Drop-In Tech Help/i })
    expect(link).toHaveAttribute('href', '/guides')
  })

  // I4 — hotline anchor exposes an SR-friendly accessible name including
  // the dialed number (not just "Call Now"), so SR users navigating by
  // link-list outside card context know which number they'll dial.
  it('exposes "Call <phone>" as the hotline accessible name', () => {
    render(<TalkToAPerson options={options} />)
    const callBtn = screen.getByTestId('tech-help-hotline-call')
    expect(callBtn).toHaveAttribute('aria-label', 'Call 555-123-4567')
  })
})
