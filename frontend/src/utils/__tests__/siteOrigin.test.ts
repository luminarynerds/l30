/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect } from 'vitest'
import { siteOrigin } from '../siteOrigin'

describe('siteOrigin', () => {
  it('adds https to a bare domain', () => {
    expect(siteOrigin('l30.org')).toBe('https://l30.org')
  })

  it('keeps an explicit scheme', () => {
    expect(siteOrigin('https://l30.org')).toBe('https://l30.org')
    expect(siteOrigin('http://localhost:5173')).toBe('http://localhost:5173')
  })

  it('drops trailing slashes and whitespace', () => {
    expect(siteOrigin(' https://l30.org/ ')).toBe('https://l30.org')
  })

  it('falls back to the page origin when no domain is set', () => {
    expect(siteOrigin('')).toBe(window.location.origin)
    expect(siteOrigin(undefined)).toBe(window.location.origin)
  })
})
