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

// Mirror the real EventsPageContent wiring: shared URL-sync hook owns
// hydration of category/tag/search/audiences/past; EventQuickChips owns
// the write-side of when/drop_in/audiences.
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
  it('toggling Today writes ?when=today to URL', async () => {
    const user = userEvent.setup()
    let lastSearch = ''
    render(<Harness onLoc={(s) => { lastSearch = s }} />)
    await user.click(screen.getByRole('button', { name: /today/i }))
    expect(lastSearch).toContain('when=today')
  })

  it('toggling Today twice clears the when param', async () => {
    const user = userEvent.setup()
    let lastSearch = ''
    render(<Harness onLoc={(s) => { lastSearch = s }} />)
    const btn = screen.getByRole('button', { name: /today/i })
    await user.click(btn)
    await user.click(btn)
    expect(lastSearch).not.toContain('when=')
  })

  it('toggling Kids writes ?audiences=kids and sets filters', async () => {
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
    const btn = screen.getByRole('button', { name: /this weekend/i })
    expect(btn.getAttribute('aria-pressed')).toBe('false')
    await user.click(btn)
    expect(btn.getAttribute('aria-pressed')).toBe('true')
    await user.click(btn)
    expect(btn.getAttribute('aria-pressed')).toBe('false')
  })

  it('selecting Adults after Kids replaces (single-select)', async () => {
    const user = userEvent.setup()
    let lastSearch = ''
    render(<Harness onLoc={(s) => { lastSearch = s }} />)
    await user.click(screen.getByRole('button', { name: /kids/i }))
    await user.click(screen.getByRole('button', { name: /adults/i }))
    expect(lastSearch).toContain('audiences=adults')
    expect(lastSearch).not.toContain('audiences=kids')
  })

  it('hydrates from URL on mount', () => {
    render(<Harness initialEntries={['/events?when=weekend&audiences=teens']} />)
    expect(screen.getByRole('button', { name: /this weekend/i }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: /teens/i }).getAttribute('aria-pressed')).toBe('true')
  })

  it('Drop-in only toggles ?drop_in=1', async () => {
    const user = userEvent.setup()
    let lastSearch = ''
    render(<Harness onLoc={(s) => { lastSearch = s }} />)
    await user.click(screen.getByRole('button', { name: /drop-in only/i }))
    expect(lastSearch).toContain('drop_in=1')
  })
})
