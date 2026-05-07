/**
 * SPDX-FileCopyrightText: 2026 Luminary Nerds
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import toast from 'react-hot-toast'
import { toastSuccess, toastWarning } from './toast-helpers'

vi.mock('react-hot-toast', () => {
  const toastFn = vi.fn(() => 'toast-id')
  return {
    default: Object.assign(toastFn, {
      success: vi.fn(() => 'success-id'),
      error: vi.fn(() => 'error-id'),
      loading: vi.fn(() => 'loading-id'),
      dismiss: vi.fn(),
      promise: vi.fn(),
    }),
  }
})

describe('toast-helpers notification clarity', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('uses a shorter success duration so success toasts do not linger too long', () => {
    toastSuccess.saved('Saved!')

    expect(toast.success).toHaveBeenCalledWith(
      'Saved!',
      expect.objectContaining({ duration: 4500 })
    )
  })

  it('prefixes generic warnings with "Heads up:" and keeps them visible longer', () => {
    toastWarning.generic('Your session will expire soon')

    expect(toast).toHaveBeenCalledWith(
      'Heads up: Your session will expire soon',
      expect.objectContaining({ duration: 8000, icon: '⚠️' })
    )
  })
})
