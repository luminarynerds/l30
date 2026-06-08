/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { clearUIStateCache } from '@/hooks/usePersistedState'
import { useStaffFavorites } from '../useStaffFavorites'

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  clearUIStateCache()
  vi.mocked(localStorage.getItem).mockImplementation((k) => store.get(k) ?? null)
  vi.mocked(localStorage.setItem).mockImplementation((k, v) => { store.set(k, v) })
  vi.mocked(localStorage.removeItem).mockImplementation((k) => { store.delete(k) })
})

describe('useStaffFavorites', () => {
  it('seeds role defaults once, then leaves them editable', () => {
    const { result } = renderHook(() => useStaffFavorites('staff'))
    expect(result.current.favoritePaths).toContain('/staff/cataloging')
    act(() => result.current.toggleFavorite('/staff/cataloging'))
    expect(result.current.favoritePaths).not.toContain('/staff/cataloging')
  })

  it('toggles, caps at 8, and reorders', () => {
    const { result } = renderHook(() => useStaffFavorites('director'))
    act(() => result.current.setFavoritePaths([]))
    act(() => { for (const p of ['/a','/b','/c']) result.current.toggleFavorite(p) })
    expect(result.current.favoritePaths).toEqual(['/a','/b','/c'])
    act(() => result.current.moveFavorite('/c', 'up'))
    expect(result.current.favoritePaths).toEqual(['/a','/c','/b'])
    act(() => { for (let i=0;i<10;i++) result.current.toggleFavorite('/x'+i) })
    expect(result.current.favoritePaths.length).toBe(8)
  })

  it('prunes paths not in the valid set', () => {
    const { result } = renderHook(() => useStaffFavorites('staff'))
    act(() => result.current.setFavoritePaths(['/staff/cataloging', '/staff/gone']))
    act(() => result.current.pruneFavorites(new Set(['/staff/cataloging'])))
    expect(result.current.favoritePaths).toEqual(['/staff/cataloging'])
    // empty validPaths set is treated as "catalog not ready" -> no-op, never "remove all"
    act(() => result.current.pruneFavorites(new Set()))
    expect(result.current.favoritePaths).toEqual(['/staff/cataloging'])
  })
})
