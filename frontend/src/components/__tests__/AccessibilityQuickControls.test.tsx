import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import AccessibilityQuickControls from '../AccessibilityQuickControls'

const mockUpdatePreferences = vi.fn()

vi.mock('../../contexts/PreferencesContext', () => ({
  usePreferences: () => ({
    preferences: {
      font_size: 'medium',
      high_contrast: false,
      dyslexia_font: false,
    },
    updatePreferences: mockUpdatePreferences,
  }),
}))

describe('AccessibilityQuickControls', () => {
  beforeEach(() => {
    mockUpdatePreferences.mockReset()
  })

  it('opens panel and updates font size', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <AccessibilityQuickControls />
      </MemoryRouter>
    )

    await user.click(screen.getByRole('button', { name: /open accessibility quick controls/i }))
    await user.click(screen.getByRole('button', { name: 'A+' }))

    expect(mockUpdatePreferences).toHaveBeenCalledWith({ font_size: 'large' })
  })

  it('toggles high contrast and reset', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <AccessibilityQuickControls />
      </MemoryRouter>
    )

    await user.click(screen.getByRole('button', { name: /open accessibility quick controls/i }))
    await user.click(screen.getByRole('button', { name: /high contrast/i }))
    await user.click(screen.getByRole('button', { name: /reset/i }))

    expect(mockUpdatePreferences).toHaveBeenCalledWith({ high_contrast: true })
    expect(mockUpdatePreferences).toHaveBeenCalledWith({
      font_size: 'medium',
      high_contrast: false,
      dyslexia_font: false,
      reduced_motion: false,
    })
  })

  it('toggles dyslexia-friendly font', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <AccessibilityQuickControls />
      </MemoryRouter>
    )

    await user.click(screen.getByRole('button', { name: /open accessibility quick controls/i }))
    await user.click(screen.getByRole('button', { name: /dyslexia-friendly font/i }))

    expect(mockUpdatePreferences).toHaveBeenCalledWith({ dyslexia_font: true })
  })

  it('closes when escape is pressed', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <AccessibilityQuickControls />
      </MemoryRouter>
    )

    await user.click(screen.getByRole('button', { name: /open accessibility quick controls/i }))
    expect(screen.getByText(/adjust text size and contrast/i)).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'Escape' })

    expect(screen.queryByText(/adjust text size and contrast/i)).not.toBeInTheDocument()
  })
})
