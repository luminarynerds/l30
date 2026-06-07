import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

const hookState: Record<string, unknown> = {}
const runPreview = vi.fn()
const runCommit = vi.fn()
const reset = vi.fn()
vi.mock('@/pages/StaffCatalogingPage/useCopyCatalog', () => ({
  useCopyCatalog: () => ({
    runPreview,
    runCommit,
    reset,
    loading: false,
    notFound: hookState.notFound,
    error: hookState.error,
    preview: hookState.preview,
    committed: hookState.committed,
    duplicateExistingId: hookState.duplicateExistingId,
  }),
}))

import { CopyCatalogPanel } from '@/pages/StaffCatalogingPage/CopyCatalogPanel'

describe('CopyCatalogPanel', () => {
  beforeEach(() => {
    for (const k of Object.keys(hookState)) delete hookState[k]
    runPreview.mockReset()
    runCommit.mockReset()
  })

  it('submitting an ISBN calls runPreview', () => {
    render(<CopyCatalogPanel />)
    fireEvent.change(screen.getByLabelText('ISBN'), {
      target: { value: '9780261103344' },
    })
    fireEvent.submit(screen.getByTestId('copy-catalog-isbn-form'))
    expect(runPreview).toHaveBeenCalledWith('9780261103344')
  })

  it('shows the amber review banner on human_review', () => {
    hookState.preview = {
      found: true, preview_id: 'p1', bib: { title: 'T' },
      decision: 'human_review', confidence: 0.6, subjects: [],
    }
    render(<CopyCatalogPanel />)
    expect(screen.getByText(/review/i)).toBeInTheDocument()
    expect(screen.getByText('T')).toBeInTheDocument()
  })

  it('shows no-record message on notFound', () => {
    hookState.notFound = true
    render(<CopyCatalogPanel />)
    expect(screen.getByText(/no record found/i)).toBeInTheDocument()
  })

  it('Add to catalog calls runCommit with item fields', () => {
    hookState.preview = {
      found: true, preview_id: 'p1',
      bib: { title: 'T', call_number: 'PR6039' }, decision: 'auto_accept', subjects: [],
    }
    render(<CopyCatalogPanel />)
    fireEvent.change(screen.getByLabelText(/barcode/i), { target: { value: 'B1' } })
    fireEvent.change(screen.getByLabelText(/location/i), { target: { value: 'Main' } })
    fireEvent.click(screen.getByRole('button', { name: /add to catalog/i }))
    expect(runCommit).toHaveBeenCalledWith(
      expect.objectContaining({ barcode: 'B1', location: 'Main' }),
    )
  })
})
