/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Locks the hero "Browse Banned Books in Our Catalog" CTA, the ALA
 * Frequently-Challenged outbound link, the per-challenge-story "View in
 * Catalog" deep-link (rendered only when catalog_item_id is non-null), and
 * the Banned Books Week signup CTA. These selling-to-checkout entry points
 * are the conversion path the audit (E2) flagged as missing.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import type { ReactNode } from 'react'

// ---- Mocks --------------------------------------------------------------

vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('../../i18n/I18nContext', () => ({
  useTranslation: () => ({
    t: (_key: string, fallback?: string | Record<string, unknown>) => typeof fallback === 'string' ? fallback : _key,
  }),
}))

const { getPublicChallengesMock, getPublicStatsMock, getResourcesMock, submitMock } = vi.hoisted(() => ({
  getPublicChallengesMock: vi.fn(),
  getPublicStatsMock: vi.fn(),
  getResourcesMock: vi.fn(),
  submitMock: vi.fn(),
}))

const { CHALLENGE_OUTCOME_LABELS, CHALLENGE_REASON_LABELS } = vi.hoisted(() => ({
  CHALLENGE_OUTCOME_LABELS: {
    retained: 'Retained',
    retained_with_changes: 'Retained with changes',
    removed: 'Removed',
    restricted: 'Restricted',
    withdrawn: 'Withdrawn',
    pending: 'Pending',
  },
  CHALLENGE_REASON_LABELS: {
    other: 'Other',
    sexual_content: 'Sexual content',
  },
}))

vi.mock('../../api/api', () => ({
  getPublicChallenges: getPublicChallengesMock,
  getPublicStats: getPublicStatsMock,
  getIntellectualFreedomResources: getResourcesMock,
  submitReconsiderationRequest: submitMock,
  CHALLENGE_OUTCOME_LABELS,
  CHALLENGE_REASON_LABELS,
}))

// TransparencyLog (rendered by BannedBooksPage) imports getPublicChallenges/
// getPublicStats directly from the domain module rather than through the
// '../../api/api' barrel above -- mock that path too, or TransparencyLog's
// queries hit the real (server-less) implementation and it renders its own
// error state instead of the story list.
vi.mock('../../api/domains/content/book-challenges-api', () => ({
  getPublicChallenges: getPublicChallengesMock,
  getPublicStats: getPublicStatsMock,
  CHALLENGE_OUTCOME_LABELS,
  CHALLENGE_REASON_LABELS,
}))

// ---- Fixtures -----------------------------------------------------------

import BannedBooksPage from '../BannedBooksPage'

function makeChallenge(overrides: Partial<{ id: number; catalog_item_id: number | null }> = {}) {
  return {
    id: 1,
    catalog_item_id: null,
    public_title: 'Test Challenge',
    title: 'Test Challenge',
    author: 'Test Author',
    primary_reason: 'other',
    outcome: 'retained',
    public_summary: null,
    lessons_learned: null,
    date_received: '2026-01-01',
    date_resolved: null,
    ...overrides,
  }
}

function wrap(ui: ReactNode): JSX.Element {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return (
    <MemoryRouter>
      <QueryClientProvider client={client}>{ui}</QueryClientProvider>
    </MemoryRouter>
  )
}

// ---- Tests --------------------------------------------------------------

describe('BannedBooksPage E2 CTA wiring', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Default: no challenges, no stats, no resources -- isolates the
    // catalog-CTA + BBW assertions from the data-driven sections.
    getPublicChallengesMock.mockResolvedValue([])
    getPublicStatsMock.mockResolvedValue(null)
    getResourcesMock.mockResolvedValue([])
  })

  it('renders the hero "Browse Banned Books in Our Catalog" deep-link', () => {
    render(wrap(<BannedBooksPage />))
    const link = screen.getByRole('link', { name: /Browse Banned Books in Our Catalog/i })
    expect(link).toBeTruthy()
    // Single-select sidebar; URL deep-link via ?subject= (see
    // [[feedback_l30_sidebar_filters_single_select]]).
    expect(link.getAttribute('href')).toBe('/catalog?subject=banned+books')
  })

  it('renders the ALA frequently-challenged outbound link with safe target attrs', () => {
    render(wrap(<BannedBooksPage />))
    const link = screen.getByRole('link', { name: /View Frequently Challenged Books \(ALA\)/i })
    expect(link).toBeTruthy()
    expect(link.getAttribute('href')).toBe(
      'https://www.ala.org/advocacy/bbooks/frequentlychallengedbooks',
    )
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  })

  it('renders the Banned Books Week signup CTA (link variant)', () => {
    render(wrap(<BannedBooksPage />))
    // The hero "Sign Up for Banned Books Week" jumps to the section anchor;
    // the section itself renders the "Join Banned Books Week" link to
    // /programs (closest existing program-signup route, no auth required to
    // browse). Asserting the section CTA is sufficient.
    const joinLink = screen.getByRole('link', { name: /Join Banned Books Week/i })
    expect(joinLink).toBeTruthy()
    expect(joinLink.getAttribute('href')).toBe('/programs?q=banned+books+week')
  })

  it('renders "View in Catalog" link on challenge stories when catalog_item_id is set', async () => {
    // getPublicChallenges({query}) -- the shape TransparencyLog (which now
    // renders the story list, see BannedBooksPage.tsx) calls it with --
    // resolves the paginated BookChallengePublicListResponse, not a bare
    // array. See [[project_l30_walkthrough_fixes... TransparencyLog extraction]].
    //
    // REGRESSION (not stale-test): commit fe98b65a3 added this "View in
    // Catalog" Link (BannedBooksPage.tsx:~440, inline story rendering at the
    // time). Commit 494fb1b6c extracted that story-list rendering into the
    // new shared src/components/banned-books/TransparencyLog.tsx (now used by
    // BannedBooksPage) but dropped the catalog_item_id Link entirely — verify
    // with `git show 494fb1b6c^:frontend/src/pages/BannedBooksPage.tsx | grep
    // "View in Catalog"` (present before) vs `git show 494fb1b6c:...` (gone).
    // TransparencyLog.tsx's current story <article> (around line 226-273)
    // has no catalog_item_id branch at all. Left failing per policy; needs a
    // real fix re-adding the Link to TransparencyLog.tsx, not a test workaround.
    getPublicChallengesMock.mockResolvedValue({
      items: [makeChallenge({ id: 7, catalog_item_id: 42 })],
      total: 1,
      page: 1,
      per_page: 10,
      pages: 1,
    })
    render(wrap(<BannedBooksPage />))
    const viewLink = await screen.findByRole('link', { name: /View in Catalog/i })
    expect(viewLink.getAttribute('href')).toBe('/catalog/42')
  })

  it('hides "View in Catalog" link when catalog_item_id is null', async () => {
    getPublicChallengesMock.mockResolvedValue({
      items: [makeChallenge({ id: 8, catalog_item_id: null })],
      total: 1,
      page: 1,
      per_page: 10,
      pages: 1,
    })
    render(wrap(<BannedBooksPage />))
    // Wait for the story card to render at all.
    await screen.findByText(/Test Challenge/i)
    expect(screen.queryByRole('link', { name: /View in Catalog/i })).toBeNull()
  })
})
