/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CatalogDyslexiaToggle } from '../CatalogDyslexiaToggle'

vi.mock('@/i18n/I18nContext', () => ({
  useTranslation: () => ({
    t: (key: string, paramsOrFallback?: Record<string, unknown> | string) => {
      const map: Record<string, string> = {
        'catalog.dyslexiaMode.toggle': 'Dyslexia-friendly text',
        'catalog.dyslexiaMode.announceOn': 'Dyslexia-friendly text on',
        'catalog.dyslexiaMode.announceOff': 'Dyslexia-friendly text off',
      }
      const v = map[key]
      if (v == null) {
        if (typeof paramsOrFallback === 'string') return paramsOrFallback
        return key
      }
      return v
    },
  }),
}))

const STORAGE_KEY = 'catalog-dyslexia-mode'

// Global setup.ts stubs window.localStorage with vi.fn() noops.
// Override with an in-memory map for these tests so persist/restore can be verified.
function installInMemoryStorage(initial: Record<string, string> = {}) {
  const store: Record<string, string> = { ...initial }
  const mock = {
    getItem: vi.fn((k: string) => (k in store ? store[k] : null)),
    setItem: vi.fn((k: string, v: string) => { store[k] = String(v) }),
    removeItem: vi.fn((k: string) => { delete store[k] }),
    clear: vi.fn(() => { for (const k of Object.keys(store)) delete store[k] }),
  }
  Object.defineProperty(window, 'localStorage', { value: mock, configurable: true })
  return mock
}

describe('CatalogDyslexiaToggle', () => {
  beforeEach(() => {
    installInMemoryStorage()
    document.documentElement.removeAttribute('data-dyslexia-mode')
  })

  afterEach(() => {
    document.documentElement.removeAttribute('data-dyslexia-mode')
  })

  it('renders with default off state (aria-pressed=false)', () => {
    render(<CatalogDyslexiaToggle />)
    const btn = screen.getByRole('button', { name: /Dyslexia-friendly text/i })
    expect(btn).toHaveAttribute('aria-pressed', 'false')
  })

  it('toggling on sets aria-pressed=true', () => {
    render(<CatalogDyslexiaToggle />)
    const btn = screen.getByRole('button', { name: /Dyslexia-friendly text/i })
    fireEvent.click(btn)
    expect(btn).toHaveAttribute('aria-pressed', 'true')
  })

  it('toggling on persists to localStorage', () => {
    render(<CatalogDyslexiaToggle />)
    fireEvent.click(screen.getByRole('button', { name: /Dyslexia-friendly text/i }))
    expect(localStorage.getItem(STORAGE_KEY)).toBe('true')
  })

  it('initial state restored from localStorage', () => {
    installInMemoryStorage({ [STORAGE_KEY]: 'true' })
    render(<CatalogDyslexiaToggle />)
    expect(screen.getByRole('button', { name: /Dyslexia-friendly text/i })).toHaveAttribute('aria-pressed', 'true')
  })

  it('sets data-dyslexia-mode attribute on documentElement when on', () => {
    render(<CatalogDyslexiaToggle />)
    fireEvent.click(screen.getByRole('button', { name: /Dyslexia-friendly text/i }))
    expect(document.documentElement.getAttribute('data-dyslexia-mode')).toBe('on')
  })

  it('announces state change via sr-only live region', () => {
    render(<CatalogDyslexiaToggle />)
    expect(screen.getByText(/Dyslexia-friendly text off/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Dyslexia-friendly text/i }))
    expect(screen.getByText(/Dyslexia-friendly text on/i)).toBeInTheDocument()
  })
})
