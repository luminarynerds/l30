import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: () => {} }))
vi.mock('@/i18n/I18nContext', () => ({ useTranslation: () => ({ t: (k: string, f?: string) => f ?? k }) }))
vi.mock('@/api/releases-api', () => ({
  getFeaturedUpcoming: vi.fn(async () => ({
    items: [{ tracker_book_id: 'a', title: 'Villa Coco', author_name: 'Greer', source: 'libraryreads',
              source_url: 'https://libraryreads.org', blurb_credit: 'Mara, Champaign PL', release_date: '2099-06-15',
              is_date_exact: true, library_status: 'new' }],
    total: 1, page: 1, per_page: 24 })),
}))
import ComingSoonPage from '../ComingSoonPage'

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}><ComingSoonPage /></QueryClientProvider>)
}

describe('ComingSoonPage', () => {
  it('renders titles with LibraryReads link-back + nominator credit', async () => {
    renderPage()
    expect(await screen.findByText('Villa Coco')).toBeInTheDocument()
    const link = await screen.findByRole('link', { name: /libraryreads/i })
    expect(link).toHaveAttribute('href', 'https://libraryreads.org')
    expect(screen.getByText(/Mara, Champaign PL/)).toBeInTheDocument()
  })
})
