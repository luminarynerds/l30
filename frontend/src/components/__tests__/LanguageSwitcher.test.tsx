/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { render, fireEvent } from "@testing-library/react"
import { screen, waitFor } from "@testing-library/react"
import { I18nProvider } from '../../i18n/I18nContext'
import LanguageSwitcher from '../LanguageSwitcher'

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {}

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString()
    },
    removeItem: (key: string) => {
      delete store[key]
    },
    clear: () => {
      store = {}
    },
  }
})()

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
})

describe('LanguageSwitcher', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.lang = 'en'
  })

  it('renders language icon button', () => {
    render(
      <I18nProvider>
        <LanguageSwitcher />
      </I18nProvider>
    )
    const button = screen.getByRole('button', { expanded: false })
    expect(button).toBeInTheDocument()
  })

  it('opens language dropdown on button click', async () => {
    render(
      <I18nProvider>
        <LanguageSwitcher />
      </I18nProvider>
    )
    const button = screen.getByRole('button', { expanded: false })
    fireEvent.click(button)

    await waitFor(() => {
      expect(button).toHaveAttribute('aria-expanded', 'true')
    })
  })

  it('displays all language options in dropdown', async () => {
    render(
      <I18nProvider>
        <LanguageSwitcher />
      </I18nProvider>
    )
    const button = screen.getByRole('button', { expanded: false })
    fireEvent.click(button)

    await waitFor(() => {
      // Find the menu items with language names
      const menu = screen.getByRole('menu')
      expect(menu).toBeInTheDocument()

      // Check for native language names in menu items
      const menuItems = screen.getAllByRole('menuitem')
      expect(menuItems.length).toBeGreaterThanOrEqual(3)
    })
  })

  it('changes language to Spanish without page reload', async () => {
    render(
      <I18nProvider>
        <LanguageSwitcher />
      </I18nProvider>
    )

    // Open dropdown
    const button = screen.getByRole('button', { expanded: false })
    fireEvent.click(button)

    // Click Spanish option
    await waitFor(() => {
      const spanishButtons = screen.getAllByText('Español')
      const spanishOption = spanishButtons.find((btn) => btn.closest('[role="menuitem"]'))
      if (spanishOption?.closest('[role="menuitem"]')) {
        fireEvent.click(spanishOption.closest('[role="menuitem"]')!)
      }
    })

    // Verify language was changed (localStorage should be set)
    expect(localStorage.getItem('lsc-language-preference')).toBe('es')

    // Verify document lang was updated
    expect(document.documentElement.lang).toBe('es')
  })

  it('changes language to French without page reload', async () => {
    render(
      <I18nProvider>
        <LanguageSwitcher />
      </I18nProvider>
    )

    // Open dropdown
    const button = screen.getByRole('button', { expanded: false })
    fireEvent.click(button)

    // Click French option
    await waitFor(() => {
      const frenchButtons = screen.getAllByText('Français')
      const frenchOption = frenchButtons.find((btn) => btn.closest('[role="menuitem"]'))
      if (frenchOption?.closest('[role="menuitem"]')) {
        fireEvent.click(frenchOption.closest('[role="menuitem"]')!)
      }
    })

    // Verify language was changed
    expect(localStorage.getItem('lsc-language-preference')).toBe('fr')
    expect(document.documentElement.lang).toBe('fr')
  })

  it('closes dropdown after language selection', async () => {
    render(
      <I18nProvider>
        <LanguageSwitcher />
      </I18nProvider>
    )

    const button = screen.getByRole('button')
    fireEvent.click(button)

    await waitFor(() => {
      expect(button).toHaveAttribute('aria-expanded', 'true')
    })

    // Click a language
    await waitFor(() => {
      const spanishButtons = screen.getAllByText('Español')
      const spanishOption = spanishButtons.find((btn) => btn.closest('[role="menuitem"]'))
      if (spanishOption?.closest('[role="menuitem"]')) {
        fireEvent.click(spanishOption.closest('[role="menuitem"]')!)
      }
    })

    // Verify dropdown closes
    await waitFor(() => {
      expect(button).toHaveAttribute('aria-expanded', 'false')
    })
  })

  it('persists language selection to localStorage', async () => {
    render(
      <I18nProvider>
        <LanguageSwitcher />
      </I18nProvider>
    )

    const button = screen.getByRole('button')
    fireEvent.click(button)

    await waitFor(() => {
      const spanishButtons = screen.getAllByText('Español')
      const spanishOption = spanishButtons.find((btn) => btn.closest('[role="menuitem"]'))
      if (spanishOption?.closest('[role="menuitem"]')) {
        fireEvent.click(spanishOption.closest('[role="menuitem"]')!)
      }
    })

    // Verify localStorage was updated
    expect(localStorage.getItem('lsc-language-preference')).toBe('es')
  })

  it('does not reload page when changing language', async () => {
    // This test verifies that setLanguage is called (which doesn't reload)
    // instead of window.location.reload()
    render(
      <I18nProvider>
        <LanguageSwitcher />
      </I18nProvider>
    )

    const button = screen.getByRole('button')
    fireEvent.click(button)

    await waitFor(() => {
      const spanishButtons = screen.getAllByText('Español')
      const spanishOption = spanishButtons.find((btn) => btn.closest('[role="menuitem"]'))
      if (spanishOption?.closest('[role="menuitem"]')) {
        fireEvent.click(spanishOption.closest('[role="menuitem"]')!)
      }
    })

    // If language changed without reload, this should succeed
    // (page reload would clear everything and cause test to fail)
    expect(localStorage.getItem('lsc-language-preference')).toBe('es')
    expect(document.documentElement.lang).toBe('es')
  })

  it('closes dropdown when pressing Escape', async () => {
    render(
      <I18nProvider>
        <LanguageSwitcher />
      </I18nProvider>
    )

    const button = screen.getByRole('button')
    fireEvent.click(button)

    await waitFor(() => {
      expect(button).toHaveAttribute('aria-expanded', 'true')
    })

    fireEvent.keyDown(document, { key: 'Escape' })

    await waitFor(() => {
      expect(button).toHaveAttribute('aria-expanded', 'false')
    })
  })
})
