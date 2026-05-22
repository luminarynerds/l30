/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

// FormatTabs imports standalone `t` from '@/i18n'; Button uses useTranslation hook.
// Factories must be self-contained (vi.mock is hoisted; no outer-scope refs allowed).
vi.mock('@/i18n', () => ({
  t: (key: string) => key,
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock('@/i18n/I18nContext', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

import { FormatTabs } from '../FormatTabs'
import type { CatalogItem } from '@/api/api'
import type { FormatVariant } from '../../hooks/useRelatedFormats'
import type { HoldPositionInfo } from '../../hooks/useHoldPosition'

const noHold: HoldPositionInfo = {
  hasHold: false, position: 0, totalAhead: 0, estimatedReadyDate: null, holdStatus: null,
}

function makeFormat(status: string): FormatVariant {
  return {
    id: 1,
    label: 'Hardcover',
    item_type: 'book',
    status,
    isCurrent: true,
    location: 'Main St',
    is_large_print: false,
    page_count: 300,
    runtime_minutes: null,
  } as unknown as FormatVariant
}

function renderTabs(status: string) {
  const item = { id: 1, title: 'Test Title', status } as unknown as CatalogItem
  render(
    <MemoryRouter>
      <FormatTabs
        currentItem={item}
        formats={[makeFormat(status)]}
        holdPosition={noHold}
        onPlaceHold={() => {}}
        onBorrowEbook={() => {}}
        onOpenWayfinding={() => {}}
        reduceMotion
        isLoggedIn
      />
    </MemoryRouter>,
  )
}

describe('FormatTabs hold wording', () => {
  it('shows an on-shelf badge and helper line for an available item', () => {
    renderTabs('available')
    expect(screen.getByText('On the shelf now')).toBeInTheDocument()
    expect(screen.getByText(/on the shelf .* set it aside for you/i)).toBeInTheDocument()
  })

  it('uses a single "Place a hold" button for a checked-out item', () => {
    renderTabs('checked_out')
    expect(screen.getByRole('button', { name: /place a hold/i })).toBeInTheDocument()
    expect(screen.getByText(/email you when it's back/i)).toBeInTheDocument()
  })

  it('shows a reserved badge and helper line for an on-hold item', () => {
    renderTabs('on_hold')
    expect(screen.getByText('On shelf, reserved')).toBeInTheDocument()
    expect(screen.getByText(/next in line/i)).toBeInTheDocument()
  })
})
