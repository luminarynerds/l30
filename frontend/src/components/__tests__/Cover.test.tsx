/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Cover } from '../Cover'

describe('Cover', () => {
  it('renders an <img> with srcset/sizes when hasCover=true', () => {
    render(<Cover itemId={42} title="Wingspan" itemType="game" hasCover={true} size="grid" />)
    const img = document.querySelector('img') as HTMLImageElement
    expect(img).toBeTruthy()
    expect(img).toBeTruthy()
    expect(img.getAttribute('src')).toBe('/api/v1/images/cover/42?w=400')
    expect(img.getAttribute('srcset')).toContain('/api/v1/images/cover/42?w=200 200w')
    expect(img.getAttribute('srcset')).toContain('/api/v1/images/cover/42?w=400 400w')
    expect(img.getAttribute('srcset')).toContain('/api/v1/images/cover/42?w=600 600w')
    expect(img.getAttribute('sizes')).toBeTruthy()
    expect(img.getAttribute('loading')).toBe('lazy')
    expect(img.getAttribute('decoding')).toBe('async')
  })

  it('honors loading=eager + fetchPriority=high for above-fold tiles', () => {
    render(
      <Cover
        itemId={1}
        title="LCP"
        itemType="book"
        hasCover={true}
        size="carousel"
        loading="eager"
        fetchPriority="high"
      />,
    )
    const img = document.querySelector('img') as HTMLImageElement
    expect(img).toBeTruthy()
    expect(img.getAttribute('loading')).toBe('eager')
    expect(img.getAttribute('fetchpriority')).toBe('high')
  })

  it('uses sidebar src width 200 for the small tile', () => {
    render(<Cover itemId={7} title="X" itemType="book" hasCover={true} size="sidebar" />)
    const img = document.querySelector('img') as HTMLImageElement
    expect(img).toBeTruthy()
    expect(img.getAttribute('src')).toBe('/api/v1/images/cover/7?w=200')
  })

  it('renders a typographic tile (no <img>) when hasCover=false', () => {
    render(<Cover itemId={9} title="No Cover" itemType="ebook" hasCover={false} size="grid" />)
    expect(document.querySelector('img')).toBeNull()
    // SVG glyph from lucide present as the tile body
    expect(document.querySelector('svg')).toBeTruthy()
  })

  it('typographic tile reserves the same aspect slot as a real cover', () => {
    const { container } = render(
      <Cover itemId={9} title="No Cover" itemType="boardgame" hasCover={false} size="grid" />,
    )
    const tile = container.firstChild as HTMLElement
    expect(tile.className).toMatch(/aspect-\[2\/3\]/)
  })
})
