/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import IndieDiscoverPage from '../IndieDiscoverPage'

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: null }),
}))

vi.mock('@/contexts/BrandingContext', () => ({
  useBranding: () => ({ library_name: 'Test Library' }),
}))

vi.mock('@/api/indie-catalog-api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/indie-catalog-api')>()
  return {
    ...actual,
    getDiscoveryPage: vi.fn().mockResolvedValue({
      featured: [],
      trending: [],
      new_arrivals: [],
      staff_picks: [],
      popular_genres: [],
      total_books: 3,
      total_authors: 2,
    }),
    getCollectionList: vi.fn().mockResolvedValue([]),
  }
})

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <IndieDiscoverPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('IndieDiscoverPage', () => {
  it('says the author sign-up link goes to MetisLib and links there directly', async () => {
    renderPage()
    const link = await screen.findByRole('link', { name: 'Become an Author on MetisLib' })
    expect(link).toHaveAttribute('href', 'https://metislib.org/author/register')
    expect(link).not.toHaveAttribute('target')
  })
})
