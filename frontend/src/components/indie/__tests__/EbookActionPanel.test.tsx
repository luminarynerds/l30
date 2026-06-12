/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import EbookActionPanel from '../EbookActionPanel'
import type { IndieEbookPublic } from '@/api/indie-catalog-api'

// A logged-in patron (the real getPatronType() is a stub that returns 'anonymous').
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: '667', email: 'demo.patron@l30.org', role: 'PATRON' } }),
}))

// Key-returning translation stub so we can assert on i18n keys.
vi.mock('@/i18n', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

const availableBook = {
  id: 50,
  title: 'Ember and Thorn',
  available_copies: 2,
  total_copies: 3,
  borrow_duration_days: 21,
  catalog_item_id: null,
} as unknown as IndieEbookPublic

function renderPanel() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <EbookActionPanel book={availableBook} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('EbookActionPanel — logged-in patron borrow CTA', () => {
  it('shows a Borrow button (not a sign-in link) for a logged-in patron on an available title', async () => {
    // Regression: getPatronType() returns a hardcoded 'anonymous', which used to
    // resolve every logged-in patron to the anonymous branch and render
    // "Sign in to Borrow" -> /login -> /account, so borrowing was impossible.
    renderPanel()
    const borrowBtn = await screen.findByRole('button', { name: /indieBookDetail\.borrowFor/i })
    expect(borrowBtn).toBeTruthy()
    expect(screen.queryByRole('link', { name: /indieBookDetail\.signInToBorrow/i })).toBeNull()
  })
})
