/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { render, waitFor } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { BrowserRouter } from 'react-router-dom'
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
  return render(
    <BrowserRouter>
      <OnboardingProvider>
        {element}
      </OnboardingProvider>
    </BrowserRouter>
  )
}

describe('PatronWelcomeWizard', () => {
  beforeEach(() => {
    mockNavigate.mockClear()
  })

  it('renders null when not open', () => {
    const { container } = renderWithContext(
      <PatronWelcomeWizard isOpen={false} />
    )
    expect(container.firstChild).toBeNull()
  })

  it('redirects to onboarding page when opened', async () => {
    renderWithContext(
      <PatronWelcomeWizard isOpen={true} />
    )

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/onboarding/welcome', {
        replace: true,
      })
    })
  })

  it('calls onClose callback when redirecting', async () => {
    const onClose = vi.fn()
    renderWithContext(
      <PatronWelcomeWizard isOpen={true} onClose={onClose} />
    )

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled()
    })
  })

  it('respects controlled isOpen prop', async () => {
    const { rerender } = renderWithContext(
      <PatronWelcomeWizard isOpen={false} />
    )

    expect(mockNavigate).not.toHaveBeenCalled()

    rerender(
      <BrowserRouter>
        <OnboardingProvider>
          <PatronWelcomeWizard isOpen={true} />
        </OnboardingProvider>
      </BrowserRouter>
    )

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalled()
    })
  })
})
