/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi } from 'vitest'
import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'

vi.mock('@/features/accessibility/hooks/useAccessibility', () => ({
  useAccessibility: () => ({ settings: {}, updateSetting: vi.fn() }),
}))

import EventQuickChips from '../EventQuickChips'
import { useEventsFilterUrlSync } from '@/pages/events/hooks/useEventsFilterUrlSync'
import { I18nProvider } from '@/i18n/I18nContext'
import { BrandingProvider } from '@/contexts/BrandingContext'
import type { EventFilters as Filters } from '@/api/api'

function LocationProbe({ onLoc }: { onLoc: (search: string) => void }) {
  const loc = useLocation()
  onLoc(loc.search)
  return null
}

// Mirror the real EventsPageContent wiring: the shared URL-sync hook owns
// hydration of category/tag/search/audiences/past; EventQuickChips owns the
// write-side of `audiences`.
function HarnessInner({
  initial,
  onLoc,
}: {
  initial: Filters
  onLoc?: (search: string) => void
}) {
  const [filters, setFilters] = useState<Filters>(initial)
  const [showPastEvents, setShowPastEvents] = useState(false)
  useEventsFilterUrlSync({ filters, setFilters, showPastEvents, setShowPastEvents })
  return (
    <>
      <EventQuickChips filters={filters} setFilters={setFilters} />
      {onLoc && <LocationProbe onLoc={onLoc} />}
    </>
  )
}

function Harness({
  initial = {},
  onLoc,
  initialEntries = ['/events'],
}: {
  initial?: Filters
  onLoc?: (search: string) => void
  initialEntries?: string[]
}) {
  return (
    <MemoryRouter initialEntries={initialEntries}>
      <BrandingProvider>
        <I18nProvider>
          <HarnessInner initial={initial} onLoc={onLoc} />
        </I18nProvider>
      </BrandingProvider>
    </MemoryRouter>
  )
}

describe('EventQuickChips', () => {
  it('renders only audience chips — no dead time/drop-in chips', () => {
    render(<Harness />)
    expect(screen.getByRole('button', { name: /kids/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /seniors/i })).toBeInTheDocument()
    // The when/drop-in chips were filter no-ops; they must not render until wired.
    expect(screen.queryByRole('button', { name: /today/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /this weekend/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /drop-in/i })).toBeNull()
  })

  it('toggling Kids writes ?audiences=kids and presses the chip', async () => {
    const user = userEvent.setup()
    let lastSearch = ''
    render(<Harness onLoc={(s) => { lastSearch = s }} />)
    const kidsBtn = screen.getByRole('button', { name: /kids/i })
    await user.click(kidsBtn)
    expect(lastSearch).toContain('audiences=kids')
    expect(kidsBtn.getAttribute('aria-pressed')).toBe('true')
  })

  it('aria-pressed flips on toggle', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const btn = screen.getByRole('button', { name: /teens/i })
    expect(btn.getAttribute('aria-pressed')).toBe('false')
    await user.click(btn)
    expect(btn.getAttribute('aria-pressed')).toBe('true')
    await user.click(btn)
    expect(btn.getAttribute('aria-pressed')).toBe('false')
  })

  it('selecting Adults after Kids keeps both (multi-select, matches the filter panel)', async () => {
    const user = userEvent.setup()
    let lastSearch = ''
    render(<Harness onLoc={(s) => { lastSearch = s }} />)
    await user.click(screen.getByRole('button', { name: /kids/i }))
    await user.click(screen.getByRole('button', { name: /adults/i }))
    expect(lastSearch).toContain('audiences=kids')
    expect(lastSearch).toContain('audiences=adults')
    expect(screen.getByRole('button', { name: /kids/i }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: /adults/i }).getAttribute('aria-pressed')).toBe('true')
  })

  it('deselecting a chip removes only that audience from the URL', async () => {
    const user = userEvent.setup()
    let lastSearch = ''
    render(<Harness onLoc={(s) => { lastSearch = s }} />)
    const kidsBtn = screen.getByRole('button', { name: /kids/i })
    await user.click(kidsBtn)
    await user.click(kidsBtn)
    expect(lastSearch).not.toContain('audiences=kids')
  })

  it('hydrates audiences from URL on mount', () => {
    render(<Harness initialEntries={['/events?audiences=teens&audiences=kids']} />)
    expect(screen.getByRole('button', { name: /teens/i }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: /kids/i }).getAttribute('aria-pressed')).toBe('true')
  })
})
