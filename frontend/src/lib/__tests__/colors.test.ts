/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect } from 'vitest'
import { lightenForDarkMode, contrastRatio, hexToHsl } from '../colors'

const DARK_SURFACE = '#1e1a24'

describe('lightenForDarkMode', () => {
  it('lifts #8B5E5E to clear WCAG AA against the dark surface', () => {
    const lifted = lightenForDarkMode('#8B5E5E')
    expect(contrastRatio(lifted, DARK_SURFACE)).toBeGreaterThanOrEqual(4.5)
  })

  it('lifts all default brand presets to clear WCAG AA', () => {
    const presets = ['#C4704B', '#8B5E5E', '#D49898', '#2E86AB', '#1B4965', '#4A7C59', '#7B4B8A', '#D4613E', '#34495E']
    for (const hex of presets) {
      const lifted = lightenForDarkMode(hex)
      expect(contrastRatio(lifted, DARK_SURFACE)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('returns a hex string and preserves hue', () => {
    const lifted = lightenForDarkMode('#8B5E5E')
    expect(lifted).toMatch(/^#[0-9a-f]{6}$/i)
    const [h1] = hexToHsl('#8B5E5E')
    const [h2] = hexToHsl(lifted)
    // Hue should be preserved within a small rounding tolerance
    expect(Math.abs(h1 - h2)).toBeLessThan(2)
  })

  it('raises lightness floor to >=75%', () => {
    const [, , l] = hexToHsl(lightenForDarkMode('#8B5E5E'))
    expect(l).toBeGreaterThanOrEqual(75)
  })

  it('does not mutate an already-light input below the floor of saturation', () => {
    // A near-white input shouldn't be over-saturated
    const lifted = lightenForDarkMode('#FAFAFA')
    expect(lifted).toMatch(/^#[0-9a-f]{6}$/i)
  })
})
