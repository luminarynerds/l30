/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { screen } from '@testing-library/react'
import { vi } from 'vitest'

vi.mock('@/contexts/OrganizationFeaturesContext', async () => {
  const actual = await vi.importActual<Record<string, unknown>>('@/contexts/OrganizationFeaturesContext')
  return {
    ...actual,
    useOrganizationFeatures: () => ({ isFeatureEnabled: () => true }),
  }
})

vi.mock('@/api/knowledge-base-api', async () => {
  const actual = await vi.importActual<Record<string, unknown>>('@/api/knowledge-base-api')
  return {
    ...actual,
    getKnowledgeBaseCategoryCounts: vi.fn().mockResolvedValue({
      categories: { 'Borrowing & Returns': 5, 'Digital Resources': 2, 'Reading Programs': 1 },
      types: { faq: 4, guide: 3, 'read-alike': 1 },
    }),
    getKnowledgeBaseEntries: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    getKnowledgeBaseEntry: vi.fn().mockResolvedValue(null),
    getFAQs: vi.fn().mockResolvedValue([]),
    getReadAlikes: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    markEntryHelpful: vi.fn().mockResolvedValue(undefined),
  }
})

import { render } from '@/__tests__/utils/test-utils'
import KnowledgeBasePage from '@/pages/KnowledgeBasePage'

describe('KnowledgeBasePage filters (phase 1)', () => {
  it('omits categories with zero articles from the dropdown', async () => {
    render(<KnowledgeBasePage />)
    const selects = await screen.findAllByRole('combobox')
    const catSelect = selects[0] as HTMLSelectElement
    await screen.findByRole('option', { name: /Borrowing & Returns|knowledgeBase\.category\.borrowingReturns/i })
    const options = Array.from(catSelect.querySelectorAll('option')).map(o => o.value)
    expect(options).toContain('Borrowing & Returns')
    expect(options).toContain('Digital Resources')
    expect(options).toContain('Reading Programs')
    expect(options).not.toContain('AI Tools')
    expect(options).not.toContain('Indie Catalog')
    expect(options).not.toContain('Account & Membership')
  })

  it('omits types with zero articles from the type dropdown', async () => {
    render(<KnowledgeBasePage />)
    const selects = await screen.findAllByRole('combobox')
    const typeSelect = selects[1] as HTMLSelectElement
    await screen.findByRole('option', { name: /Borrowing & Returns|knowledgeBase\.category\.borrowingReturns/i })
    const options = Array.from(typeSelect.querySelectorAll('option')).map(o => o.value)
    expect(options).toContain('faq')
    expect(options).toContain('guide')
    expect(options).toContain('read-alike')
    expect(options).not.toContain('policy')
    expect(options).not.toContain('how-to')
  })
})
