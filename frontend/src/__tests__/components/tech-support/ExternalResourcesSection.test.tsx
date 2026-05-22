/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect } from 'vitest'
import { render, screen } from '../../utils/test-utils'
import ExternalResourcesSection from '@/components/tech-support/ExternalResourcesSection'
import type { QuickAccessSection } from '@/api/tech-support-api'

describe('ExternalResourcesSection', () => {
  it('renders nothing when sections list is empty', () => {
    const { container } = render(<ExternalResourcesSection sections={[]} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders each section heading and its links', () => {
    const sections: QuickAccessSection[] = [
      {
        title: 'Internet & WiFi',
        links: [{ name: 'Example ISP', url: 'https://example.com' }],
      },
    ]
    render(<ExternalResourcesSection sections={sections} />)
    expect(screen.getByText('Internet & WiFi')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Example ISP \(opens in a new tab\)/i }),
    ).toHaveAttribute('href', 'https://example.com')
  })

  // I4 — external links carry a clear "opens in a new tab" accessible
  // name so SR users aren't ambushed by a target=_blank.
  it('exposes "(opens in a new tab)" in each link\'s accessible name', () => {
    const sections: QuickAccessSection[] = [
      {
        title: 'Devices',
        links: [
          { name: 'Vendor A', url: 'https://a.example' },
          { name: 'Vendor B', url: 'https://b.example' },
        ],
      },
    ]
    render(<ExternalResourcesSection sections={sections} />)
    const linkA = screen.getByRole('link', { name: /Vendor A \(opens in a new tab\)/i })
    const linkB = screen.getByRole('link', { name: /Vendor B \(opens in a new tab\)/i })
    expect(linkA).toHaveAttribute('target', '_blank')
    expect(linkB).toHaveAttribute('target', '_blank')
  })
})
