/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect } from 'vitest'
import { MENU_CATEGORIES, ROLE_SIDEBAR_ACCESS, isKnownCategoryId } from '../staffSidebarMenu'

describe('staffSidebarMenu — new IA', () => {
  it('has exactly 9 top-level categories in the documented order', () => {
    expect(MENU_CATEGORIES.map(c => c.id)).toEqual([
      'dashboard',
      'front_desk',
      'help',
      'collection',
      'library_life',
      'board',
      'reports_outreach',
      'system',
      'configuration',
    ])
  })

  it('places Help & Training at position 3 (after Dashboard and Front Desk)', () => {
    expect(MENU_CATEGORIES[2]?.id).toBe('help')
    expect(MENU_CATEGORIES[2]?.label).toBe('Help & Training')
  })

  it('uses sub-groups in Collection, Library Life, Reports & Outreach, and Configuration', () => {
    const expectSubGroups = (id: string, expected: string[]) => {
      const cat = MENU_CATEGORIES.find(c => c.id === id)
      expect(cat?.subGroups?.map(sg => sg.label) ?? []).toEqual(expected)
    }
    expectSubGroups('collection', ['Cataloging', 'Inventory', 'Display', 'Analysis'])
    expectSubGroups('library_life', ['Programs', 'People', 'Families', 'Learning', 'Scheduling', 'Services'])
    expectSubGroups('reports_outreach', ['Financial', 'Marketing', 'Insights'])
    expectSubGroups('configuration', ['AI', 'Support', 'Strategic'])
  })

  it('keeps Front Desk, Help, Board, System as flat (no sub-groups)', () => {
    for (const id of ['front_desk', 'help', 'board', 'system']) {
      const cat = MENU_CATEGORIES.find(c => c.id === id)
      expect(cat?.subGroups).toBeUndefined()
      expect(Array.isArray(cat?.items)).toBe(true)
    }
  })

  it('exposes role access keys aligned with the new category IDs', () => {
    expect(ROLE_SIDEBAR_ACCESS.staff).toEqual(
      expect.arrayContaining(['help', 'dashboard', 'front_desk', 'collection', 'library_life', 'reports_outreach'])
    )
    expect(ROLE_SIDEBAR_ACCESS.super_admin).toEqual(
      expect.arrayContaining(['system', 'configuration'])
    )
  })

  it('has no duplicate paths across all categories', () => {
    const paths: string[] = []
    for (const cat of MENU_CATEGORIES) {
      if (cat.items) paths.push(...cat.items.map(i => i.path))
      if (cat.subGroups) for (const sg of cat.subGroups) paths.push(...sg.items.map(i => i.path))
    }
    const dupes = paths.filter((p, i) => paths.indexOf(p) !== i)
    expect(dupes).toEqual([])
  })
})

describe('isKnownCategoryId', () => {
  it('returns true for current category IDs', () => {
    expect(isKnownCategoryId('dashboard')).toBe(true)
    expect(isKnownCategoryId('library_life')).toBe(true)
    expect(isKnownCategoryId('configuration')).toBe(true)
  })

  it('returns false for retired category IDs', () => {
    expect(isKnownCategoryId('library')).toBe(false)
    expect(isKnownCategoryId('volunteers')).toBe(false)
    expect(isKnownCategoryId('admin')).toBe(false)
    expect(isKnownCategoryId('marketing')).toBe(false)
  })
})
