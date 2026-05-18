/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect } from 'vitest'
import { filterMenuItems } from '@/hooks/useStaffSidebarSearch'

const sampleCategories = [
  {
    id: 'front_desk',
    label: 'Front Desk',
    access: ['front_desk'],
    items: [
      { label: 'Circulation', path: '/staff/circulation', icon: () => null },
      { label: 'Patrons', path: '/staff/patrons', icon: () => null },
    ],
  },
  {
    id: 'collection',
    label: 'Collection',
    access: ['collection'],
    subGroups: [
      {
        label: 'Catalog',
        items: [
          { label: 'Cataloging', path: '/staff/cataloging', icon: () => null },
          { label: 'Acquisitions', path: '/staff/acquisition', icon: () => null },
        ],
      },
    ],
  },
]

describe('filterMenuItems', () => {
  it('returns all items when query is empty', () => {
    const result = filterMenuItems(sampleCategories as any, '')
    expect(result).toHaveLength(4)
  })

  it('filters by label substring case-insensitive', () => {
    const result = filterMenuItems(sampleCategories as any, 'cata')
    expect(result).toHaveLength(1)
    expect(result[0]?.label).toBe('Cataloging')
  })

  it('returns empty array when nothing matches', () => {
    const result = filterMenuItems(sampleCategories as any, 'zzznotfound')
    expect(result).toHaveLength(0)
  })

  it('matches across categories and subgroups', () => {
    const result = filterMenuItems(sampleCategories as any, 'a')
    expect(result.length).toBeGreaterThan(1)
    expect(result.map(r => r.label)).toContain('Cataloging')
    expect(result.map(r => r.label)).toContain('Patrons')
  })

  it('includes category label in result for context', () => {
    const result = filterMenuItems(sampleCategories as any, 'circ')
    expect(result[0]).toHaveProperty('categoryLabel', 'Front Desk')
  })
})
