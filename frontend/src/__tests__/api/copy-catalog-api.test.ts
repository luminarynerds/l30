import { describe, it, expect, vi, beforeEach } from 'vitest'

const fetchApiMock = vi.fn()
vi.mock('@/lib/api-client', () => ({
  fetchApi: (...a: unknown[]) => fetchApiMock(...a),
  isApiError: (e: unknown) =>
    typeof e === 'object' && e !== null && 'status' in (e as object),
}))

import { copyCatalogPreview, copyCatalogCommit } from '@/api/copy-catalog-api'

describe('copy-catalog-api', () => {
  beforeEach(() => fetchApiMock.mockReset())

  it('preview posts isbn with token', async () => {
    fetchApiMock.mockResolvedValue({ found: true, preview_id: 'p1', bib: { title: 'T' } })
    const r = await copyCatalogPreview('tok', '9780261103344')
    expect(fetchApiMock).toHaveBeenCalledWith('/cataloging/copy/preview', {
      method: 'POST',
      token: 'tok',
      body: { isbn: '9780261103344' },
    })
    expect(r.preview_id).toBe('p1')
  })

  it('commit posts preview_id + item fields', async () => {
    fetchApiMock.mockResolvedValue({ catalog_item: { id: 1 }, copy: { id: 2 } })
    await copyCatalogCommit('tok', { preview_id: 'p1', barcode: 'B1', location: 'Main' })
    expect(fetchApiMock).toHaveBeenCalledWith('/cataloging/copy/commit', {
      method: 'POST',
      token: 'tok',
      body: { preview_id: 'p1', barcode: 'B1', location: 'Main' },
    })
  })
})
