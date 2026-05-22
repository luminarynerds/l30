/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, within } from '../utils/test-utils'
import TechSupportPage from '@/pages/TechSupportPage'
import * as techSupportApi from '@/api/tech-support-api'

vi.mock('@/api/tech-support-api')

const mockHelpOptions: techSupportApi.TechHelpOption[] = [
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
    phone: '555-1234',
  },
]

const mockFacilities: techSupportApi.TechFacilitySection[] = [
  {
    kind: 'computer_lab',
    facilities: [
      { id: 1, label: 'Computers', value: '12 available' },
      { id: 2, label: 'B&W printing', value: '$0.10/page' },
    ],
  },
  {
    kind: 'printer',
    facilities: [
      { id: 3, label: 'Main Floor Computer Lab', value: 'B&W + color' },
      { id: 4, label: 'Second Floor Reference', value: 'B&W only' },
    ],
  },
]

const mockClasses: techSupportApi.TechClass[] = [
  {
    title: 'Intro to Email',
    date: 'Jun 1',
    time: '10am',
    location: 'Lab',
    level: 'Beginner',
    description: 'Email basics.',
  },
  {
    title: 'Smartphone Safety',
    date: 'Jun 8',
    time: '2pm',
    location: 'Lab',
    level: 'Beginner',
    description: 'Stay safe online.',
  },
]

const mockQuickAccess: techSupportApi.QuickAccessSection[] = [
  {
    title: 'Internet & WiFi',
    links: [{ name: 'Example ISP', url: 'https://example.com' }],
  },
]

const mockResources: techSupportApi.TechResource[] = []

describe('TechSupportPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(techSupportApi.getTechHelpOptions).mockResolvedValue(mockHelpOptions)
    vi.mocked(techSupportApi.getTechFacilities).mockResolvedValue(mockFacilities)
    vi.mocked(techSupportApi.getUpcomingClasses).mockResolvedValue(mockClasses)
    vi.mocked(techSupportApi.getQuickAccessSections).mockResolvedValue(mockQuickAccess)
    vi.mocked(techSupportApi.getTechResources).mockResolvedValue(mockResources)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('does not render a tablist (3-tab structure is gone)', async () => {
    render(<TechSupportPage />)
    await waitFor(() => {
      expect(screen.getByTestId('tech-triage-tiles')).toBeInTheDocument()
    })
    expect(screen.queryByRole('tablist')).toBeNull()
  })

  it('renders 4 triage tiles linking to the correct guide paths', async () => {
    render(<TechSupportPage />)
    const tiles = await screen.findByTestId('tech-triage-tiles')
    const links = within(tiles).getAllByRole('link')
    expect(links).toHaveLength(4)
    const hrefs = links.map((a) => a.getAttribute('href'))
    expect(hrefs).toEqual([
      '/guides/password-reset',
      '/guides/library-card',
      '/guides/check-print-jobs',
      '/guides/wifi-troubleshooting',
    ])
  })

  it('renders Talk-to-a-person block above Classes and Facilities (positional check)', async () => {
    render(<TechSupportPage />)
    await waitFor(() => {
      expect(screen.getByTestId('tech-talk-to-a-person')).toBeInTheDocument()
    })

    const talkBlock = screen.getByTestId('tech-talk-to-a-person')
    const facilities = screen.getByTestId('tech-facilities')
    const classesHeading = screen.getByRole('heading', { name: /Tech Classes & Workshops/i })

    // DOCUMENT_POSITION_FOLLOWING = 4 — talkBlock comes before facilities and classes
    expect(talkBlock.compareDocumentPosition(facilities) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(talkBlock.compareDocumentPosition(classesHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('renders Facilities section from API mock', async () => {
    render(<TechSupportPage />)
    await waitFor(() => {
      expect(screen.getByTestId('tech-facilities')).toBeInTheDocument()
    })
    const facilities = screen.getByTestId('tech-facilities')
    expect(within(facilities).getByText(/Public Computer Lab/i)).toBeInTheDocument()
    expect(within(facilities).getByText(/Printer Locations/i)).toBeInTheDocument()
    expect(within(facilities).getByText(/12 available/)).toBeInTheDocument()
    expect(within(facilities).getByText(/Main Floor Computer Lab/i)).toBeInTheDocument()
  })

  it('demotes Classes to a single link to /events (no Register buttons)', async () => {
    render(<TechSupportPage />)
    await waitFor(() => {
      expect(screen.getByTestId('tech-classes-see-all')).toBeInTheDocument()
    })
    const seeAll = screen.getByTestId('tech-classes-see-all')
    expect(seeAll).toHaveAttribute('href', '/events')

    // No "Register" CTA buttons under the classes section
    expect(screen.queryByRole('link', { name: /^Register$/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Register$/i })).toBeNull()
  })

  it('uses plain-language hero copy (no "Tech Support Center")', async () => {
    render(<TechSupportPage />)
    await waitFor(() => {
      expect(screen.getByTestId('tech-triage-tiles')).toBeInTheDocument()
    })
    // Old title is gone
    expect(screen.queryByText(/Tech Support Center/i)).toBeNull()
  })
})
