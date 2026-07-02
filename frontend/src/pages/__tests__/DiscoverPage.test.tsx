/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Targeted tests for PR-E: always-rendered availability badge + format-aware
 * primary action across the three /discover card variants (carousel /
 * browse grid / sidebar staff-pick). We exercise the pure helpers directly
 * (statusInfo / primaryAction / buildAriaLabel) and the three card
 * components with a minimal Router shell — no fetch mocking needed since
 * the page-level component isn't under test here.
 */
import { describe, it, expect, beforeAll } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

import { loadLanguage } from '@/i18n/translations'
import {
  statusInfo,
  primaryAction,
  buildAriaLabel,
  FeaturedSlide,
  BookCard,
  SidebarItem,
} from '../DiscoverPage'
import type { CatalogItem } from '@/api/catalog-api'

beforeAll(async () => {
  // L30 vitest setup does NOT preload i18n; without this the t() calls in
  // DiscoverPage fall back to the English string fallbacks (which works
  // for these assertions, but loading 'en' makes any future locale lookup
  // deterministic). Memory: feedback_l30_test_build_env.md.
  await loadLanguage('en')
})

function makeItem(overrides: Partial<CatalogItem> = {}): CatalogItem {
  return {
    id: 1,
    title: 'Wingspan',
    author: 'Test Author',
    item_type: 'game' as CatalogItem['item_type'],
    status: 'available',
    isbn: null,
    publisher: null,
    publication_year: null,
    description: null,
    subjects: null,
    cover_url: null,
    page_count: null,
    location: null,
    barcode: null,
    created_at: '',
    updated_at: null,
    is_large_print: false,
    available_for_hold: true,
    images: [],
    series_name: null,
    series_number: null,
    call_number: null,
    dewey_decimal: null,
    total_checkouts: 0,
    director: null,
    actors: null,
    runtime_minutes: null,
    media_format: null,
    content_rating: null,
    disc_count: null,
    studio: null,
    artist: null,
    track_count: null,
    music_genre: null,
    platform: null,
    player_count: null,
    game_genre: null,
    brand: null,
    model_number: null,
    dimensions: null,
    material: null,
    kit_contents: null,
    ...overrides,
  } as CatalogItem
}

const wrap = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>)

// ============================================================================
// Pure helpers
// ============================================================================

describe('statusInfo', () => {
  it.each([
    ['available', 'available', 'Available'],
    ['on_order', 'onOrder', 'On order'],
    ['in_transit', 'inTransit', 'In transit'],
    ['checked_out', 'checkedOut', 'Checked out'],
    ['on_hold', 'checkedOut', 'Checked out'],
    ['in_processing', 'checkedOut', 'Checked out'],
    ['in_mending', 'checkedOut', 'Checked out'],
    ['claims_returned', 'checkedOut', 'Checked out'],
    ['damaged_repairable', 'checkedOut', 'Checked out'],
    ['lost', 'unavailable', 'Unavailable'],
    ['lost_by_patron', 'unavailable', 'Unavailable'],
    ['lost_in_transit', 'unavailable', 'Unavailable'],
    ['withdrawn', 'unavailable', 'Unavailable'],
    ['damaged_withdrawn', 'unavailable', 'Unavailable'],
    ['missing', 'unavailable', 'Unavailable'],
    ['damaged', 'unavailable', 'Unavailable'],
    ['reference', 'unavailable', 'Unavailable'],
    ['restricted', 'unavailable', 'Unavailable'],
  ])('maps %s -> kind=%s label=%s', (raw, expectedKind, expectedLabel) => {
    const result = statusInfo(raw)
    expect(result.kind).toBe(expectedKind)
    expect(result.label).toBe(expectedLabel)
  })

  it('returns kind=unknown for null/undefined (sidebar legacy rows)', () => {
    expect(statusInfo(null).kind).toBe('unknown')
    expect(statusInfo(undefined).kind).toBe('unknown')
  })
})

// ============================================================================
// primaryAction
// ============================================================================

describe('primaryAction', () => {
  it('physical + available -> Place hold deeplink', () => {
    const action = primaryAction({ id: 42, item_type: 'book' }, 'available')
    expect(action?.label).toBe('Place hold')
    expect(action?.to).toBe('/catalog/42?action=hold')
  })

  it('physical + checked_out -> Join waitlist deeplink (same target)', () => {
    const action = primaryAction({ id: 42, item_type: 'book' }, 'checkedOut')
    expect(action?.label).toBe('Join waitlist')
    expect(action?.to).toBe('/catalog/42?action=hold')
  })

  it('physical + on_order / in_transit -> Place hold (queue is meaningful)', () => {
    expect(primaryAction({ id: 7, item_type: 'dvd' }, 'onOrder')?.label).toBe('Place hold')
    expect(primaryAction({ id: 7, item_type: 'dvd' }, 'inTransit')?.label).toBe('Place hold')
  })

  it('physical + unavailable -> null (title link is the only action)', () => {
    expect(primaryAction({ id: 7, item_type: 'book' }, 'unavailable')).toBeNull()
  })

  it('ebook -> Borrow now to detail page (no streaming bridge yet)', () => {
    const action = primaryAction({ id: 99, item_type: 'ebook' }, 'available')
    expect(action?.label).toBe('Borrow now')
    expect(action?.to).toBe('/catalog/99')
  })

  it('audiobook -> Borrow now even when checked_out (deeplink follow-up)', () => {
    const action = primaryAction({ id: 99, item_type: 'audiobook' }, 'checkedOut')
    expect(action?.label).toBe('Borrow now')
    expect(action?.to).toBe('/catalog/99')
  })

  it('unknown status on physical -> null (avoid wrong CTA on legacy data)', () => {
    expect(primaryAction({ id: 1, item_type: 'book' }, 'unknown')).toBeNull()
  })
})

// ============================================================================
// buildAriaLabel
// ============================================================================

describe('buildAriaLabel', () => {
  it('composes title, format, status in that order', () => {
    const label = buildAriaLabel('Wingspan', 'game', statusInfo('available'))
    expect(label).toBe('Wingspan, game, Available')
  })

  it('omits status segment when unknown', () => {
    const label = buildAriaLabel('Wingspan', 'game', statusInfo(null))
    expect(label).toBe('Wingspan, game')
  })

  it('omits format when missing (sidebar legacy)', () => {
    const label = buildAriaLabel('Wingspan', null, statusInfo('checked_out'))
    expect(label).toBe('Wingspan, Checked out')
  })
})

// ============================================================================
// BookCard (browse grid)
// ============================================================================

describe('BookCard', () => {
  it('renders a status badge for every status (no silent absence)', () => {
    const { rerender } = wrap(<BookCard item={makeItem({ status: 'available' })} />)
    expect(screen.getByTestId('status-badge')).toHaveAttribute('data-status', 'available')

    rerender(<MemoryRouter><BookCard item={makeItem({ status: 'checked_out' })} /></MemoryRouter>)
    expect(screen.getByTestId('status-badge')).toHaveAttribute('data-status', 'checkedOut')

    rerender(<MemoryRouter><BookCard item={makeItem({ status: 'on_order' })} /></MemoryRouter>)
    expect(screen.getByTestId('status-badge')).toHaveAttribute('data-status', 'onOrder')

    rerender(<MemoryRouter><BookCard item={makeItem({ status: 'in_transit' })} /></MemoryRouter>)
    expect(screen.getByTestId('status-badge')).toHaveAttribute('data-status', 'inTransit')
  })

  it('cover link aria-label puts title first, status last', () => {
    wrap(<BookCard item={makeItem({ title: 'The Fox Wife', item_type: 'book' as CatalogItem['item_type'], status: 'available' })} />)
    expect(screen.getByRole('link', { name: 'The Fox Wife, book, Available' })).toBeTruthy()
  })

  it('has NO bare-generic "Available" accessible-named node (regression)', () => {
    // The old bug: a free-standing <span>Available</span> appearing as its
    // own a11y node BEFORE the heading. The fix folds the status into the
    // link's aria-label AND marks the visible badge aria-hidden so no
    // accessibility node exposes the status label on its own.
    const { container } = wrap(<BookCard item={makeItem({ title: 'X', item_type: 'book' as CatalogItem['item_type'], status: 'available' })} />)
    expect(screen.queryAllByRole('link', { name: 'Available' })).toHaveLength(0)
    // Find the leaf element whose own text content (not descendants') is
    // exactly the status label. That's the visible badge; it must be
    // aria-hidden (directly or via an ancestor) so SR users never hear it
    // separately from the link's composed aria-label.
    const badge = Array.from(container.querySelectorAll('*')).find(
      (el) => el.children.length === 0 && el.textContent === 'Available',
    )
    expect(badge).toBeTruthy()
    expect(badge!.closest('[aria-hidden="true"]')).not.toBeNull()
  })

  it('renders Place hold primary action for available physical', () => {
    wrap(<BookCard item={makeItem({ status: 'available', item_type: 'book' as CatalogItem['item_type'] })} />)
    const action = screen.getByTestId('primary-action')
    expect(action.textContent).toBe('Place hold')
    expect(action.getAttribute('href')).toBe('/catalog/1?action=hold')
  })

  it('renders Join waitlist primary action for checked-out physical', () => {
    wrap(<BookCard item={makeItem({ status: 'checked_out', item_type: 'book' as CatalogItem['item_type'] })} />)
    expect(screen.getByTestId('primary-action').textContent).toBe('Join waitlist')
  })

  it('renders Borrow now for digital regardless of status', () => {
    wrap(<BookCard item={makeItem({ status: 'checked_out', item_type: 'ebook' as CatalogItem['item_type'], id: 5 })} />)
    const action = screen.getByTestId('primary-action')
    expect(action.textContent).toBe('Borrow now')
    expect(action.getAttribute('href')).toBe('/catalog/5')
  })

  it('omits primary action when status is unavailable (title link only)', () => {
    wrap(<BookCard item={makeItem({ status: 'withdrawn' })} />)
    expect(screen.queryByTestId('primary-action')).toBeNull()
    // Status badge still rendered.
    expect(screen.getByTestId('status-badge').getAttribute('data-status')).toBe('unavailable')
  })

  it('does not wrap the whole card in a single Link (no nested interactives)', () => {
    // Pre-PR pattern was <Link>{everything}</Link>; with a button child this
    // becomes a nested-interactive violation. Card root must be <article>.
    const { container } = wrap(<BookCard item={makeItem()} />)
    expect(container.querySelector('article')).toBeTruthy()
    expect(container.querySelectorAll('a').length).toBeGreaterThan(1)
  })
})

// ============================================================================
// FeaturedSlide (carousel)
// ============================================================================

describe('FeaturedSlide', () => {
  it('renders a status badge (carousel was previously missing one)', () => {
    wrap(<FeaturedSlide item={makeItem({ status: 'available' })} color="bg-lsc-rose" eager={false} />)
    expect(screen.getByTestId('status-badge').getAttribute('data-status')).toBe('available')
  })

  it('cover link aria-label is composed title-first', () => {
    wrap(<FeaturedSlide item={makeItem({ title: 'Wildflower Season', item_type: 'book' as CatalogItem['item_type'], status: 'on_order' })} color="bg-lsc-rose" eager={false} />)
    expect(screen.getByRole('link', { name: 'Wildflower Season, book, On order' })).toBeTruthy()
  })

  it('badge does not expose status as a bare a11y node (regression — asymmetric case)', () => {
    // FeaturedSlide places the badge OUTSIDE the cover link, so the cover
    // link's aria-label can't cover it the way it does in BookCard. The
    // badge itself must be aria-hidden or it announces twice / out of order.
    const { container } = wrap(
      <FeaturedSlide item={makeItem({ status: 'on_order' })} color="bg-lsc-rose" eager={false} />,
    )
    const badge = Array.from(container.querySelectorAll('*')).find(
      (el) => el.children.length === 0 && el.textContent === 'On order',
    )
    expect(badge).toBeTruthy()
    expect(badge!.closest('[aria-hidden="true"]')).not.toBeNull()
  })

  it('swaps View Details for Place hold when the item is available', () => {
    wrap(<FeaturedSlide item={makeItem({ status: 'available', item_type: 'book' as CatalogItem['item_type'] })} color="bg-lsc-rose" eager={false} />)
    expect(screen.getByText('Place hold')).toBeTruthy()
    // Old generic CTA shouldn't appear when a specific one is chosen.
    expect(screen.queryByText('View Details')).toBeNull()
  })

  it('falls back to View Details when no primary action applies', () => {
    wrap(<FeaturedSlide item={makeItem({ status: 'withdrawn' })} color="bg-lsc-rose" eager={false} />)
    expect(screen.getByText('View Details')).toBeTruthy()
  })
})

// ============================================================================
// SidebarItem (sidebar staff-pick)
// ============================================================================

describe('SidebarItem', () => {
  it('renders status badge when status is provided by the API', () => {
    wrap(
      <SidebarItem
        item={{ id: 1, title: 'X', author: null, cover_url: null, item_type: 'book', status: 'checked_out' }}
      />,
    )
    expect(screen.getByTestId('status-badge').getAttribute('data-status')).toBe('checkedOut')
  })

  it('omits the badge entirely when status is unknown (no broken-UI signal)', () => {
    wrap(<SidebarItem item={{ id: 1, title: 'X', author: null, cover_url: null, item_type: 'book' }} />)
    expect(screen.queryByTestId('status-badge')).toBeNull()
  })

  it('aria-label still composes correctly when status is known', () => {
    wrap(
      <SidebarItem
        item={{ id: 1, title: 'X', author: null, cover_url: null, item_type: 'book', status: 'available' }}
      />,
    )
    expect(screen.getByRole('link', { name: 'X, book, Available' })).toBeTruthy()
  })

  it('aria-label omits status segment when unknown (no trailing comma)', () => {
    wrap(<SidebarItem item={{ id: 1, title: 'X', author: null, cover_url: null, item_type: 'book' }} />)
    expect(screen.getByRole('link', { name: 'X, book' })).toBeTruthy()
  })
})

// ============================================================================
// Smoke check: badge variants don't drop classes
// ============================================================================

describe('StatusBadge classes', () => {
  it('available badge uses the forest accent (visual signal preserved)', () => {
    wrap(<BookCard item={makeItem({ status: 'available' })} />)
    // forest-800, not forest-600: forest-600 (3.52:1) and forest-700 (4.37:1)
    // both fail WCAG 1.4.3 for white text at this badge's text-xs size.
    expect(screen.getByTestId('status-badge').className).toContain('bg-forest-800')
  })

  it('checked-out uses muted earth palette, not forest (informative not alarming)', () => {
    wrap(<BookCard item={makeItem({ status: 'checked_out' })} />)
    const badge = screen.getByTestId('status-badge')
    expect(badge.className).not.toContain('bg-forest-800')
    expect(badge.className).toMatch(/bg-earth-/)
  })
})
