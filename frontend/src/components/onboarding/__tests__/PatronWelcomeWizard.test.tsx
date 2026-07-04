/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import PatronWelcomeWizard from '../PatronWelcomeWizard'
import { OnboardingProvider } from '../../../contexts/OnboardingContext'

// Mock react-router-dom
const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

const renderWithContext = (element: React.ReactElement) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <OnboardingProvider>
          {element}
        </OnboardingProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

describe('PatronWelcomeWizard', () => {
  beforeEach(() => {
    mockNavigate.mockClear()
    localStorage.clear()
  })

  it('renders null when not open', () => {
    const { container } = renderWithContext(
      <PatronWelcomeWizard isOpen={false} />
    )
    expect(container.firstChild).toBeNull()
  })

  it('renders the first wizard step as a dialog when opened', async () => {
    renderWithContext(
      <PatronWelcomeWizard isOpen={true} />
    )

    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByText('Welcome to the Library!')).toBeInTheDocument()
    expect(screen.getByText('1 of 5')).toBeInTheDocument()
  })

  it('calls onClose when the user skips the tour', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    renderWithContext(
      <PatronWelcomeWizard isOpen={true} onClose={onClose} />
    )

    await screen.findByRole('dialog')
    await user.click(screen.getByRole('button', { name: /skip tour/i }))

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled()
    })
  })

  it('calls navigate and onClose when an in-step action is used', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    renderWithContext(
      <PatronWelcomeWizard isOpen={true} onClose={onClose} />
    )

    await screen.findByRole('dialog')
    // Advance from the welcome step to the catalog step, which has an action.
    await user.click(screen.getByRole('button', { name: /^next$/i }))
    await user.click(screen.getByRole('button', { name: /search the catalog/i }))

    expect(mockNavigate).toHaveBeenCalledWith('/catalog')
    expect(onClose).toHaveBeenCalled()
  })

  it('respects controlled isOpen prop', async () => {
    const { rerender } = renderWithContext(
      <PatronWelcomeWizard isOpen={false} />
    )

    expect(screen.queryByRole('dialog')).toBeNull()

    rerender(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <BrowserRouter>
          <OnboardingProvider>
            <PatronWelcomeWizard isOpen={true} />
          </OnboardingProvider>
        </BrowserRouter>
      </QueryClientProvider>
    )

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument()
    })
  })
})
