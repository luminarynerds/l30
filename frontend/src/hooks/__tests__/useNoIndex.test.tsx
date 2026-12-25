/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { useNoIndex } from '../useNoIndex'
import { setCanonicalHref } from '@/utils/headLinks'

describe('setCanonicalHref', () => {
  beforeEach(() => {
    document.head.innerHTML = ''
  })

  it('creates the canonical link when the page shell has none', () => {
    setCanonicalHref('https://l30.org/events')
    const links = document.querySelectorAll('link[rel="canonical"]')
    expect(links).toHaveLength(1)
    expect(links[0]?.getAttribute('href')).toBe('https://l30.org/events')
  })

  it('updates the existing link instead of adding a second one', () => {
    setCanonicalHref('https://l30.org/a')
    setCanonicalHref('https://l30.org/b')
    const links = document.querySelectorAll('link[rel="canonical"]')
    expect(links).toHaveLength(1)
    expect(links[0]?.getAttribute('href')).toBe('https://l30.org/b')
  })
})

describe('useNoIndex', () => {
  beforeEach(() => {
    document.head.innerHTML = `
      <meta name="robots" content="index, follow" />
      <link rel="canonical" href="https://l30.org/missing" />
    `
  })

  it('marks the page noindex and drops its canonical while mounted', () => {
    renderHook(() => useNoIndex(), { wrapper: MemoryRouter })
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex, follow')
    expect(document.querySelector('link[rel="canonical"]')).toBeNull()
  })

  it('restores robots and the canonical link on unmount', () => {
    const { unmount } = renderHook(() => useNoIndex(), { wrapper: MemoryRouter })
    unmount()
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('index, follow')
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://l30.org/missing')
  })
})
