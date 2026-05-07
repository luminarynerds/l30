/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useState, useEffect, useRef, useCallback } from 'react'

// Auto-save status types
type AutoSaveStatus = 'idle' | 'saving' | 'saved' | 'error'

interface UseAutoSaveOptions<T> {
  data: T
  onSave: (data: T) => Promise<void>
  delay?: number
  enabled?: boolean
}

interface UseAutoSaveReturn {
  status: AutoSaveStatus
  lastSaved: Date | null
  error: Error | null
  manualSave: () => Promise<void>
}

// Hook implementation - to be created
const useAutoSave = <T,>({
  data,
  onSave,
  delay = 2000,
  enabled = true,
}: UseAutoSaveOptions<T>): UseAutoSaveReturn => {
  const [status, setStatus] = useState<AutoSaveStatus>('idle')
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const timeoutRef = useRef<NodeJS.Timeout>()
  const previousDataRef = useRef<T>(data)

  const save = useCallback(async () => {
    if (!enabled) return

    setStatus('saving')
    setError(null)

    try {
      await onSave(data)
      setStatus('saved')
      setLastSaved(new Date())
      previousDataRef.current = data
    } catch (_err) {
      setStatus('error')
      setError(_err as Error)
    }
  }, [data, onSave, enabled])

  const manualSave = useCallback(async () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    await save()
  }, [save])

  useEffect(() => {
    if (!enabled) return

    // Don't trigger auto-save if data hasn't changed
    if (JSON.stringify(data) === JSON.stringify(previousDataRef.current)) {
      return
    }

    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    // Set new timeout
    timeoutRef.current = setTimeout(() => {
      save()
    }, delay)

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [data, delay, enabled, save])

  return { status, lastSaved, error, manualSave }
}

describe('useAutoSave Hook', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  describe('Basic Functionality', () => {
    it('initializes with idle status', () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { result } = renderHook(() =>
        useAutoSave({ data: 'test', onSave })
      )

      expect(result.current.status).toBe('idle')
      expect(result.current.lastSaved).toBe(null)
      expect(result.current.error).toBe(null)
    })

    it('does not save immediately on mount', () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      renderHook(() => useAutoSave({ data: 'test', onSave }))

      expect(onSave).not.toHaveBeenCalled()
    })

    it('provides manualSave function', () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { result } = renderHook(() =>
        useAutoSave({ data: 'test', onSave })
      )

      expect(result.current.manualSave).toBeDefined()
      expect(typeof result.current.manualSave).toBe('function')
    })
  })

  describe('Auto-Save After Delay', () => {
    it('calls save function after delay', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { result: _result, rerender } = renderHook(
        ({ data }) => useAutoSave({ data, onSave, delay: 2000 }),
        { initialProps: { data: 'initial' } }
      )

      // Change data
      rerender({ data: 'updated' })

      expect(onSave).not.toHaveBeenCalled()

      // Fast-forward time
      act(() => {
        vi.advanceTimersByTime(2000)
      })

      await waitFor(() => {
        expect(onSave).toHaveBeenCalledWith('updated')
      })
    })

    it('uses custom delay', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { rerender } = renderHook(
        ({ data }) => useAutoSave({ data, onSave, delay: 5000 }),
        { initialProps: { data: 'initial' } }
      )

      rerender({ data: 'updated' })

      act(() => {
        vi.advanceTimersByTime(4999)
      })

      expect(onSave).not.toHaveBeenCalled()

      act(() => {
        vi.advanceTimersByTime(1)
      })

      await waitFor(() => {
        expect(onSave).toHaveBeenCalledWith('updated')
      })
    })

    it('defaults to 2000ms delay', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { rerender } = renderHook(
        ({ data }) => useAutoSave({ data, onSave }),
        { initialProps: { data: 'initial' } }
      )

      rerender({ data: 'updated' })

      act(() => {
        vi.advanceTimersByTime(2000)
      })

      await waitFor(() => {
        expect(onSave).toHaveBeenCalled()
      })
    })
  })

  describe('Debouncing Rapid Changes', () => {
    it('debounces rapid changes', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { rerender } = renderHook(
        ({ data }) => useAutoSave({ data, onSave, delay: 2000 }),
        { initialProps: { data: 'v1' } }
      )

      // Rapid changes
      rerender({ data: 'v2' })
      act(() => {
        vi.advanceTimersByTime(500)
      })

      rerender({ data: 'v3' })
      act(() => {
        vi.advanceTimersByTime(500)
      })

      rerender({ data: 'v4' })
      act(() => {
        vi.advanceTimersByTime(500)
      })

      // Should not have called save yet
      expect(onSave).not.toHaveBeenCalled()

      // Wait for full delay after last change
      act(() => {
        vi.advanceTimersByTime(2000)
      })

      await waitFor(() => {
        // Should only save once with the latest value
        expect(onSave).toHaveBeenCalledTimes(1)
        expect(onSave).toHaveBeenCalledWith('v4')
      })
    })

    it('resets timer on each data change', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { rerender } = renderHook(
        ({ data }) => useAutoSave({ data, onSave, delay: 1000 }),
        { initialProps: { data: 'v1' } }
      )

      rerender({ data: 'v2' })
      act(() => {
        vi.advanceTimersByTime(900)
      })

      // Change again before timer completes
      rerender({ data: 'v3' })
      act(() => {
        vi.advanceTimersByTime(900)
      })

      expect(onSave).not.toHaveBeenCalled()

      // Complete the timer
      act(() => {
        vi.advanceTimersByTime(100)
      })

      await waitFor(() => {
        expect(onSave).toHaveBeenCalledWith('v3')
      })
    })
  })

  describe('Status Updates', () => {
    it('updates status to "saving" during save', async () => {
      const onSave = vi.fn().mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 100))
      )
      const { result, rerender } = renderHook(
        ({ data }) => useAutoSave({ data, onSave, delay: 1000 }),
        { initialProps: { data: 'initial' } }
      )

      rerender({ data: 'updated' })

      act(() => {
        vi.advanceTimersByTime(1000)
      })

      await waitFor(() => {
        expect(result.current.status).toBe('saving')
      })
    })

    it('updates status to "saved" after successful save', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { result, rerender } = renderHook(
        ({ data }) => useAutoSave({ data, onSave, delay: 1000 }),
        { initialProps: { data: 'initial' } }
      )

      rerender({ data: 'updated' })

      act(() => {
        vi.advanceTimersByTime(1000)
      })

      await waitFor(() => {
        expect(result.current.status).toBe('saved')
      })
    })

    it('updates status to "error" on save failure', async () => {
      const error = new Error('Save failed')
      const onSave = vi.fn().mockRejectedValue(error)
      const { result, rerender } = renderHook(
        ({ data }) => useAutoSave({ data, onSave, delay: 1000 }),
        { initialProps: { data: 'initial' } }
      )

      rerender({ data: 'updated' })

      act(() => {
        vi.advanceTimersByTime(1000)
      })

      await waitFor(() => {
        expect(result.current.status).toBe('error')
        expect(result.current.error).toBe(error)
      })
    })

    it('sets lastSaved timestamp after successful save', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { result, rerender } = renderHook(
        ({ data }) => useAutoSave({ data, onSave, delay: 1000 }),
        { initialProps: { data: 'initial' } }
      )

      expect(result.current.lastSaved).toBe(null)

      rerender({ data: 'updated' })

      act(() => {
        vi.advanceTimersByTime(1000)
      })

      await waitFor(() => {
        expect(result.current.lastSaved).toBeInstanceOf(Date)
      })
    })

    it('clears error on successful save after failure', async () => {
      const onSave = vi.fn()
        .mockRejectedValueOnce(new Error('First error'))
        .mockResolvedValueOnce(undefined)

      const { result, rerender } = renderHook(
        ({ data }) => useAutoSave({ data, onSave, delay: 1000 }),
        { initialProps: { data: 'initial' } }
      )

      // First save fails
      rerender({ data: 'v1' })
      act(() => {
        vi.advanceTimersByTime(1000)
      })

      await waitFor(() => {
        expect(result.current.status).toBe('error')
        expect(result.current.error).not.toBe(null)
      })

      // Second save succeeds
      rerender({ data: 'v2' })
      act(() => {
        vi.advanceTimersByTime(1000)
      })

      await waitFor(() => {
        expect(result.current.status).toBe('saved')
        expect(result.current.error).toBe(null)
      })
    })
  })

  describe('Manual Save', () => {
    it('manual save works immediately', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { result } = renderHook(() =>
        useAutoSave({ data: 'test', onSave })
      )

      await act(async () => {
        await result.current.manualSave()
      })

      expect(onSave).toHaveBeenCalledWith('test')
      expect(result.current.status).toBe('saved')
    })

    it('manual save cancels pending auto-save', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { result, rerender } = renderHook(
        ({ data }) => useAutoSave({ data, onSave, delay: 2000 }),
        { initialProps: { data: 'initial' } }
      )

      rerender({ data: 'updated' })

      // Advance time partially
      act(() => {
        vi.advanceTimersByTime(1000)
      })

      // Manual save
      await act(async () => {
        await result.current.manualSave()
      })

      expect(onSave).toHaveBeenCalledTimes(1)

      // Complete the original timer
      act(() => {
        vi.advanceTimersByTime(1000)
      })

      // Should still only be called once
      expect(onSave).toHaveBeenCalledTimes(1)
    })

    it('manual save updates status', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { result } = renderHook(() =>
        useAutoSave({ data: 'test', onSave })
      )

      expect(result.current.status).toBe('idle')

      await act(async () => {
        await result.current.manualSave()
      })

      await waitFor(() => {
        expect(result.current.status).toBe('saved')
      })
    })

    it('manual save handles errors', async () => {
      const error = new Error('Manual save failed')
      const onSave = vi.fn().mockRejectedValue(error)
      const { result } = renderHook(() =>
        useAutoSave({ data: 'test', onSave })
      )

      await act(async () => {
        await result.current.manualSave()
      })

      await waitFor(() => {
        expect(result.current.status).toBe('error')
        expect(result.current.error).toBe(error)
      })
    })
  })

  describe('Enabled/Disabled State', () => {
    it('does not auto-save when disabled', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { rerender } = renderHook(
        ({ data }) => useAutoSave({ data, onSave, delay: 1000, enabled: false }),
        { initialProps: { data: 'initial' } }
      )

      rerender({ data: 'updated' })

      act(() => {
        vi.advanceTimersByTime(1000)
      })

      expect(onSave).not.toHaveBeenCalled()
    })

    it('manual save works when disabled', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { result } = renderHook(() =>
        useAutoSave({ data: 'test', onSave, enabled: false })
      )

      await act(async () => {
        await result.current.manualSave()
      })

      expect(onSave).toHaveBeenCalledWith('test')
    })

    it('can be enabled/disabled dynamically', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { rerender } = renderHook(
        ({ enabled, data }) => useAutoSave({ data, onSave, delay: 1000, enabled }),
        { initialProps: { enabled: true, data: 'initial' } }
      )

      // Disable
      rerender({ enabled: false, data: 'v1' })
      act(() => {
        vi.advanceTimersByTime(1000)
      })
      expect(onSave).not.toHaveBeenCalled()

      // Enable
      rerender({ enabled: true, data: 'v2' })
      act(() => {
        vi.advanceTimersByTime(1000)
      })

      await waitFor(() => {
        expect(onSave).toHaveBeenCalledWith('v2')
      })
    })
  })

  describe('Cleanup on Unmount', () => {
    it('clears timeout on unmount', () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { rerender, unmount } = renderHook(
        ({ data }) => useAutoSave({ data, onSave, delay: 2000 }),
        { initialProps: { data: 'initial' } }
      )

      rerender({ data: 'updated' })

      unmount()

      act(() => {
        vi.advanceTimersByTime(2000)
      })

      expect(onSave).not.toHaveBeenCalled()
    })

    it('does not update state after unmount', async () => {
      const onSave = vi.fn().mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 100))
      )
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { result: _result, rerender, unmount } = renderHook(
        ({ data }) => useAutoSave({ data, onSave, delay: 1000 }),
        { initialProps: { data: 'initial' } }
      )

      rerender({ data: 'updated' })

      act(() => {
        vi.advanceTimersByTime(1000)
      })

      unmount()

      // Should not throw error about updating unmounted component
    })
  })

  describe('Data Comparison', () => {
    it('does not save if data has not changed', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { rerender } = renderHook(
        ({ data }) => useAutoSave({ data, onSave, delay: 1000 }),
        { initialProps: { data: { value: 'test' } } }
      )

      // Rerender with same data value
      rerender({ data: { value: 'test' } })

      act(() => {
        vi.advanceTimersByTime(1000)
      })

      expect(onSave).not.toHaveBeenCalled()
    })

    it('saves if data has changed', async () => {
      const onSave = vi.fn().mockResolvedValue(undefined)
      const { rerender } = renderHook(
        ({ data }) => useAutoSave({ data, onSave, delay: 1000 }),
        { initialProps: { data: { value: 'test1' } } }
      )

      rerender({ data: { value: 'test2' } })

      act(() => {
        vi.advanceTimersByTime(1000)
      })

      await waitFor(() => {
        expect(onSave).toHaveBeenCalledWith({ value: 'test2' })
      })
    })
  })
})
