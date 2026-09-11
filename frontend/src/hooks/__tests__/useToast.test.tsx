/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { UnifiedAccessibilityProvider } from '@/features/accessibility/context/UnifiedAccessibilityContext'
import { ToastProvider, useToast } from '../useToast'

function Wrapper({ children }: { children: ReactNode }) {
  return <UnifiedAccessibilityProvider><ToastProvider>{children}</ToastProvider></UnifiedAccessibilityProvider>
}

describe('ToastProvider timer cleanup', () => {
  afterEach(() => vi.useRealTimers())

  it('clears pending dismissal timers on unmount', () => {
    vi.useFakeTimers()
    const { result, unmount } = renderHook(useToast, { wrapper: Wrapper })
    const baselineTimers = vi.getTimerCount()
    act(() => {
      result.current.toast({ priority: 'critical', message: 'First notice', duration: 1000 })
      result.current.toast({ priority: 'critical', message: 'Second notice', duration: 2000 })
    })
    expect(screen.getAllByRole('status')).toHaveLength(2)
    expect(vi.getTimerCount()).toBe(baselineTimers + 2)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('dismisses only expired notices and leaves action notices until explicitly dismissed', () => {
    vi.useFakeTimers()
    const { result, unmount } = renderHook(useToast, { wrapper: Wrapper })
    act(() => {
      result.current.toast({ priority: 'critical', message: 'Short notice', duration: 1000 })
      result.current.toast({ priority: 'critical', message: 'Action notice', action: { label: 'Undo', onClick: vi.fn() } })
    })
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.queryByText('Short notice')).not.toBeInTheDocument()
    expect(screen.getByText('Action notice')).toBeInTheDocument()
    act(() => result.current.dismissAll())
    expect(screen.queryByRole('region', { name: 'Notifications' })).not.toBeInTheDocument()
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
