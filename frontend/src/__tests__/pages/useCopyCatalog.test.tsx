import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'

const previewMock = vi.fn()
const commitMock = vi.fn()
vi.mock('@/api/copy-catalog-api', () => ({
  copyCatalogPreview: (...a: unknown[]) => previewMock(...a),
  copyCatalogCommit: (...a: unknown[]) => commitMock(...a),
}))
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ token: 'tok' }) }))

import { useCopyCatalog } from '@/pages/StaffCatalogingPage/useCopyCatalog'

describe('useCopyCatalog', () => {
  beforeEach(() => {
    previewMock.mockReset()
    commitMock.mockReset()
  })

  it('preview populates result and clears on reset', async () => {
    previewMock.mockResolvedValue({
      found: true, preview_id: 'p1', bib: { title: 'T' },
      decision: 'auto_accept', confidence: 1, subjects: [],
    })
    const { result } = renderHook(() => useCopyCatalog())
    await act(async () => { await result.current.runPreview('9780261103344') })
    await waitFor(() => expect(result.current.preview?.preview_id).toBe('p1'))
    act(() => result.current.reset())
    expect(result.current.preview).toBeNull()
  })

  it('no-hit sets notFound', async () => {
    previewMock.mockResolvedValue({ found: false })
    const { result } = renderHook(() => useCopyCatalog())
    await act(async () => { await result.current.runPreview('0000000000000') })
    await waitFor(() => expect(result.current.notFound).toBe(true))
  })

  it('commit surfaces duplicate 409', async () => {
    previewMock.mockResolvedValue({ found: true, preview_id: 'p1', bib: { title: 'T' } })
    commitMock.mockRejectedValue({ status: 409, detail: { existing_id: 42 } })
    const { result } = renderHook(() => useCopyCatalog())
    await act(async () => { await result.current.runPreview('9780261103344') })
    await act(async () => { await result.current.runCommit({ barcode: 'B1', location: 'M' }) })
    await waitFor(() => expect(result.current.duplicateExistingId).toBe(42))
  })
})
