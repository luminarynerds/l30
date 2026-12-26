/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect } from 'vitest'
import { LIMITS } from '../types'
import { blankWorksheet, parseSavedWorksheet, serializeWorksheet } from '../worksheet'

describe('saved worksheets', () => {
  it('reads back exactly what was saved', () => {
    const w = blankWorksheet()
    w.requirement.name = 'Materials review rule'
    w.services = [{ id: 'a', name: 'Programs', hours: { value: 20, basis: 'records' }, moved: { value: 3, basis: 'estimate' }, movedBySpread: false, picked: true }]
    expect(parseSavedWorksheet(serializeWorksheet(w))).toEqual(w)
  })

  it('returns null for nothing, damaged text, or another version', () => {
    for (const raw of [null, '', '{', 'null', '[]', '7', '{"version":0}', '{"version":2}']) {
      expect(parseSavedWorksheet(raw)).toBeNull()
    }
  })

  it('returns null when any part has the wrong shape', () => {
    const broken = (edit: (w: Record<string, unknown>) => void): string => {
      const saved = JSON.parse(serializeWorksheet(blankWorksheet())) as { worksheet: Record<string, unknown> }
      edit(saved.worksheet)
      return JSON.stringify(saved)
    }
    expect(parseSavedWorksheet(broken((w) => { w.services = 'x' }))).toBeNull()
    expect(parseSavedWorksheet(broken((w) => { w.services = [null] }))).toBeNull()
    expect(parseSavedWorksheet(broken((w) => { w.requirement = null }))).toBeNull()
    expect(parseSavedWorksheet(broken((w) => { w.hourlyCost = { value: 'lots', basis: 'estimate' } }))).toBeNull()
    expect(parseSavedWorksheet(broken((w) => { w.hourlyCost = { value: -4, basis: 'estimate' } }))).toBeNull()
    expect(parseSavedWorksheet(broken((w) => { w.hourlyCost = { value: 4, basis: 'guess' } }))).toBeNull()
  })

  it('returns null when a list is longer than the page allows', () => {
    const w = blankWorksheet()
    const row = w.tasks[0]
    w.tasks = Array.from({ length: LIMITS.tasks + 1 }, (_, i) => ({ ...row!, id: String(i) }))
    expect(parseSavedWorksheet(serializeWorksheet(w))).toBeNull()
  })
})
