import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import AboutPage from '@/pages/AboutPage'
import * as bookChallengesApi from '@/api/book-challenges-api'

vi.mock('@/api/book-challenges-api')

const mockStats: bookChallengesApi.BookChallengeStats = {
  total_challenges: 5,
  pending_challenges: 1,
  resolved_this_year: 4,
  outcomes: {
    RETAINED: 4,
    REMOVED: 1,
    RESTRICTED: 0,
  },
  reasons: {
    LGBTQ_CONTENT: 2,
    SEXUAL_CONTENT: 1,
    LANGUAGE: 2,
  },
}

const renderWithRouter = (component: React.ReactElement) => {
  return render(<BrowserRouter>{component}</BrowserRouter>)
}

describe('AboutPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should render the page with main sections', () => {
    vi.mocked(bookChallengesApi.getPublicStats).mockResolvedValue(mockStats)
    renderWithRouter(<AboutPage />)

    expect(screen.getByText(/About the Library/i)).toBeInTheDocument()
    expect(screen.getByText(/Our Story/i)).toBeInTheDocument()
    expect(screen.getByText(/Why We Own Our Digital Collection/i)).toBeInTheDocument()
    expect(screen.getByText(/Why We Built Our Own AI/i)).toBeInTheDocument()
    expect(screen.getByText(/Built for Everyone/i)).toBeInTheDocument()
    expect(screen.getByText(/When Someone Wants a Book Removed/i)).toBeInTheDocument()
    expect(screen.getByText(/Meet the Staff/i)).toBeInTheDocument()
    expect(screen.getByText(/Our Locations/i)).toBeInTheDocument()
  })

  it('should show loading skeleton while fetching stats', () => {
    vi.mocked(bookChallengesApi.getPublicStats).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    )
    renderWithRouter(<AboutPage />)

    expect(screen.getByRole('status', { name: /Loading challenge statistics/i })).toBeInTheDocument()
    expect(screen.getByText(/Loading\.\.\./i)).toBeInTheDocument()
  })

  it('should load and display challenge statistics', async () => {
    vi.mocked(bookChallengesApi.getPublicStats).mockResolvedValue(mockStats)
    renderWithRouter(<AboutPage />)

    await waitFor(() => {
      expect(screen.getByText(/Formal challenges received/i)).toBeInTheDocument()
    })

    expect(screen.getByText('5')).toBeInTheDocument() // total_challenges
    expect(screen.getByText('4')).toBeInTheDocument() // outcomes.RETAINED
    expect(screen.getByText('1')).toBeInTheDocument() // outcomes.REMOVED
  })

  it('should display error message when stats fail to load', async () => {
    const errorMessage = 'Failed to fetch challenge statistics'
    vi.mocked(bookChallengesApi.getPublicStats).mockRejectedValue(new Error(errorMessage))

    renderWithRouter(<AboutPage />)

    await waitFor(() => {
      expect(screen.getByText(/Unable to load statistics/i)).toBeInTheDocument()
    })
  })

  it('should call getPublicStats on mount', async () => {
    vi.mocked(bookChallengesApi.getPublicStats).mockResolvedValue(mockStats)
    renderWithRouter(<AboutPage />)

    await waitFor(() => {
      expect(bookChallengesApi.getPublicStats).toHaveBeenCalledTimes(1)
    })
  })

  it('should handle missing outcome data gracefully', async () => {
    const statsWithMissingOutcomes: bookChallengesApi.BookChallengeStats = {
      total_challenges: 3,
      pending_challenges: 0,
      resolved_this_year: 3,
      outcomes: {},
      reasons: {},
    }

    vi.mocked(bookChallengesApi.getPublicStats).mockResolvedValue(statsWithMissingOutcomes)
    renderWithRouter(<AboutPage />)

    await waitFor(() => {
      const zeros = screen.getAllByText('0')
      expect(zeros.length).toBeGreaterThan(0) // RETAINED and REMOVED should be 0
    })
  })

  it('should render staff members section with all team members', () => {
    vi.mocked(bookChallengesApi.getPublicStats).mockResolvedValue(mockStats)
    renderWithRouter(<AboutPage />)

    const staffNames = ['Marlene', 'Stevie', 'Patricia Williams', 'Sophie Martinez', 'Donna Fay Paquette', 'Twyla Sands', 'Jordan Kim', 'Thel']
    staffNames.forEach((name) => {
      expect(screen.getByText(name)).toBeInTheDocument()
    })
  })

  it('should display all library locations', () => {
    vi.mocked(bookChallengesApi.getPublicStats).mockResolvedValue(mockStats)
    renderWithRouter(<AboutPage />)

    expect(screen.getByText(/Main Branch/i)).toBeInTheDocument()
    expect(screen.getByText(/Elmdale Branch/i)).toBeInTheDocument()
    expect(screen.getByText(/Jamie Chick Community Annex/i)).toBeInTheDocument()
    expect(screen.getByText(/Bookmobile/i)).toBeInTheDocument()
  })

  it('should display timeline events', () => {
    vi.mocked(bookChallengesApi.getPublicStats).mockResolvedValue(mockStats)
    renderWithRouter(<AboutPage />)

    expect(screen.getByText(/1998/i)).toBeInTheDocument()
    expect(screen.getByText(/2010/i)).toBeInTheDocument()
    expect(screen.getByText(/2024/i)).toBeInTheDocument()
  })
})